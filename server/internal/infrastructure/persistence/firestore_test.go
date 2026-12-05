package persistence

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"slices"
	"sync"
	"testing"

	"cloud.google.com/go/firestore"
	"github.com/google/uuid"

	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

// The transactions, the sequence and the paged delete are Firestore behaviour a fake cannot show,
// so these run against the emulator. CI starts one; locally, see the README. Each test gets its own
// "demo-" project, which the emulator keeps apart and which never reaches a real one.
func newClient(t *testing.T) *firestore.Client {
	t.Helper()
	if os.Getenv("FIRESTORE_EMULATOR_HOST") == "" {
		t.Skip("FIRESTORE_EMULATOR_HOST is not set")
	}

	client, err := firestore.NewClient(context.Background(), "demo-"+uuid.NewString()[:8])
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = client.Close() })
	return client
}

func newUser(t *testing.T, client *firestore.Client) *domain.User {
	t.Helper()
	user, err := NewUsersRepo(client).FindOrCreateByGoogleSubject(context.Background(), uuid.NewString(), "lifter@example.com")
	if err != nil {
		t.Fatal(err)
	}
	return user
}

func entry(id string, updatedAt int64, data string) domain.Entry {
	return domain.Entry{Kind: "set", Id: id, UpdatedAt: updatedAt, Data: json.RawMessage(data)}
}

func TestAllowlistGrantAllowsRevoke(t *testing.T) {
	ctx := context.Background()
	allowlist := NewAllowlist(newClient(t))

	if allowed, _ := allowlist.Allows(ctx, "lifter@example.com"); allowed {
		t.Fatal("allowed before being granted")
	}
	if err := allowlist.Grant(ctx, "lifter@example.com"); err != nil {
		t.Fatal(err)
	}
	if allowed, err := allowlist.Allows(ctx, "lifter@example.com"); err != nil || !allowed {
		t.Fatalf("expected allowed, got %v, %v", allowed, err)
	}
	if err := allowlist.Revoke(ctx, "lifter@example.com"); err != nil {
		t.Fatal(err)
	}
	if allowed, _ := allowlist.Allows(ctx, "lifter@example.com"); allowed {
		t.Fatal("still allowed after being revoked")
	}
}

// An address with a slash would otherwise address a different document path.
func TestAllowlistRefusesAnAddressThatIsNotADocumentId(t *testing.T) {
	ctx := context.Background()
	allowlist := NewAllowlist(newClient(t))

	for _, email := range []string{"a/b@example.com", "__x__", "", ".."} {
		if allowed, err := allowlist.Allows(ctx, email); err != nil || allowed {
			t.Fatalf("%q: expected a plain refusal, got %v, %v", email, allowed, err)
		}
	}
}

func TestOneGoogleAccountIsOneUserAndFollowsItsEmail(t *testing.T) {
	ctx := context.Background()
	repo := NewUsersRepo(newClient(t))

	first, err := repo.FindOrCreateByGoogleSubject(ctx, "sub-1", "old@example.com")
	if err != nil {
		t.Fatal(err)
	}
	second, err := repo.FindOrCreateByGoogleSubject(ctx, "sub-1", "new@example.com")
	if err != nil {
		t.Fatal(err)
	}
	other, _ := repo.FindOrCreateByGoogleSubject(ctx, "sub-2", "other@example.com")

	if first.Id != second.Id || first.Id == other.Id {
		t.Fatalf("expected one user per subject, got %q, %q, %q", first.Id, second.Id, other.Id)
	}
	stored, err := repo.FindById(ctx, first.Id)
	if err != nil || stored.Email != "new@example.com" {
		t.Fatalf("expected the email to follow Google's, got %+v, %v", stored, err)
	}
}

func TestConcurrentFirstSignInsCreateOneUser(t *testing.T) {
	ctx := context.Background()
	repo := NewUsersRepo(newClient(t))

	ids := make([]string, 8)
	var wg sync.WaitGroup
	for i := range ids {
		wg.Add(1)
		go func() {
			defer wg.Done()
			user, err := repo.FindOrCreateByGoogleSubject(ctx, "same-subject", "lifter@example.com")
			if err != nil {
				t.Error(err)
				return
			}
			ids[i] = user.Id
		}()
	}
	wg.Wait()

	if distinct := slices.Compact(slices.Sorted(slices.Values(ids))); len(distinct) != 1 {
		t.Fatalf("expected one account, got %v", distinct)
	}
}

func TestFindByIdMissesCleanly(t *testing.T) {
	repo := NewUsersRepo(newClient(t))

	for _, id := range []string{uuid.NewString(), "a/b", ""} {
		if _, err := repo.FindById(context.Background(), id); !errors.Is(err, usecases.ErrNotFound) {
			t.Fatalf("%q: expected ErrNotFound, got %v", id, err)
		}
	}
}

func TestApplyKeepsTheNewestAndRoundTripsDataExactly(t *testing.T) {
	ctx := context.Background()
	client := newClient(t)
	user := newUser(t, client)
	repo := NewEntriesRepo(client)

	// Large integers and arrays nested in arrays: both break if `data` were stored as a map.
	exact := `{"createdAt":1764460800123,"grid":[[1,2],[3]],"weight":102.0583}`
	if _, err := repo.Apply(ctx, user.Id, []domain.Entry{entry("a", 20, exact)}, usecases.Supersedes); err != nil {
		t.Fatal(err)
	}
	refused, err := repo.Apply(ctx, user.Id, []domain.Entry{entry("a", 20, `{"tie":true}`)}, usecases.Supersedes)
	if err != nil {
		t.Fatal(err)
	}
	if len(refused) != 1 || string(refused[0].Data) != exact || refused[0].Seq != 1 {
		t.Fatalf("expected the stored winner reported back, got %+v", refused)
	}

	page, err := repo.Since(ctx, user.Id, 0, 10)
	if err != nil {
		t.Fatal(err)
	}
	if len(page) != 1 || string(page[0].Data) != exact || page[0].Seq != 1 {
		t.Fatalf("expected the first write untouched at seq 1, got %+v", page)
	}

	gone := domain.Entry{Kind: "set", Id: "a", UpdatedAt: 30, Deleted: true}
	if _, err := repo.Apply(ctx, user.Id, []domain.Entry{gone}, usecases.Supersedes); err != nil {
		t.Fatal(err)
	}
	page, _ = repo.Since(ctx, user.Id, 1, 10)
	if len(page) != 1 || !page[0].Deleted || page[0].Data != nil || page[0].Seq != 2 {
		t.Fatalf("expected a bare deletion at seq 2, got %+v", page)
	}
}

// The cursor's whole correctness: concurrent pushes from several devices get distinct, gapless
// sequence numbers, so no pull can skip one.
func TestConcurrentAppliesGetDistinctGaplessSequenceNumbers(t *testing.T) {
	ctx := context.Background()
	client := newClient(t)
	user := newUser(t, client)
	repo := NewEntriesRepo(client)

	const devices, perDevice = 5, 4
	var wg sync.WaitGroup
	for device := range devices {
		wg.Add(1)
		go func() {
			defer wg.Done()
			batch := []domain.Entry{}
			for i := range perDevice {
				batch = append(batch, entry(fmt.Sprintf("d%d-%d", device, i), 1, `{}`))
			}
			if _, err := repo.Apply(ctx, user.Id, batch, usecases.Supersedes); err != nil {
				t.Error(err)
			}
		}()
	}
	wg.Wait()

	page, err := repo.Since(ctx, user.Id, 0, 100)
	if err != nil {
		t.Fatal(err)
	}
	if len(page) != devices*perDevice {
		t.Fatalf("expected %d entries, got %d", devices*perDevice, len(page))
	}
	for i, stored := range page {
		if stored.Seq != int64(i+1) {
			t.Fatalf("expected seq %d at position %d, got %d", i+1, i, stored.Seq)
		}
	}
}

func TestApplyWritesNothingForADeletedAccount(t *testing.T) {
	ctx := context.Background()
	client := newClient(t)
	repo := NewEntriesRepo(client)

	_, err := repo.Apply(ctx, uuid.NewString(), []domain.Entry{entry("a", 1, `{}`)}, usecases.Supersedes)
	if !errors.Is(err, usecases.ErrNotFound) {
		t.Fatalf("expected ErrNotFound, got %v", err)
	}
}

func TestDeleteRemovesTheAccountAndEveryEntry(t *testing.T) {
	ctx := context.Background()
	client := newClient(t)
	users := NewUsersRepo(client)
	entries := NewEntriesRepo(client)

	user, _ := users.FindOrCreateByGoogleSubject(ctx, "sub-del", "lifter@example.com")
	// More than one page of the delete sweep.
	for start := 0; start < 450; start += 150 {
		batch := []domain.Entry{}
		for i := start; i < start+150; i++ {
			batch = append(batch, entry(fmt.Sprintf("s%d", i), 1, `{}`))
		}
		if _, err := entries.Apply(ctx, user.Id, batch, usecases.Supersedes); err != nil {
			t.Fatal(err)
		}
	}

	if err := users.Delete(ctx, user.Id); err != nil {
		t.Fatal(err)
	}

	if _, err := users.FindById(ctx, user.Id); !errors.Is(err, usecases.ErrNotFound) {
		t.Fatalf("user survived deletion: %v", err)
	}
	left, _ := client.Collection(usersCollection).Doc(user.Id).Collection(entriesCollection).Documents(ctx).GetAll()
	if len(left) != 0 {
		t.Fatalf("%d entries survived deletion", len(left))
	}

	again, _ := users.FindOrCreateByGoogleSubject(ctx, "sub-del", "lifter@example.com")
	if again.Id == user.Id {
		t.Fatal("signing in after deletion reused the old id, which old tokens still name")
	}
}
