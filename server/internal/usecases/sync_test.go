package usecases

import (
	"context"
	"encoding/json"
	"testing"
	"time"

	"github.com/raiesbo/lift-log/internal/domain"
)

type capturingRepo struct {
	applied []domain.Entry
}

func (c *capturingRepo) Apply(_ context.Context, _ string, entries []domain.Entry, _ func(domain.Entry, *domain.Entry) bool) ([]domain.Entry, error) {
	c.applied = entries
	return nil, nil
}

func (c *capturingRepo) Since(context.Context, string, int64, int) ([]domain.Entry, error) {
	return nil, nil
}

func entry(id string, updatedAt int64) domain.Entry {
	return domain.Entry{Kind: "set", Id: id, UpdatedAt: updatedAt, Data: json.RawMessage(`{}`)}
}

func TestSyncClampsAStampFromAClockRunningAhead(t *testing.T) {
	repo := &capturingRepo{}
	service := NewSyncService(repo)
	now := time.UnixMilli(1_000_000_000_000)
	service.now = func() time.Time { return now }

	year := int64(365 * 24 * time.Hour / time.Millisecond)
	if _, err := service.Sync(context.Background(), "u", nil, []domain.Entry{entry("a", now.UnixMilli()+year)}); err != nil {
		t.Fatal(err)
	}

	if got, ceiling := repo.applied[0].UpdatedAt, now.Add(maxClockSkew).UnixMilli(); got != ceiling {
		t.Fatalf("expected the stamp clamped to %d, got %d", ceiling, got)
	}
}

// One record twice in one push: the later one is the device's current state, as it would be locally.
func TestSyncKeepsTheLastOfARepeatedRecord(t *testing.T) {
	repo := &capturingRepo{}
	service := NewSyncService(repo)

	first, second := entry("a", 5), entry("a", 3)
	second.Data = json.RawMessage(`{"later":true}`)
	if _, err := service.Sync(context.Background(), "u", nil, []domain.Entry{first, second, entry("b", 1)}); err != nil {
		t.Fatal(err)
	}

	if len(repo.applied) != 2 || string(repo.applied[0].Data) != `{"later":true}` {
		t.Fatalf("expected one entry per record with the last kept, got %+v", repo.applied)
	}
}

func TestSyncSkipsTheWriteForAPullOnly(t *testing.T) {
	repo := &capturingRepo{applied: []domain.Entry{entry("sentinel", 0)}}
	result, err := NewSyncService(repo).Sync(context.Background(), "u", nil, nil)
	if err != nil {
		t.Fatal(err)
	}

	if len(repo.applied) != 1 || repo.applied[0].Id != "sentinel" {
		t.Fatal("a pull with nothing to push still opened a write transaction")
	}
	if result.Changes == nil || result.Cursor != "0" {
		t.Fatalf("expected an empty list and cursor 0, got %+v", result)
	}
}

func TestSupersedes(t *testing.T) {
	stored := entry("a", 10)
	for name, c := range map[string]struct {
		incoming int64
		stored   *domain.Entry
		want     bool
	}{
		"nothing stored": {0, nil, true},
		"newer":          {11, &stored, true},
		"tie":            {10, &stored, false},
		"older":          {9, &stored, false},
	} {
		t.Run(name, func(t *testing.T) {
			if got := Supersedes(entry("a", c.incoming), c.stored); got != c.want {
				t.Fatalf("expected %v, got %v", c.want, got)
			}
		})
	}
}
