package infrastructure

import (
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
			t.Setenv("DATABASE_URL", "")
			t.Setenv("JWT_SECRET", "")
			t.Setenv("CORS_ORIGINS", "")

			if _, err := LoadConfig(nil); err == nil {
				t.Fatal("expected startup to fail rather than fall back to the committed dev secret")
			}
		})
	}
}

func TestLoadConfigRequiresEachSecretIndividually(t *testing.T) {
	for name, present := range map[string]struct{ db, jwt, cors string }{
		"missing DATABASE_URL": {"", "secret", "https://app.example"},
		"missing JWT_SECRET":   {"postgres://x", "", "https://app.example"},
		"missing CORS_ORIGINS": {"postgres://x", "secret", ""},
	} {
		t.Run(name, func(t *testing.T) {
			t.Setenv("ENV", "production")
			t.Setenv("DATABASE_URL", present.db)
			t.Setenv("JWT_SECRET", present.jwt)
			t.Setenv("CORS_ORIGINS", present.cors)

			if _, err := LoadConfig(nil); err == nil {
				t.Fatal("expected startup to fail")
			}
		})
	}
}

func TestLoadConfigFallsBackOnlyInDevelopment(t *testing.T) {
	t.Setenv("ENV", "development")
	t.Setenv("DATABASE_URL", "")
	t.Setenv("JWT_SECRET", "")
	t.Setenv("CORS_ORIGINS", "")

	cfg, err := LoadConfig(nil)
	if err != nil {
		t.Fatalf("development should start with no configuration: %v", err)
	}
	if cfg.JWTSecret == "" || cfg.DatabaseURL == "" || len(cfg.CORSOrigins) == 0 {
		t.Fatal("development fallbacks did not fill in")
	}
}

// The -Environment flag has to be able to reach development too, since that's how the
// Makefile's `run` target and a bare `go run ./cmd/api` are meant to work.
func TestEnvironmentFlagCanSelectDevelopment(t *testing.T) {
	t.Setenv("ENV", "")
	t.Setenv("DATABASE_URL", "")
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
