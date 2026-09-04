package persistence

import (
	"context"
	"database/sql"
	"encoding/json"
	"os"
	"testing"

	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"

	_ "github.com/lib/pq"
)

// The retention prune is SQL, so a fake repository can't exercise it. These run only when
// TEST_DATABASE_URL points at a migrated database; CI provides one, a plain `go test` doesn't.
func testDB(t *testing.T) *sql.DB {
	t.Helper()

	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL not set")
	}

	db, err := sql.Open("postgres", dsn)
	if err != nil {
		t.Fatalf("opening database: %v", err)
	}
	if err := db.Ping(); err != nil {
		t.Fatalf("connecting to database: %v", err)
	}

	t.Cleanup(func() { _ = db.Close() })
	return db
}

func createTestUser(t *testing.T, db *sql.DB, email string) string {
	t.Helper()

	var userId string
	err := db.QueryRow(
		`INSERT INTO users (email, email_norm, password_hash) VALUES ($1, $1, 'x') RETURNING id`,
		email,
	).Scan(&userId)
	if err != nil {
		t.Fatalf("creating user: %v", err)
	}

	t.Cleanup(func() { _, _ = db.Exec(`DELETE FROM users WHERE id = $1`, userId) })
	return userId
}

func TestCreateKeepsOnlyTheMostRecentSnapshots(t *testing.T) {
	db := testDB(t)
	repo := NewBackupsRepo(db)
	userId := createTestUser(t, db, "prune@example.com")
	ctx := context.Background()

	total := usecases.MaxRetained + 3
	for i := range total {
		payload := json.RawMessage(`{"format":"lift-log-backup","version":2,"n":` + string(rune('0'+i)) + `}`)
		if _, err := repo.Create(ctx, &domain.Backup{
			UserId:        userId,
			FormatVersion: 2,
			SizeBytes:     len(payload),
			Payload:       payload,
		}); err != nil {
			t.Fatalf("create %d: %v", i, err)
		}
	}

	stored, err := repo.List(ctx, userId)
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	if len(stored) != usecases.MaxRetained {
		t.Fatalf("expected %d snapshots retained, got %d", usecases.MaxRetained, len(stored))
	}

	// Newest first, and the newest must be the last one written.
	latest, err := repo.FindLatest(ctx, userId)
	if err != nil {
		t.Fatalf("find latest: %v", err)
	}
	if latest.Id != stored[0].Id {
		t.Fatalf("latest %q is not the head of the list %q", latest.Id, stored[0].Id)
	}
}

func TestPruningIsScopedToOneUser(t *testing.T) {
	db := testDB(t)
	repo := NewBackupsRepo(db)
	ctx := context.Background()

	mine := createTestUser(t, db, "mine@example.com")
	theirs := createTestUser(t, db, "theirs@example.com")

	payload := json.RawMessage(`{"format":"lift-log-backup","version":2}`)
	if _, err := repo.Create(ctx, &domain.Backup{UserId: theirs, FormatVersion: 2, SizeBytes: len(payload), Payload: payload}); err != nil {
		t.Fatalf("create for other user: %v", err)
	}

	for range usecases.MaxRetained + 2 {
		if _, err := repo.Create(ctx, &domain.Backup{UserId: mine, FormatVersion: 2, SizeBytes: len(payload), Payload: payload}); err != nil {
			t.Fatalf("create: %v", err)
		}
	}

	others, err := repo.List(ctx, theirs)
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	if len(others) != 1 {
		t.Fatalf("another user's snapshot was pruned: expected 1, got %d", len(others))
	}
}

func TestUnknownUserBackupIsNotFound(t *testing.T) {
	db := testDB(t)
	repo := NewBackupsRepo(db)

	// A syntactically valid UUID with no row, and a string that isn't a UUID at all, must
	// both read as a miss rather than a 500.
	for _, userId := range []string{"00000000-0000-0000-0000-000000000000", "not-a-uuid"} {
		if _, err := repo.FindLatest(context.Background(), userId); err != usecases.ErrNotFound {
			t.Fatalf("expected ErrNotFound for %q, got %v", userId, err)
		}
	}
}

func TestDuplicateEmailIsAConflict(t *testing.T) {
	db := testDB(t)
	repo := NewUsersRepo(db)
	ctx := context.Background()

	createTestUser(t, db, "taken@example.com")

	if _, err := repo.Create(ctx, "taken@example.com", "taken@example.com", "hash"); err != usecases.ErrEmailTaken {
		t.Fatalf("expected ErrEmailTaken, got %v", err)
	}
}
