package infrastructure

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/raiesbo/lift-log/config"
	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

// --- fakes: the same contracts the Firestore repositories keep ----------------------------

type fakeVerifier struct {
	identities map[string]usecases.GoogleIdentity
}

func (f *fakeVerifier) Verify(_ context.Context, credential string) (usecases.GoogleIdentity, error) {
	identity, ok := f.identities[credential]
	if !ok {
		return usecases.GoogleIdentity{}, usecases.ErrInvalidCredential
	}
	return identity, nil
}

type fakeAllowlist struct {
	emails map[string]bool
	reads  int
}

func (f *fakeAllowlist) Allows(_ context.Context, email string) (bool, error) {
	f.reads++
	return f.emails[email], nil
}

type fakeStore struct {
	mu         sync.Mutex
	users      map[string]*domain.User
	identities map[string]string
	entries    map[string]map[string]domain.Entry
	seq        map[string]int64
	nextId     int
}

func newFakeStore() *fakeStore {
	return &fakeStore{
		users:      map[string]*domain.User{},
		identities: map[string]string{},
		entries:    map[string]map[string]domain.Entry{},
		seq:        map[string]int64{},
	}
}

func (f *fakeStore) FindOrCreateByGoogleSubject(_ context.Context, subject, email string) (*domain.User, error) {
	f.mu.Lock()
	defer f.mu.Unlock()

	if userId, ok := f.identities[subject]; ok {
		if user, ok := f.users[userId]; ok {
			user.Email = email
			return user, nil
		}
	}
	f.nextId++
	user := &domain.User{Id: fmt.Sprintf("user-%d", f.nextId), Email: email, CreatedAt: time.Now()}
	f.users[user.Id] = user
	f.identities[subject] = user.Id
	return user, nil
}

func (f *fakeStore) FindById(_ context.Context, userId string) (*domain.User, error) {
	f.mu.Lock()
	defer f.mu.Unlock()

	user, ok := f.users[userId]
	if !ok {
		return nil, usecases.ErrNotFound
	}
	return user, nil
}

func (f *fakeStore) Delete(_ context.Context, userId string) error {
	f.mu.Lock()
	defer f.mu.Unlock()

	if _, ok := f.users[userId]; !ok {
		return usecases.ErrNotFound
	}
	delete(f.users, userId)
	delete(f.entries, userId)
	for subject, id := range f.identities {
		if id == userId {
			delete(f.identities, subject)
		}
	}
	return nil
}

func (f *fakeStore) Apply(_ context.Context, userId string, entries []domain.Entry, supersedes func(domain.Entry, *domain.Entry) bool) ([]domain.Entry, error) {
	f.mu.Lock()
	defer f.mu.Unlock()

	if _, ok := f.users[userId]; !ok {
		return nil, usecases.ErrNotFound
	}
	var refused []domain.Entry
	if f.entries[userId] == nil {
		f.entries[userId] = map[string]domain.Entry{}
	}
	for _, entry := range entries {
		key := usecases.EntryKey(entry)
		var stored *domain.Entry
		if current, ok := f.entries[userId][key]; ok {
			stored = &current
		}
		if !supersedes(entry, stored) {
			refused = append(refused, *stored)
			continue
		}
		f.seq[userId]++
		entry.Seq = f.seq[userId]
		f.entries[userId][key] = entry
	}
	return refused, nil
}

func (f *fakeStore) Since(_ context.Context, userId string, after int64, limit int) ([]domain.Entry, error) {
	f.mu.Lock()
	defer f.mu.Unlock()

	page := []domain.Entry{}
	for _, entry := range f.entries[userId] {
		if entry.Seq > after {
			page = append(page, entry)
		}
	}
	slices.SortFunc(page, func(a, b domain.Entry) int { return int(a.Seq - b.Seq) })
	if len(page) > limit {
		page = page[:limit]
	}
	return page, nil
}

// --- harness ----------------------------------------------------------------------------

type harness struct {
	router    http.Handler
	store     *fakeStore
	allowlist *fakeAllowlist
	tokens    *config.TokenService
}

const allowedOrigin = "https://lift-log.example"

func newHarness(t *testing.T) *harness {
	t.Helper()

	store := newFakeStore()
	allowlist := &fakeAllowlist{emails: map[string]bool{"lifter@example.com": true, "partner@example.com": true}}
	verifier := &fakeVerifier{identities: map[string]usecases.GoogleIdentity{
		"lifter-credential":   {Subject: "100", Email: "Lifter@Example.com"},
		"partner-credential":  {Subject: "200", Email: "partner@example.com"},
		"stranger-credential": {Subject: "300", Email: "stranger@example.com"},
	}}
	tokens := config.NewTokenService("test-secret-test-secret-test-secret")

	app := &Application{
		Cfg:      Config{Env: "test", CORSOrigins: []string{allowedOrigin}},
		Tokens:   tokens,
		UsersSrv: usecases.NewUsersService(verifier, allowlist, store),
		SyncSrv:  usecases.NewSyncService(store),
	}

	return &harness{router: app.Router(), store: store, allowlist: allowlist, tokens: tokens}
}

func (h *harness) do(t *testing.T, method, path, token, body string) *httptest.ResponseRecorder {
	t.Helper()

	request := httptest.NewRequest(method, path, strings.NewReader(body))
	if body != "" {
		request.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		request.Header.Set("Authorization", "Bearer "+token)
	}

	recorder := httptest.NewRecorder()
	h.router.ServeHTTP(recorder, request)
	return recorder
}

func (h *harness) signIn(t *testing.T, credential string) string {
	t.Helper()

	response := h.do(t, http.MethodPost, "/v1/auth/google", "", fmt.Sprintf(`{"credential":%q}`, credential))
	if response.Code != http.StatusOK {
		t.Fatalf("sign-in: expected 200, got %d (%s)", response.Code, response.Body)
	}

	var decoded struct {
		Token string      `json:"token"`
		User  domain.User `json:"user"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &decoded); err != nil || decoded.Token == "" {
		t.Fatalf("sign-in: unreadable response %s", response.Body)
	}
	return decoded.Token
}

type syncReply struct {
	Cursor  string         `json:"cursor"`
	Changes []domain.Entry `json:"changes"`
	More    bool           `json:"more"`
}

func (h *harness) sync(t *testing.T, token string, cursor *string, changes ...domain.Entry) syncReply {
	t.Helper()

	body, _ := json.Marshal(map[string]any{"cursor": cursor, "changes": orEmpty(changes)})
	response := h.do(t, http.MethodPost, "/v1/sync", token, string(body))
	if response.Code != http.StatusOK {
		t.Fatalf("sync: expected 200, got %d (%s)", response.Code, response.Body)
	}

	var reply syncReply
	if err := json.Unmarshal(response.Body.Bytes(), &reply); err != nil {
		t.Fatalf("sync: unreadable response %s", response.Body)
	}
	return reply
}

func orEmpty(changes []domain.Entry) []domain.Entry {
	if changes == nil {
		return []domain.Entry{}
	}
	return changes
}

func set(id string, updatedAt int64, reps int) domain.Entry {
	return domain.Entry{
		Kind:      "set",
		Id:        id,
		UpdatedAt: updatedAt,
		Data:      json.RawMessage(fmt.Sprintf(`{"id":%q,"reps":%d}`, id, reps)),
	}
}

func ptr(value string) *string { return &value }

// --- sign-in and access ------------------------------------------------------------------

func TestSignInIssuesASessionForAnAllowlistedAccount(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")

	if _, err := h.tokens.UserId(token); err != nil {
		t.Fatalf("issued token does not validate: %v", err)
	}
}

// There is no sign-up: an uninvited account is refused before anything is written.
func TestSignInRefusesAnAccountOffTheAllowlistAndStoresNothing(t *testing.T) {
	h := newHarness(t)

	response := h.do(t, http.MethodPost, "/v1/auth/google", "", `{"credential":"stranger-credential"}`)

	if response.Code != http.StatusForbidden {
		t.Fatalf("expected 403, got %d (%s)", response.Code, response.Body)
	}
	if len(h.store.users) != 0 || len(h.store.identities) != 0 {
		t.Fatal("a refused sign-in created an account")
	}
}

func TestSignInRefusesACredentialThatDoesNotVerify(t *testing.T) {
	h := newHarness(t)

	response := h.do(t, http.MethodPost, "/v1/auth/google", "", `{"credential":"forged"}`)

	if response.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d (%s)", response.Code, response.Body)
	}
	if h.allowlist.reads != 0 {
		t.Fatal("an unverified credential cost an allowlist read")
	}
}

func TestSignInRejectsMalformedBodies(t *testing.T) {
	h := newHarness(t)

	for name, body := range map[string]string{
		"empty credential": `{"credential":""}`,
		"not JSON":         `credential=lifter`,
		"unknown field":    `{"credential":"lifter-credential","admin":true}`,
		"trailing value":   `{"credential":"lifter-credential"}{}`,
	} {
		t.Run(name, func(t *testing.T) {
			if response := h.do(t, http.MethodPost, "/v1/auth/google", "", body); response.Code != http.StatusBadRequest {
				t.Fatalf("expected 400, got %d (%s)", response.Code, response.Body)
			}
		})
	}
}

func TestSignInRefusesAnOversizedBody(t *testing.T) {
	h := newHarness(t)

	body := fmt.Sprintf(`{"credential":%q}`, strings.Repeat("x", maxSignInBytes))
	if response := h.do(t, http.MethodPost, "/v1/auth/google", "", body); response.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413, got %d", response.Code)
	}
}

// The same Google account signing in on a second device reaches the same account.
func TestSignInTwiceIsTheSameAccount(t *testing.T) {
	h := newHarness(t)

	first, _ := h.tokens.UserId(h.signIn(t, "lifter-credential"))
	second, _ := h.tokens.UserId(h.signIn(t, "lifter-credential"))

	if first != second {
		t.Fatalf("expected one account, got %q and %q", first, second)
	}
}

func TestProtectedRoutesRequireAValidToken(t *testing.T) {
	h := newHarness(t)
	forged, _ := config.NewTokenService("another-secret-another-secret-12").Create("user-1")

	for _, route := range []struct{ method, path string }{
		{http.MethodPost, "/v1/sync"},
		{http.MethodDelete, "/v1/account"},
	} {
		for name, token := range map[string]string{"no token": "", "garbage": "not-a-jwt", "wrong key": forged} {
			t.Run(route.path+" "+name, func(t *testing.T) {
				response := h.do(t, route.method, route.path, token, `{"cursor":null,"changes":[]}`)
				if response.Code != http.StatusUnauthorized {
					t.Fatalf("expected 401, got %d (%s)", response.Code, response.Body)
				}
			})
		}
	}
}

// Revoking access must not wait for a 30-day token to run out.
func TestTakingSomeoneOffTheAllowlistRefusesTheirNextRequest(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")
	h.sync(t, token, nil)

	delete(h.allowlist.emails, "lifter@example.com")

	response := h.do(t, http.MethodPost, "/v1/sync", token, `{"cursor":null,"changes":[]}`)
	if response.Code != http.StatusForbidden {
		t.Fatalf("expected 403, got %d (%s)", response.Code, response.Body)
	}
}

func TestADeletedAccountsTokenStopsWorking(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")
	h.sync(t, token, nil, set("a", 10, 5))

	if response := h.do(t, http.MethodDelete, "/v1/account", token, ""); response.Code != http.StatusNoContent {
		t.Fatalf("delete: expected 204, got %d (%s)", response.Code, response.Body)
	}
	if response := h.do(t, http.MethodPost, "/v1/sync", token, `{"cursor":null,"changes":[]}`); response.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 after deletion, got %d (%s)", response.Code, response.Body)
	}

	// Signing in again is a new, empty account — not the old data under a new token.
	fresh := h.signIn(t, "lifter-credential")
	if reply := h.sync(t, fresh, nil); len(reply.Changes) != 0 {
		t.Fatalf("a re-created account still sees %d old entries", len(reply.Changes))
	}
}

// --- sync --------------------------------------------------------------------------------

func TestSyncRoundTripsBetweenTwoDevices(t *testing.T) {
	h := newHarness(t)
	phone := h.signIn(t, "lifter-credential")
	laptop := h.signIn(t, "lifter-credential")

	pushed := h.sync(t, phone, nil, set("a", 10, 5), domain.Entry{Kind: "pref", Id: "unit", UpdatedAt: 10, Data: json.RawMessage(`"lb"`)})
	if len(pushed.Changes) != 2 {
		t.Fatalf("expected the push echoed back, got %d entries", len(pushed.Changes))
	}

	pulled := h.sync(t, laptop, nil)
	if len(pulled.Changes) != 2 || pulled.More {
		t.Fatalf("expected both entries on the second device, got %+v", pulled)
	}
	if string(pulled.Changes[1].Data) != `"lb"` {
		t.Fatalf("data came back changed: %s", pulled.Changes[1].Data)
	}

	again := h.sync(t, laptop, ptr(pulled.Cursor))
	if len(again.Changes) != 0 || again.Cursor != pulled.Cursor {
		t.Fatalf("expected nothing new and the same cursor, got %+v", again)
	}
}

func TestNewestStampWinsAndATieKeepsWhatIsStored(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")

	h.sync(t, token, nil, set("a", 20, 5))
	h.sync(t, token, nil, set("a", 10, 1)) // older: refused
	h.sync(t, token, nil, set("a", 20, 2)) // tie: refused

	reply := h.sync(t, token, nil)
	if len(reply.Changes) != 1 || !strings.Contains(string(reply.Changes[0].Data), `"reps":5`) {
		t.Fatalf("expected the first stamp-20 write to stand, got %s", reply.Changes[0].Data)
	}

	h.sync(t, token, nil, set("a", 21, 9))
	reply = h.sync(t, token, nil)
	if !strings.Contains(string(reply.Changes[0].Data), `"reps":9`) {
		t.Fatalf("expected the newer write to win, got %s", reply.Changes[0].Data)
	}
}

// A device whose clock runs behind pulls a newer version, edits it, and pushes an older stamp. The
// server refuses it; unless it hands the winner back, that device keeps its losing edit for ever.
func TestARefusedPushComesBackAsTheStoredWinner(t *testing.T) {
	h := newHarness(t)
	ahead := h.signIn(t, "lifter-credential")
	behind := h.signIn(t, "lifter-credential")

	h.sync(t, ahead, nil, set("a", 100, 5))
	cursor := h.sync(t, behind, nil).Cursor

	reply := h.sync(t, behind, ptr(cursor), set("a", 90, 7))

	if len(reply.Changes) != 1 || reply.Changes[0].UpdatedAt != 100 || !strings.Contains(string(reply.Changes[0].Data), `"reps":5`) {
		t.Fatalf("expected the stored winner back, got %+v", reply.Changes)
	}
	if reply.Cursor != cursor {
		t.Fatalf("a refused push moved the cursor from %s to %s", cursor, reply.Cursor)
	}
}

func TestResponsesAreNeverCached(t *testing.T) {
	h := newHarness(t)
	response := h.do(t, http.MethodPost, "/v1/auth/google", "", `{"credential":"lifter-credential"}`)

	if response.Header().Get("Cache-Control") != "no-store" || response.Header().Get("X-Content-Type-Options") != "nosniff" {
		t.Fatalf("missing cache or sniffing headers: %v", response.Header())
	}
}

func TestADeletionTravelsWithoutData(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")
	h.sync(t, token, nil, set("a", 10, 5))

	gone := domain.Entry{Kind: "set", Id: "a", UpdatedAt: 11, Deleted: true, Data: json.RawMessage(`{"stale":true}`)}
	reply := h.sync(t, token, nil, gone)

	response := h.do(t, http.MethodPost, "/v1/sync", token, `{"cursor":null,"changes":[]}`)
	if strings.Contains(response.Body.String(), "stale") || !reply.Changes[0].Deleted {
		t.Fatalf("expected a bare deletion, got %s", response.Body)
	}
}

func TestOneAccountNeverSeesAnothersEntries(t *testing.T) {
	h := newHarness(t)
	owner := h.signIn(t, "lifter-credential")
	other := h.signIn(t, "partner-credential")

	h.sync(t, owner, nil, set("private", 10, 5))

	if reply := h.sync(t, other, nil); len(reply.Changes) != 0 {
		t.Fatalf("another account's entries leaked: %+v", reply.Changes)
	}
	// Writing the same record id from the other account must not touch the owner's.
	h.sync(t, other, nil, set("private", 99, 1))
	if reply := h.sync(t, owner, nil); !strings.Contains(string(reply.Changes[0].Data), `"reps":5`) {
		t.Fatalf("another account overwrote this one: %s", reply.Changes[0].Data)
	}
}

func TestSyncPagesAndTheCursorResumesWhereItStopped(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")

	total := usecases.PullPageSize + 50
	for start := 0; start < total; start += usecases.MaxChangesPerRequest {
		batch := []domain.Entry{}
		for i := start; i < min(start+usecases.MaxChangesPerRequest, total); i++ {
			batch = append(batch, set(fmt.Sprintf("s%d", i), 1, 1))
		}
		h.sync(t, token, ptr("999999"), batch...)
	}

	first := h.sync(t, token, nil)
	if len(first.Changes) != usecases.PullPageSize || !first.More {
		t.Fatalf("expected a full first page with more, got %d more=%v", len(first.Changes), first.More)
	}
	second := h.sync(t, token, ptr(first.Cursor))
	if len(second.Changes) != 50 || second.More {
		t.Fatalf("expected the remaining 50, got %d more=%v", len(second.Changes), second.More)
	}
}

// The client checks `Array.isArray(changes)`; a nil slice would serialise as null and fail it.
func TestAnEmptyPullIsAnEmptyListNotNull(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")

	response := h.do(t, http.MethodPost, "/v1/sync", token, `{"cursor":null,"changes":[]}`)
	if !strings.Contains(response.Body.String(), `"changes":[]`) {
		t.Fatalf("expected an empty list, got %s", response.Body)
	}
}

func TestSyncRejectsMalformedChanges(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")

	tooMany := make([]string, usecases.MaxChangesPerRequest+1)
	for i := range tooMany {
		tooMany[i] = fmt.Sprintf(`{"kind":"set","id":"s%d","updatedAt":1,"deleted":false,"data":{}}`, i)
	}

	for name, body := range map[string]string{
		"kind with a slash":      `{"cursor":null,"changes":[{"kind":"set/x","id":"a","updatedAt":1,"deleted":false,"data":{}}]}`,
		"kind reserved":          `{"cursor":null,"changes":[{"kind":"__x","id":"a","updatedAt":1,"deleted":false,"data":{}}]}`,
		"id with a slash":        `{"cursor":null,"changes":[{"kind":"set","id":"a/../b","updatedAt":1,"deleted":false,"data":{}}]}`,
		"empty id":               `{"cursor":null,"changes":[{"kind":"set","id":"","updatedAt":1,"deleted":false,"data":{}}]}`,
		"negative stamp":         `{"cursor":null,"changes":[{"kind":"set","id":"a","updatedAt":-1,"deleted":false,"data":{}}]}`,
		"fractional stamp":       `{"cursor":null,"changes":[{"kind":"set","id":"a","updatedAt":1.5,"deleted":false,"data":{}}]}`,
		"live without data":      `{"cursor":null,"changes":[{"kind":"set","id":"a","updatedAt":1,"deleted":false}]}`,
		"live with null data":    `{"cursor":null,"changes":[{"kind":"set","id":"a","updatedAt":1,"deleted":false,"data":null}]}`,
		"unknown envelope field": `{"cursor":null,"changes":[{"kind":"set","id":"a","updatedAt":1,"deleted":false,"data":{},"seq":5}]}`,
		"cursor not a number":    `{"cursor":"abc","changes":[]}`,
		"negative cursor":        `{"cursor":"-1","changes":[]}`,
		"too many changes":       `{"cursor":null,"changes":[` + strings.Join(tooMany, ",") + `]}`,
	} {
		t.Run(name, func(t *testing.T) {
			if response := h.do(t, http.MethodPost, "/v1/sync", token, body); response.Code != http.StatusBadRequest {
				t.Fatalf("expected 400, got %d (%s)", response.Code, response.Body)
			}
		})
	}
}

func TestSyncRefusesAnOversizedRecord(t *testing.T) {
	h := newHarness(t)
	token := h.signIn(t, "lifter-credential")

	big := fmt.Sprintf(`{"cursor":null,"changes":[{"kind":"set","id":"a","updatedAt":1,"deleted":false,"data":%q}]}`, strings.Repeat("x", 70<<10))
	if response := h.do(t, http.MethodPost, "/v1/sync", token, big); response.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", response.Code)
	}
}

// --- CORS --------------------------------------------------------------------------------

func TestCORSEchoesOnlyAllowlistedOrigins(t *testing.T) {
	h := newHarness(t)

	preflight := func(origin string) *httptest.ResponseRecorder {
		request := httptest.NewRequest(http.MethodOptions, "/v1/sync", nil)
		request.Header.Set("Origin", origin)
		request.Header.Set("Access-Control-Request-Method", http.MethodPost)
		request.Header.Set("Access-Control-Request-Headers", "authorization, content-type")
		recorder := httptest.NewRecorder()
		h.router.ServeHTTP(recorder, request)
		return recorder
	}

	allowed := preflight(allowedOrigin)
	if allowed.Header().Get("Access-Control-Allow-Origin") != allowedOrigin {
		t.Fatalf("expected the allowlisted origin echoed, got %q", allowed.Header().Get("Access-Control-Allow-Origin"))
	}
	// Every non-simple header the client sends must be listed, or the browser drops the request
	// before it is sent and the user is told to check their connection.
	headers := strings.ToLower(allowed.Header().Get("Access-Control-Allow-Headers"))
	for _, header := range []string{"authorization", "content-type"} {
		if !strings.Contains(headers, header) {
			t.Fatalf("preflight does not allow %q: %q", header, headers)
		}
	}

	if refused := preflight("https://evil.example"); refused.Header().Get("Access-Control-Allow-Origin") != "" {
		t.Fatal("an unlisted origin was allowed")
	}
}
