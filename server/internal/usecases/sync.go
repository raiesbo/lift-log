package usecases

import (
	"context"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/raiesbo/lift-log/internal/domain"
)

const (
	// MaxChangesPerRequest matches the client's push size. It keeps one request inside a single
	// datastore transaction with room to spare.
	MaxChangesPerRequest = 200
	// PullPageSize bounds the reads one request can cost; the client asks again while `more` is set.
	PullPageSize = 500
	// A record is a set, a day, a routine: a few hundred bytes. This is abuse protection, not a budget.
	maxEntryDataBytes = 64 << 10
	maxIdLength       = 200
	// How far ahead of the server's clock a stamp may claim to be. A device whose clock runs years
	// ahead would otherwise make its edits unbeatable for every other device, for ever.
	maxClockSkew = 5 * time.Minute
)

// Letters only: the kind and id together become a datastore document id, which must not contain
// "/" or start with "__".
var kindPattern = regexp.MustCompile(`^[A-Za-z]{1,32}$`)

// Supersedes is the conflict rule, the same on every device: the newest stamp wins and a tie keeps
// what is stored. Ties are common by design — the client stamps records that predate change
// tracking 0 — and keeping the stored copy is what lets the devices converge on one of them.
func Supersedes(incoming domain.Entry, stored *domain.Entry) bool {
	return stored == nil || incoming.UpdatedAt > stored.UpdatedAt
}

type EntryRepository interface {
	// Apply writes each entry that `supersedes` the stored one, stamping each written entry with the
	// user's next sequence number, all in one transaction so sequence order is commit order. It
	// returns the stored entry for every one it refused.
	Apply(ctx context.Context, userId string, entries []domain.Entry, supersedes func(domain.Entry, *domain.Entry) bool) ([]domain.Entry, error)
	// Since returns up to `limit` entries with a sequence number above `after`, in sequence order.
	Since(ctx context.Context, userId string, after int64, limit int) ([]domain.Entry, error)
}

type SyncResult struct {
	Cursor  string         `json:"cursor"`
	Changes []domain.Entry `json:"changes"`
	More    bool           `json:"more"`
}

type SyncService struct {
	entryRepo EntryRepository
	now       func() time.Time
}

func NewSyncService(repo EntryRepository) *SyncService {
	return &SyncService{entryRepo: repo, now: time.Now}
}

// Sync stores what the device pushed, then returns what is newer than its cursor — its own writes
// included, which it recognises. The cursor is a per-user sequence number, never a clock: a
// sequence assigned inside a serialised transaction cannot be skipped by a write that commits late.
func (ss *SyncService) Sync(ctx context.Context, userId string, cursor *string, changes []domain.Entry) (*SyncResult, error) {
	after, err := parseCursor(cursor)
	if err != nil {
		return nil, err
	}

	entries, err := ss.validate(changes)
	if err != nil {
		return nil, err
	}

	var refused []domain.Entry
	if len(entries) > 0 {
		if refused, err = ss.entryRepo.Apply(ctx, userId, entries, Supersedes); err != nil {
			return nil, err
		}
	}

	page, err := ss.entryRepo.Since(ctx, userId, after, PullPageSize+1)
	if err != nil {
		return nil, err
	}

	// Serialised as `[]`, never `null`: the client refuses a response whose changes are not a list.
	if page == nil {
		page = []domain.Entry{}
	}

	more := len(page) > PullPageSize
	if more {
		page = page[:PullPageSize]
	}

	next := after
	if len(page) > 0 {
		next = page[len(page)-1].Seq
	}

	return &SyncResult{Cursor: strconv.FormatInt(next, 10), Changes: withWinners(page, refused), More: more}, nil
}

// withWinners adds the stored version of each refused push that the page does not already carry.
// The page holds only what is newer than the device's cursor, and a winner it pulled before — the
// usual case when its clock runs behind another device's — would otherwise never come back: the
// device would keep its losing edit and the account would never converge. The cursor is unchanged.
func withWinners(page, refused []domain.Entry) []domain.Entry {
	if len(refused) == 0 {
		return page
	}
	inPage := make(map[string]bool, len(page))
	for _, entry := range page {
		inPage[EntryKey(entry)] = true
	}
	for _, entry := range refused {
		if !inPage[EntryKey(entry)] {
			page = append(page, entry)
		}
	}
	return page
}

func parseCursor(cursor *string) (int64, error) {
	if cursor == nil {
		return 0, nil
	}
	after, err := strconv.ParseInt(*cursor, 10, 64)
	if err != nil || after < 0 {
		return 0, invalid("that sync cursor isn't one this server issued")
	}
	return after, nil
}

// validate checks the envelope only and normalises it: one entry per record (the last wins, as it
// would on the device), deletions without data, and stamps clamped to the server's clock.
func (ss *SyncService) validate(changes []domain.Entry) ([]domain.Entry, error) {
	if len(changes) > MaxChangesPerRequest {
		return nil, invalid("too many changes in one request")
	}

	ceiling := ss.now().Add(maxClockSkew).UnixMilli()
	index := map[string]int{}
	entries := make([]domain.Entry, 0, len(changes))

	for _, entry := range changes {
		if !kindPattern.MatchString(entry.Kind) {
			return nil, invalid("a change has an invalid kind")
		}
		if entry.Id == "" || len(entry.Id) > maxIdLength || strings.Contains(entry.Id, "/") {
			return nil, invalid("a change has an invalid id")
		}
		if entry.UpdatedAt < 0 {
			return nil, invalid("a change has an invalid timestamp")
		}
		entry.UpdatedAt = min(entry.UpdatedAt, ceiling)

		if entry.Deleted {
			entry.Data = nil
		} else if len(entry.Data) == 0 || string(entry.Data) == "null" {
			return nil, invalid("a change is missing its data")
		} else if len(entry.Data) > maxEntryDataBytes {
			return nil, invalid("a change is too large to store")
		}

		entry.Seq = 0
		key := EntryKey(entry)
		if at, seen := index[key]; seen {
			entries[at] = entry
			continue
		}
		index[key] = len(entries)
		entries = append(entries, entry)
	}

	return entries, nil
}

// EntryKey is a record's identity, and its document id in the datastore.
func EntryKey(entry domain.Entry) string {
	return entry.Kind + ":" + entry.Id
}
