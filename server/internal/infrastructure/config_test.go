package infrastructure

import (
	"os"
	"slices"
	"testing"
)

// The development fallbacks include a signing secret committed to this repository, so the
// question these tests protect is not "does development work" but "can it be reached by
// accident".
func TestLoadConfigRefusesDevelopmentFallbacksUnlessAsked(t *testing.T) {
	for name, env := range map[string]string{
		"unset ENV":  "",
		"production": "production",
		"staging":    "staging",
	} {
		t.Run(name, func(t *testing.T) {
			t.Setenv("ENV", env)
			t.Setenv("GOOGLE_CLIENT_ID", "client.apps.googleusercontent.com")
			t.Setenv("JWT_SECRET", "")
			t.Setenv("CORS_ORIGINS", "")

			if _, err := LoadConfig(nil); err == nil {
				t.Fatal("expected startup to fail rather than fall back to the committed dev secret")
			}
		})
	}
}

const strongSecret = "0123456789abcdef0123456789abcdef"

func TestLoadConfigRequiresEachSettingIndividually(t *testing.T) {
	for name, present := range map[string]struct{ client, jwt, cors string }{
		"missing GOOGLE_CLIENT_ID": {"", strongSecret, "https://app.example"},
		"missing JWT_SECRET":       {"client.apps.googleusercontent.com", "", "https://app.example"},
		"missing CORS_ORIGINS":     {"client.apps.googleusercontent.com", strongSecret, ""},
	} {
		t.Run(name, func(t *testing.T) {
			t.Setenv("ENV", "production")
			t.Setenv("GOOGLE_CLIENT_ID", present.client)
			t.Setenv("JWT_SECRET", present.jwt)
			t.Setenv("CORS_ORIGINS", present.cors)

			if _, err := LoadConfig(nil); err == nil {
				t.Fatal("expected startup to fail")
			}
		})
	}
}

// A short HS256 secret can be brute-forced offline from any one token, and every token names a user.
func TestLoadConfigRefusesAWeakSecretOutsideDevelopment(t *testing.T) {
	t.Setenv("ENV", "production")
	t.Setenv("GOOGLE_CLIENT_ID", "client.apps.googleusercontent.com")
	t.Setenv("JWT_SECRET", "hunter2")
	t.Setenv("CORS_ORIGINS", "https://app.example")

	if _, err := LoadConfig(nil); err == nil {
		t.Fatal("expected a short JWT_SECRET to be refused")
	}

	t.Setenv("JWT_SECRET", strongSecret)
	if _, err := LoadConfig(nil); err != nil {
		t.Fatalf("expected a 32-byte secret to be accepted: %v", err)
	}
}

// There is no fallback for the client id: without it no sign-in could ever verify.
func TestLoadConfigRequiresGoogleClientIdEvenInDevelopment(t *testing.T) {
	t.Setenv("ENV", "development")
	t.Setenv("GOOGLE_CLIENT_ID", "")

	if _, err := LoadConfig(nil); err == nil {
		t.Fatal("expected a missing GOOGLE_CLIENT_ID to fail in development too")
	}
}

func TestLoadConfigFallsBackOnlyInDevelopment(t *testing.T) {
	t.Setenv("ENV", "development")
	t.Setenv("GOOGLE_CLIENT_ID", "client.apps.googleusercontent.com")
	t.Setenv("JWT_SECRET", "")
	t.Setenv("CORS_ORIGINS", "")
	t.Setenv("GOOGLE_CLOUD_PROJECT", "")

	cfg, err := LoadConfig(nil)
	if err != nil {
		t.Fatalf("development should start with only a client id: %v", err)
	}
	if cfg.JWTSecret == "" || len(cfg.CORSOrigins) == 0 || cfg.ProjectId != developmentProjectId {
		t.Fatal("development fallbacks did not fill in")
	}
}

// The -Environment flag has to be able to reach development too, since that's how the
// Makefile's `run` target and a bare `go run ./cmd/api` are meant to work.
func TestEnvironmentFlagCanSelectDevelopment(t *testing.T) {
	t.Setenv("ENV", "")
	t.Setenv("GOOGLE_CLIENT_ID", "client.apps.googleusercontent.com")
	t.Setenv("JWT_SECRET", "")
	t.Setenv("CORS_ORIGINS", "")

	if _, err := LoadConfig([]string{"-Environment=development"}); err != nil {
		t.Fatalf("expected the flag to select development: %v", err)
	}
}

func TestLoadConfigRejectsAnUnreadablePort(t *testing.T) {
	t.Setenv("ENV", "development")
	t.Setenv("PORT", "80O") // letter O

	if _, err := LoadConfig(nil); err == nil {
		t.Fatal("expected a malformed PORT to fail rather than silently bind the default")
	}
}

func TestLoadConfigReadsPortFromEnvironment(t *testing.T) {
	t.Setenv("ENV", "development")
	t.Setenv("GOOGLE_CLIENT_ID", "client.apps.googleusercontent.com")
	t.Setenv("PORT", " 4002 ")

	cfg, err := LoadConfig(nil)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if cfg.Port != 4002 {
		t.Fatalf("expected port 4002, got %d", cfg.Port)
	}
}

func TestSplitOriginsIgnoresBlanks(t *testing.T) {
	got := splitOrigins("http://a.test, ,http://b.test ,")
	want := []string{"http://a.test", "http://b.test"}

	if !slices.Equal(got, want) {
		t.Fatalf("expected %v, got %v", want, got)
	}
}

func TestProxyHopsDefaultsToTrustingCloudRunsFrontEnd(t *testing.T) {
	t.Setenv("ENV", "development")
	t.Setenv("GOOGLE_CLIENT_ID", "client.apps.googleusercontent.com")
	t.Setenv("PROXY_HOPS", "")

	t.Setenv("K_SERVICE", "lift-log-api")
	if cfg, err := LoadConfig(nil); err != nil || cfg.ProxyHops != 1 {
		t.Fatalf("on Cloud Run: got %d, %v; want 1", cfg.ProxyHops, err)
	}

	t.Setenv("PROXY_HOPS", "2")
	if cfg, err := LoadConfig(nil); err != nil || cfg.ProxyHops != 2 {
		t.Fatalf("PROXY_HOPS must override the default: got %d, %v", cfg.ProxyHops, err)
	}

	t.Setenv("PROXY_HOPS", "-1")
	if _, err := LoadConfig(nil); err == nil {
		t.Fatal("expected a negative PROXY_HOPS to be refused")
	}
}

func TestProxyHopsIsZeroOffCloudRun(t *testing.T) {
	t.Setenv("ENV", "development")
	t.Setenv("GOOGLE_CLIENT_ID", "client.apps.googleusercontent.com")
	t.Setenv("PROXY_HOPS", "")
	unsetEnv(t, "K_SERVICE")

	if cfg, err := LoadConfig(nil); err != nil || cfg.ProxyHops != 0 {
		t.Fatalf("got %d, %v; want 0 — off Cloud Run a forwarded header is the caller's own", cfg.ProxyHops, err)
	}
}

func unsetEnv(t *testing.T, key string) {
	t.Helper()
	t.Setenv(key, "")
	if err := os.Unsetenv(key); err != nil {
		t.Fatal(err)
	}
}
