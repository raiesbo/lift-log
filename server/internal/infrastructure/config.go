package infrastructure

import (
	"errors"
	"flag"
	"fmt"
	"os"
	"strconv"
	"strings"
)

const envDevelopment = "development"

type Config struct {
	Port        int
	Env         string
	DatabaseURL string
	JWTSecret   string
	CORSOrigins []string
}

// LoadConfig reads the environment first, then lets flags override it, so a container is
// configured by env and a local run stays a one-liner.
//
// Env defaults to production, not development. The development fallbacks below include a
// signing secret that is committed to this repository — so the permissive mode has to be
// asked for explicitly, or a deployment that merely forgets to set ENV gets it by accident.
func LoadConfig(args []string) (Config, error) {
	port, err := envInt("PORT", 4001)
	if err != nil {
		return Config{}, err
	}

	cfg := Config{
		Port:        port,
		Env:         envString("ENV", "production"),
		DatabaseURL: envString("DATABASE_URL", ""),
		JWTSecret:   envString("JWT_SECRET", ""),
		CORSOrigins: splitOrigins(envString("CORS_ORIGINS", "")),
	}

	fs := flag.NewFlagSet("api", flag.ContinueOnError)
	fs.IntVar(&cfg.Port, "Port", cfg.Port, "HTTP port")
	fs.StringVar(&cfg.Env, "Environment", cfg.Env, "Application environment (development|staging|production)")
	if err := fs.Parse(args); err != nil {
		return cfg, err
	}

	development := cfg.Env == envDevelopment

	if cfg.DatabaseURL == "" {
		if !development {
			return cfg, errors.New("DATABASE_URL is required")
		}
		cfg.DatabaseURL = "postgres://postgres:postgres@localhost/postgres?sslmode=disable"
	}

	if cfg.JWTSecret == "" {
		if !development {
			return cfg, errors.New("JWT_SECRET is required")
		}
		cfg.JWTSecret = "development-only-insecure-secret"
	}

	// Missing CORS origins would otherwise start a server that passes its health probe and
	// then refuses every real browser request — a failure only visible from a browser.
	if len(cfg.CORSOrigins) == 0 {
		if !development {
			return cfg, errors.New("CORS_ORIGINS is required")
		}
		cfg.CORSOrigins = []string{"http://localhost:5173", "http://localhost:8080"}
	}

	return cfg, nil
}

func envString(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok && value != "" {
		return value
	}
	return fallback
}

// envInt separates "unset" from "set but unreadable"; treating the second as the first binds
// a different port than the operator asked for and says nothing about it.
func envInt(key string, fallback int) (int, error) {
	raw, ok := os.LookupEnv(key)
	if !ok || raw == "" {
		return fallback, nil
	}

	value, err := strconv.Atoi(strings.TrimSpace(raw))
	if err != nil {
		return 0, fmt.Errorf("%s must be a number, got %q", key, raw)
	}

	return value, nil
}

func splitOrigins(raw string) []string {
	origins := []string{}
	for _, origin := range strings.Split(raw, ",") {
		if trimmed := strings.TrimSpace(origin); trimmed != "" {
			origins = append(origins, trimmed)
		}
	}
	return origins
}
