package persistence

import (
	"strings"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

/*
 * The layout, all under the project's (default) database — the only one the free tier covers:
 *
 *   allowedUsers/{email}           who may sync; the document's existence is the grant
 *   identities/{googleSubject}     { userId }, so an account survives a change of Google email
 *   users/{userId}                 { email, googleSubject, createdAt, seq }
 *   users/{userId}/entries/{kind:id}  { kind, id, updatedAt, deleted, data, seq }
 */
const (
	allowlistCollection  = "allowedUsers"
	identitiesCollection = "identities"
	usersCollection      = "users"
	entriesCollection    = "entries"
)

// safeDocId rejects what would make Doc() address a different path or a reserved id. Every id
// reaching this layer has been validated or signed already; this is the last line, not the first.
func safeDocId(id string) bool {
	return id != "" && len(id) <= 1500 && !strings.Contains(id, "/") &&
		id != "." && id != ".." && !(strings.HasPrefix(id, "__") && strings.HasSuffix(id, "__"))
}

func isNotFound(err error) bool {
	return status.Code(err) == codes.NotFound
}
