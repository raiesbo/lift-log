package persistence

import (
	"context"
	"errors"
	"time"

	"cloud.google.com/go/firestore"
	"github.com/google/uuid"

	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

var errInvalidEmail = errors.New("that email can't be used as an allowlist key")

type userDoc struct {
	Email         string    `firestore:"email"`
	GoogleSubject string    `firestore:"googleSubject"`
	CreatedAt     time.Time `firestore:"createdAt"`
	Seq           int64     `firestore:"seq"`
}

type identityDoc struct {
	UserId string `firestore:"userId"`
}

type UsersRepo struct {
	client *firestore.Client
}

func NewUsersRepo(client *firestore.Client) *UsersRepo {
	return &UsersRepo{client: client}
}

func (ur *UsersRepo) users() *firestore.CollectionRef {
	return ur.client.Collection(usersCollection)
}

// FindOrCreateByGoogleSubject runs in a transaction so two devices signing in at once can't each
// create an account. The user id is random rather than the subject: a deleted account then has an
// id no surviving token names, so an old device's token cannot reach the next account's data with
// a cursor from the last one.
func (ur *UsersRepo) FindOrCreateByGoogleSubject(ctx context.Context, subject, email string) (*domain.User, error) {
	if !safeDocId(subject) {
		return nil, usecases.ErrInvalidCredential
	}
	identityRef := ur.client.Collection(identitiesCollection).Doc(subject)

	var user *domain.User
	err := ur.client.RunTransaction(ctx, func(ctx context.Context, tx *firestore.Transaction) error {
		user = nil

		identitySnap, err := tx.Get(identityRef)
		if err != nil && !isNotFound(err) {
			return err
		}

		if identitySnap != nil && identitySnap.Exists() {
			var identity identityDoc
			if err := identitySnap.DataTo(&identity); err != nil {
				return err
			}
			if safeDocId(identity.UserId) {
				userRef := ur.users().Doc(identity.UserId)
				userSnap, err := tx.Get(userRef)
				if err != nil && !isNotFound(err) {
					return err
				}
				if userSnap != nil && userSnap.Exists() {
					var stored userDoc
					if err := userSnap.DataTo(&stored); err != nil {
						return err
					}
					// The allowlist reads the stored email on every request, so it follows Google's.
					if stored.Email != email {
						if err := tx.Update(userRef, []firestore.Update{{Path: "email", Value: email}}); err != nil {
							return err
						}
					}
					user = &domain.User{Id: userRef.ID, Email: email, CreatedAt: stored.CreatedAt}
					return nil
				}
			}
		}

		// No identity, or one left pointing at a user that is gone: a new account.
		userRef := ur.users().Doc(uuid.NewString())
		created := userDoc{Email: email, GoogleSubject: subject, CreatedAt: time.Now().UTC()}
		if err := tx.Create(userRef, created); err != nil {
			return err
		}
		if err := tx.Set(identityRef, identityDoc{UserId: userRef.ID}); err != nil {
			return err
		}
		user = &domain.User{Id: userRef.ID, Email: email, CreatedAt: created.CreatedAt}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return user, nil
}

func (ur *UsersRepo) FindById(ctx context.Context, userId string) (*domain.User, error) {
	if !safeDocId(userId) {
		return nil, usecases.ErrNotFound
	}

	snap, err := ur.users().Doc(userId).Get(ctx)
	if isNotFound(err) {
		return nil, usecases.ErrNotFound
	}
	if err != nil {
		return nil, err
	}

	var stored userDoc
	if err := snap.DataTo(&stored); err != nil {
		return nil, err
	}
	return &domain.User{Id: userId, Email: stored.Email, CreatedAt: stored.CreatedAt}, nil
}

// Delete sweeps the entries, removes the user and identity in one transaction, then sweeps again.
// The first sweep failing leaves the account whole, so the request can simply be retried; once the
// user document is gone every token is a 401 and `EntriesRepo.Apply` refuses to write, so the
// second sweep only collects what a device wrote while the first was running.
func (ur *UsersRepo) Delete(ctx context.Context, userId string) error {
	if !safeDocId(userId) {
		return usecases.ErrNotFound
	}
	userRef := ur.users().Doc(userId)
	entries := userRef.Collection(entriesCollection)

	if err := deleteCollection(ctx, ur.client, entries); err != nil {
		return err
	}

	err := ur.client.RunTransaction(ctx, func(ctx context.Context, tx *firestore.Transaction) error {
		snap, err := tx.Get(userRef)
		if isNotFound(err) {
			return usecases.ErrNotFound
		}
		if err != nil {
			return err
		}

		var stored userDoc
		if err := snap.DataTo(&stored); err != nil {
			return err
		}
		if safeDocId(stored.GoogleSubject) {
			if err := tx.Delete(ur.client.Collection(identitiesCollection).Doc(stored.GoogleSubject)); err != nil {
				return err
			}
		}
		return tx.Delete(userRef)
	})
	if err != nil {
		return err
	}

	return deleteCollection(ctx, ur.client, entries)
}

// deleteCollection deletes in pages, so an account of any size is removed without holding it all
// in memory. Select() with no fields fetches ids only.
func deleteCollection(ctx context.Context, client *firestore.Client, collection *firestore.CollectionRef) error {
	const page = 400
	for {
		snaps, err := collection.Select().Limit(page).Documents(ctx).GetAll()
		if err != nil {
			return err
		}
		if len(snaps) == 0 {
			return nil
		}

		writer := client.BulkWriter(ctx)
		jobs := make([]*firestore.BulkWriterJob, 0, len(snaps))
		for _, snap := range snaps {
			job, err := writer.Delete(snap.Ref)
			if err != nil {
				writer.End()
				return err
			}
			jobs = append(jobs, job)
		}
		writer.End()

		for _, job := range jobs {
			if _, err := job.Results(); err != nil {
				return err
			}
		}
	}
}
