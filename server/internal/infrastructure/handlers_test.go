package infrastructure

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"reflect"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/raiesbo/lift-log/config"
	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

const validPayload = `{"format":"lift-log-backup","version":2,"exportedAt":"2026-09-03T10:00:00.000Z","workouts":[],"sets":[],"routines":[]}`

// --- fakes -------------------------------------------------------------------------------

type fakeUserRepo struct {
	users  map[string]*domain.User
	nextId int
}

func newFakeUserRepo() *fakeUserRepo {
	return &fakeUserRepo{users: map[string]*domain.User{}}
}

func (f *fakeUserRepo) Create(_ context.Context, email, emailNorm, passwordHash string) (*domain.User, error) {
	for _, user := range f.users {
		if strings.ToLower(user.Email) == emailNorm {
			return nil, usecases.ErrEmailTaken
		}
	}

	f.nextId++
	user := &domain.User{
		Id:           fmt.Sprintf("user-%d", f.nextId),
		Email:        email,
		PasswordHash: passwordHash,
		CreatedAt:    time.Now(),
	}
	f.users[user.Id] = user

	return user, nil
}

func (f *fakeUserRepo) FindById(_ context.Context, userId string) (*domain.User, error) {
	user, ok := f.users[userId]
	if !ok {
		return nil, usecases.ErrNotFound
	}
	return user, nil
}

func (f *fakeUserRepo) FindByEmailNorm(_ context.Context, emailNorm string) (*domain.User, error) {
	for _, user := range f.users {
		if strings.ToLower(user.Email) == emailNorm {
			return user, nil
		}
	}
	return nil, usecases.ErrNotFound
}

func (f *fakeUserRepo) Delete(_ context.Context, userId string) error {
	if _, ok := f.users[userId]; !ok {
		return usecases.ErrNotFound
	}
	delete(f.users, userId)
	return nil
}

type fakeBackupRepo struct {
	backups []domain.Backup
	nextId  int
}

func (f *fakeBackupRepo) Create(_ context.Context, backup *domain.Backup) (*domain.Backup, error) {
	f.nextId++
	stored := *backup
	stored.Id = fmt.Sprintf("backup-%d", f.nextId)
	stored.CreatedAt = time.Now()

	f.backups = append(f.backups, stored)
	return &stored, nil
}

func (f *fakeBackupRepo) mine(userId string) []domain.Backup {
	mine := []domain.Backup{}
	for _, backup := range f.backups {
		if backup.UserId == userId {
			mine = append(mine, backup)
		}
	}
	slices.Reverse(mine)
	return mine
}

func (f *fakeBackupRepo) FindLatest(_ context.Context, userId string) (*domain.Backup, error) {
	mine := f.mine(userId)
	if len(mine) == 0 {
		return nil, usecases.ErrNotFound
	}
	return &mine[0], nil
}

func (f *fakeBackupRepo) FindById(_ context.Context, userId, backupId string) (*domain.Backup, error) {
	for _, backup := range f.mine(userId) {
		if backup.Id == backupId {
			return &backup, nil
		}
	}
	return nil, usecases.ErrNotFound
}

func (f *fakeBackupRepo) List(_ context.Context, userId string) ([]domain.Backup, error) {
	return f.mine(userId), nil
}

func (f *fakeBackupRepo) DeleteAll(_ context.Context, userId string) error {
	kept := []domain.Backup{}
	for _, backup := range f.backups {
		if backup.UserId != userId {
			kept = append(kept, backup)
		}
	}
	f.backups = kept
	return nil
}

// --- harness -----------------------------------------------------------------------------

type harness struct {
	app     *Application
	router  http.Handler
	backups *fakeBackupRepo
}

func newHarness(t *testing.T) *harness {
	t.Helper()

	backups := &fakeBackupRepo{}
	app := &Application{
		Cfg:        Config{Env: "test", CORSOrigins: []string{"http://localhost:5173"}},
		Tokens:     config.NewTokenService("test-secret"),
		UsersSrv:   usecases.NewUsersService(newFakeUserRepo()),
		BackupsSrv: usecases.NewBackupsService(backups),
	}

	return &harness{app: app, router: app.Router(), backups: backups}
}

func (h *harness) do(t *testing.T, method, path, token, body string) *httptest.ResponseRecorder {
	t.Helper()

	request := httptest.NewRequest(method, path, bytes.NewBufferString(body))
	if token != "" {
		request.Header.Set("Authorization", "Bearer "+token)
	}

	recorder := httptest.NewRecorder()
	h.router.ServeHTTP(recorder, request)
	return recorder
}

// register creates an account and returns its token.
func (h *harness) register(t *testing.T, email string) string {
	t.Helper()

	body := fmt.Sprintf(`{"email":%q,"password":"a-long-enough-password"}`, email)
	response := h.do(t, http.MethodPost, "/v1/auth/register", "", body)
	if response.Code != http.StatusCreated {
		t.Fatalf("register: expected 201, got %d (%s)", response.Code, response.Body)
	}

	var decoded struct {
		Token string `json:"token"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &decoded); err != nil {
		t.Fatalf("register: could not decode response: %v", err)
	}

	return decoded.Token
}

// --- tests -------------------------------------------------------------------------------

func TestRegisterThenLogin(t *testing.T) {
	h := newHarness(t)
	h.register(t, "lifter@example.com")

	response := h.do(t, http.MethodPost, "/v1/auth/login", "",
		`{"email":"LIFTER@example.com","password":"a-long-enough-password"}`)

	// Uppercase deliberately: the address is matched on its normalized form.
	if response.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d (%s)", response.Code, response.Body)
	}
}

func TestRegisterRejectsDuplicateEmail(t *testing.T) {
	h := newHarness(t)
	h.register(t, "lifter@example.com")

	response := h.do(t, http.MethodPost, "/v1/auth/register", "",
		`{"email":"lifter@example.com","password":"a-long-enough-password"}`)

	if response.Code != http.StatusConflict {
		t.Fatalf("expected 409, got %d (%s)", response.Code, response.Body)
	}
}

func TestRegisterRejectsShortPassword(t *testing.T) {
	h := newHarness(t)

	response := h.do(t, http.MethodPost, "/v1/auth/register", "",
		`{"email":"lifter@example.com","password":"short"}`)

	if response.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d (%s)", response.Code, response.Body)
	}
}

func TestLoginGivesNothingAwayAboutUnknownAccounts(t *testing.T) {
	h := newHarness(t)
	h.register(t, "lifter@example.com")

	wrongPassword := h.do(t, http.MethodPost, "/v1/auth/login", "",
		`{"email":"lifter@example.com","password":"the-wrong-password"}`)
	unknownEmail := h.do(t, http.MethodPost, "/v1/auth/login", "",
		`{"email":"nobody@example.com","password":"a-long-enough-password"}`)

	if wrongPassword.Code != http.StatusUnauthorized || unknownEmail.Code != http.StatusUnauthorized {
		t.Fatalf("expected both to be 401, got %d and %d", wrongPassword.Code, unknownEmail.Code)
	}
	if wrongPassword.Body.String() != unknownEmail.Body.String() {
		t.Fatalf("responses differ, which reveals whether an account exists:\n%s\n%s",
			wrongPassword.Body, unknownEmail.Body)
	}
}

func TestProtectedRoutesRequireAToken(t *testing.T) {
	h := newHarness(t)

	for _, route := range []struct{ method, path string }{
		{http.MethodGet, "/v1/me"},
		{http.MethodDelete, "/v1/me"},
		{http.MethodPut, "/v1/backups/latest"},
		{http.MethodGet, "/v1/backups/latest"},
		{http.MethodGet, "/v1/backups"},
		{http.MethodDelete, "/v1/backups"},
	} {
		t.Run(route.method+" "+route.path, func(t *testing.T) {
			if response := h.do(t, route.method, route.path, "", ""); response.Code != http.StatusUnauthorized {
				t.Fatalf("expected 401, got %d", response.Code)
			}
		})
	}
}

func TestUploadThenDownloadRoundTrip(t *testing.T) {
	h := newHarness(t)
	token := h.register(t, "lifter@example.com")

	if response := h.do(t, http.MethodPut, "/v1/backups/latest", token, validPayload); response.Code != http.StatusCreated {
		t.Fatalf("upload: expected 201, got %d (%s)", response.Code, response.Body)
	}

	response := h.do(t, http.MethodGet, "/v1/backups/latest", token, "")
	if response.Code != http.StatusOK {
		t.Fatalf("download: expected 200, got %d (%s)", response.Code, response.Body)
	}

	var decoded struct {
		FormatVersion int             `json:"formatVersion"`
		SizeBytes     int             `json:"sizeBytes"`
		Payload       json.RawMessage `json:"payload"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &decoded); err != nil {
		t.Fatalf("could not decode response: %v", err)
	}

	if decoded.FormatVersion != 2 {
		t.Fatalf("expected format version 2, got %d", decoded.FormatVersion)
	}
	if decoded.SizeBytes != len(validPayload) {
		t.Fatalf("expected %d bytes, got %d", len(validPayload), decoded.SizeBytes)
	}
	// Semantic, not byte, equality: the payload column is JSONB, so Postgres reorders keys
	// and drops insignificant whitespace. That's fine because the client only ever JSON.parses
	// the payload — but it means "the bytes come back unchanged" is not a property to assert.
	var got, want any
	if err := json.Unmarshal(decoded.Payload, &got); err != nil {
		t.Fatalf("payload isn't valid JSON: %v", err)
	}
	if err := json.Unmarshal([]byte(validPayload), &want); err != nil {
		t.Fatalf("fixture isn't valid JSON: %v", err)
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("payload came back changed:\n%s", decoded.Payload)
	}
}

func TestLatestBackupIsNotFoundBeforeAnyUpload(t *testing.T) {
	h := newHarness(t)
	token := h.register(t, "lifter@example.com")

	if response := h.do(t, http.MethodGet, "/v1/backups/latest", token, ""); response.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d (%s)", response.Code, response.Body)
	}
}

func TestOneUserCannotReadAnothersBackup(t *testing.T) {
	h := newHarness(t)

	owner := h.register(t, "owner@example.com")
	intruder := h.register(t, "intruder@example.com")

	h.do(t, http.MethodPut, "/v1/backups/latest", owner, validPayload)

	ownersBackupId := h.backups.backups[0].Id
	response := h.do(t, http.MethodGet, "/v1/backups/"+ownersBackupId, intruder, "")

	if response.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d (%s)", response.Code, response.Body)
	}
}

func TestUploadRejectsMalformedPayloads(t *testing.T) {
	h := newHarness(t)
	token := h.register(t, "lifter@example.com")

	for name, payload := range map[string]string{
		"not json":       `{not json at all`,
		"empty body":     ``,
		"wrong format":   `{"format":"some-other-app","version":2}`,
		"no format":      `{"version":2}`,
		"no version":     `{"format":"lift-log-backup"}`,
		"version zero":   `{"format":"lift-log-backup","version":0}`,
		"version float":  `{"format":"lift-log-backup","version":2.5}`,
		"absurd version": `{"format":"lift-log-backup","version":1000}`,
	} {
		t.Run(name, func(t *testing.T) {
			response := h.do(t, http.MethodPut, "/v1/backups/latest", token, payload)
			if response.Code != http.StatusBadRequest {
				t.Fatalf("expected 400, got %d (%s)", response.Code, response.Body)
			}
		})
	}
}

func TestUploadRejectsOversizedPayload(t *testing.T) {
	h := newHarness(t)
	token := h.register(t, "lifter@example.com")

	oversized := `{"format":"lift-log-backup","version":2,"padding":"` +
		strings.Repeat("x", maxBackupBytes) + `"}`

	response := h.do(t, http.MethodPut, "/v1/backups/latest", token, oversized)
	if response.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413, got %d (%s)", response.Code, response.Body)
	}
}

func TestDeleteBackupsRemovesEveryCopy(t *testing.T) {
	h := newHarness(t)
	token := h.register(t, "lifter@example.com")

	h.do(t, http.MethodPut, "/v1/backups/latest", token, validPayload)
	h.do(t, http.MethodPut, "/v1/backups/latest", token, validPayload)

	if response := h.do(t, http.MethodDelete, "/v1/backups", token, ""); response.Code != http.StatusNoContent {
		t.Fatalf("expected 204, got %d (%s)", response.Code, response.Body)
	}
	if response := h.do(t, http.MethodGet, "/v1/backups/latest", token, ""); response.Code != http.StatusNotFound {
		t.Fatalf("expected 404 after delete, got %d", response.Code)
	}
}

func TestCORSEchoesOnlyAllowlistedOrigins(t *testing.T) {
	h := newHarness(t)

	for origin, want := range map[string]string{
		"http://localhost:5173": "http://localhost:5173",
		"https://evil.example":  "",
	} {
		t.Run(origin, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodOptions, "/v1/backups/latest", nil)
			request.Header.Set("Origin", origin)

			recorder := httptest.NewRecorder()
			h.router.ServeHTTP(recorder, request)

			if got := recorder.Header().Get("Access-Control-Allow-Origin"); got != want {
				t.Fatalf("expected allow-origin %q, got %q", want, got)
			}
			if recorder.Code != http.StatusNoContent {
				t.Fatalf("expected preflight 204, got %d", recorder.Code)
			}
		})
	}
}

// Every non-simple header the client sends has to be allowlisted or the browser drops the
// request before it is sent — and the client reports that as "couldn't reach the server",
// so the bug reads as a network fault. curl never reproduces it, which is why this is a test.
func TestCORSPreflightAllowsEveryHeaderTheClientSends(t *testing.T) {
	h := newHarness(t)

	request := httptest.NewRequest(http.MethodOptions, "/v1/backups/latest", nil)
	request.Header.Set("Origin", "http://localhost:5173")
	request.Header.Set("Access-Control-Request-Method", http.MethodPut)
	request.Header.Set("Access-Control-Request-Headers", "authorization,content-type,x-device-label")

	recorder := httptest.NewRecorder()
	h.router.ServeHTTP(recorder, request)

	allowed := strings.ToLower(recorder.Header().Get("Access-Control-Allow-Headers"))
	for _, header := range strings.Split(request.Header.Get("Access-Control-Request-Headers"), ",") {
		if !strings.Contains(allowed, strings.TrimSpace(header)) {
			t.Fatalf("preflight does not allow %q; allow-headers is %q", header, allowed)
		}
	}
}

func TestRegisterRejectsAPasswordBcryptCannotHash(t *testing.T) {
	h := newHarness(t)

	// bcrypt errors past 72 bytes; unguarded that surfaced as an unexplained 500.
	body := fmt.Sprintf(`{"email":"lifter@example.com","password":%q}`, strings.Repeat("a", 73))

	response := h.do(t, http.MethodPost, "/v1/auth/register", "", body)
	if response.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d (%s)", response.Code, response.Body)
	}
}

func TestRegisterAcceptsAPasswordAtTheBcryptLimit(t *testing.T) {
	h := newHarness(t)

	body := fmt.Sprintf(`{"email":"lifter@example.com","password":%q}`, strings.Repeat("a", 72))

	response := h.do(t, http.MethodPost, "/v1/auth/register", "", body)
	if response.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d (%s)", response.Code, response.Body)
	}
}

func TestCredentialEndpointsRejectAnOversizedBody(t *testing.T) {
	h := newHarness(t)

	body := fmt.Sprintf(`{"email":%q,"password":"a-long-enough-password"}`,
		strings.Repeat("x", maxCredentialsBytes))

	for _, path := range []string{"/v1/auth/register", "/v1/auth/login"} {
		t.Run(path, func(t *testing.T) {
			// Unauthenticated, so an unbounded body is buffered before anything is validated.
			if response := h.do(t, http.MethodPost, path, "", body); response.Code == http.StatusCreated {
				t.Fatalf("expected the oversized body to be refused, got %d", response.Code)
			}
		})
	}
}

func TestHealthcheckReportsDegradedRatherThanPanicking(t *testing.T) {
	h := newHarness(t) // no DB handle, exactly as an Application built by hand can be

	response := h.do(t, http.MethodGet, "/v1/healthcheck", "", "")
	if response.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503, got %d (%s)", response.Code, response.Body)
	}
	if !strings.Contains(response.Body.String(), "degraded") {
		t.Fatalf("expected a degraded status, got %s", response.Body)
	}
}

func TestAuthEndpointsAreRateLimitedPerClient(t *testing.T) {
	h := newHarness(t)
	body := `{"email":"nobody@example.com","password":"a-long-enough-password"}`

	for i := range authBurst {
		if response := h.do(t, http.MethodPost, "/v1/auth/login", "", body); response.Code != http.StatusUnauthorized {
			t.Fatalf("attempt %d: expected 401, got %d (%s)", i+1, response.Code, response.Body)
		}
	}

	response := h.do(t, http.MethodPost, "/v1/auth/login", "", body)
	if response.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 past the burst, got %d (%s)", response.Code, response.Body)
	}

	other := httptest.NewRequest(http.MethodPost, "/v1/auth/login", bytes.NewBufferString(body))
	other.RemoteAddr = "198.51.100.7:4000"
	recorder := httptest.NewRecorder()
	h.router.ServeHTTP(recorder, other)
	if recorder.Code != http.StatusUnauthorized {
		t.Fatalf("another client was limited too: got %d", recorder.Code)
	}
}

func TestRateLimiterRefillsOverTime(t *testing.T) {
	now := time.Now()
	limiter := newRateLimiter(1, time.Second)
	limiter.now = func() time.Time { return now }

	if !limiter.allow("a") {
		t.Fatal("first request refused")
	}
	if limiter.allow("a") {
		t.Fatal("second request allowed with an empty bucket")
	}

	now = now.Add(time.Second)
	if !limiter.allow("a") {
		t.Fatal("request refused after a full refill interval")
	}
}

func TestTokenForADeletedAccountIsUnauthorized(t *testing.T) {
	h := newHarness(t)
	token := h.register(t, "lifter@example.com")

	if response := h.do(t, http.MethodDelete, "/v1/me", token, ""); response.Code != http.StatusNoContent {
		t.Fatalf("delete: expected 204, got %d (%s)", response.Code, response.Body)
	}

	if response := h.do(t, http.MethodPut, "/v1/backups/latest", token, validPayload); response.Code != http.StatusUnauthorized {
		t.Fatalf("upload after delete: expected 401, got %d (%s)", response.Code, response.Body)
	}
}

func TestUploadCapsTheDeviceLabel(t *testing.T) {
	h := newHarness(t)
	token := h.register(t, "lifter@example.com")

	request := httptest.NewRequest(http.MethodPut, "/v1/backups/latest", bytes.NewBufferString(validPayload))
	request.Header.Set("Authorization", "Bearer "+token)
	request.Header.Set("X-Device-Label", strings.Repeat("é", 500))
	recorder := httptest.NewRecorder()
	h.router.ServeHTTP(recorder, request)

	if recorder.Code != http.StatusCreated {
		t.Fatalf("upload: expected 201, got %d (%s)", recorder.Code, recorder.Body)
	}
	label := h.backups.backups[0].DeviceLabel
	if label == nil || len([]rune(*label)) != 60 {
		t.Fatalf("expected a 60-rune label, got %v", label)
	}
}
