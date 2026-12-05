package persistence

import (
	"context"

	"cloud.google.com/go/firestore"
)

type Allowlist struct {
	client *firestore.Client
}

func NewAllowlist(client *firestore.Client) *Allowlist {
	return &Allowlist{client: client}
}

// Allows expects the normalised email, which is also the document id an operator creates.
func (a *Allowlist) Allows(ctx context.Context, email string) (bool, error) {
	if !safeDocId(email) {
		return false, nil
	}

	_, err := a.client.Collection(allowlistCollection).Doc(email).Get(ctx)
	if isNotFound(err) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return true, nil
}

// Grant and Revoke serve `cmd/allowlist`; the server itself only ever reads the list.
func (a *Allowlist) Grant(ctx context.Context, email string) error {
	if !safeDocId(email) {
		return errInvalidEmail
	}
	_, err := a.client.Collection(allowlistCollection).Doc(email).Set(ctx, map[string]any{"grantedAt": firestore.ServerTimestamp})
	return err
}

func (a *Allowlist) Revoke(ctx context.Context, email string) error {
	if !safeDocId(email) {
		return errInvalidEmail
	}
	_, err := a.client.Collection(allowlistCollection).Doc(email).Delete(ctx)
	return err
}

func (a *Allowlist) List(ctx context.Context) ([]string, error) {
	refs, err := a.client.Collection(allowlistCollection).DocumentRefs(ctx).GetAll()
	if err != nil {
		return nil, err
	}
	emails := make([]string, 0, len(refs))
	for _, ref := range refs {
		emails = append(emails, ref.ID)
	}
	return emails, nil
}
