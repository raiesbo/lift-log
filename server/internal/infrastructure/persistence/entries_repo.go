package persistence

import (
	"context"
	"encoding/json"

	"cloud.google.com/go/firestore"

	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

// entryDoc keeps `data` as the client's JSON text rather than a map. The server never reads it,
// and a string round-trips exactly — a map would renumber integers as floats and refuse arrays
// nested in arrays, both of which are the client's business, not the datastore's.
type entryDoc struct {
	Kind      string `firestore:"kind"`
	Id        string `firestore:"id"`
	UpdatedAt int64  `firestore:"updatedAt"`
	Deleted   bool   `firestore:"deleted"`
	Data      string `firestore:"data"`
	Seq       int64  `firestore:"seq"`
}

func (doc entryDoc) entry() domain.Entry {
	entry := domain.Entry{Kind: doc.Kind, Id: doc.Id, UpdatedAt: doc.UpdatedAt, Deleted: doc.Deleted, Seq: doc.Seq}
	if !doc.Deleted {
		entry.Data = json.RawMessage(doc.Data)
	}
	return entry
}

type EntriesRepo struct {
	client *firestore.Client
}

func NewEntriesRepo(client *firestore.Client) *EntriesRepo {
	return &EntriesRepo{client: client}
}

// Apply reads the user's counter and every touched entry, then writes the winners, all in one
// transaction. Every write to a user's entries goes through their user document, so Firestore
// serialises them per user: sequence order is commit order, and a pull can never see seq 12
// before seq 11 has committed. A user document that is gone means a deleted account — nothing is
// written for it.
func (er *EntriesRepo) Apply(
	ctx context.Context,
	userId string,
	entries []domain.Entry,
	supersedes func(domain.Entry, *domain.Entry) bool,
) ([]domain.Entry, error) {
	if !safeDocId(userId) {
		return nil, usecases.ErrNotFound
	}
	userRef := er.client.Collection(usersCollection).Doc(userId)
	entriesRef := userRef.Collection(entriesCollection)

	refs := make([]*firestore.DocumentRef, len(entries))
	for i, entry := range entries {
		key := usecases.EntryKey(entry)
		if !safeDocId(key) {
			return nil, usecases.ValidationError{Message: "a change has an invalid id"}
		}
		refs[i] = entriesRef.Doc(key)
	}

	var refused []domain.Entry
	err := er.client.RunTransaction(ctx, func(ctx context.Context, tx *firestore.Transaction) error {
		// The function reruns on contention; nothing may carry over from an attempt that aborted.
		refused = nil

		userSnap, err := tx.Get(userRef)
		if isNotFound(err) {
			return usecases.ErrNotFound
		}
		if err != nil {
			return err
		}
		var user userDoc
		if err := userSnap.DataTo(&user); err != nil {
			return err
		}

		snaps, err := tx.GetAll(refs)
		if err != nil {
			return err
		}

		seq := user.Seq
		for i, entry := range entries {
			var stored *domain.Entry
			if snaps[i].Exists() {
				var doc entryDoc
				if err := snaps[i].DataTo(&doc); err != nil {
					return err
				}
				current := doc.entry()
				stored = &current
			}
			if !supersedes(entry, stored) {
				refused = append(refused, *stored)
				continue
			}

			seq++
			doc := entryDoc{Kind: entry.Kind, Id: entry.Id, UpdatedAt: entry.UpdatedAt, Deleted: entry.Deleted, Seq: seq}
			if !entry.Deleted {
				doc.Data = string(entry.Data)
			}
			if err := tx.Set(refs[i], doc); err != nil {
				return err
			}
		}

		if seq == user.Seq {
			return nil
		}
		return tx.Update(userRef, []firestore.Update{{Path: "seq", Value: seq}})
	})
	if err != nil {
		return nil, err
	}
	return refused, nil
}

func (er *EntriesRepo) Since(ctx context.Context, userId string, after int64, limit int) ([]domain.Entry, error) {
	if !safeDocId(userId) {
		return nil, usecases.ErrNotFound
	}

	snaps, err := er.client.Collection(usersCollection).Doc(userId).Collection(entriesCollection).
		Where("seq", ">", after).
		OrderBy("seq", firestore.Asc).
		Limit(limit).
		Documents(ctx).GetAll()
	if err != nil {
		return nil, err
	}

	entries := make([]domain.Entry, 0, len(snaps))
	for _, snap := range snaps {
		var doc entryDoc
		if err := snap.DataTo(&doc); err != nil {
			return nil, err
		}
		entries = append(entries, doc.entry())
	}
	return entries, nil
}
