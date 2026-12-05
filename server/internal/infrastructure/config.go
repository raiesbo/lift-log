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

// A signing secret shorter than this can be brute-forced offline from any one token it signed.
const minJWTSecretBytes = 32

// The emulator accepts any project id; "demo-" ids are the ones it guarantees never reach a real project.
const developmentProjectId = "demo-lift-log"

type Config struct {
	Port           int
	Env            string
	JWTSecret      string
	CORSOrigins    []string
	GoogleClientId string
	// Empty means detect it, which is what Cloud Run provides.
	ProjectId string
	// How many proxies in front of the server append to X-Forwarded-For. Cloud Run's front end is one.
	ProxyHops int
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

	proxyHops, err := envInt("PROXY_HOPS", defaultProxyHops())
	if err != nil {
		return Config{}, err
	}
	if proxyHops < 0 {
		return Config{}, fmt.Errorf("PROXY_HOPS must not be negative, got %d", proxyHops)
	}

	cfg := Config{
		Port:           port,
		Env:            envString("ENV", "production"),
		JWTSecret:      envString("JWT_SECRET", ""),
		CORSOrigins:    splitOrigins(envString("CORS_ORIGINS", "")),
		GoogleClientId: envString("GOOGLE_CLIENT_ID", ""),
		ProjectId:      envString("GOOGLE_CLOUD_PROJECT", ""),
		ProxyHops:      proxyHops,
	}

	fs := flag.NewFlagSet("api", flag.ContinueOnError)
	fs.IntVar(&cfg.Port, "Port", cfg.Port, "HTTP port")
	fs.StringVar(&cfg.Env, "Environment", cfg.Env, "Application environment (development|staging|production)")
	if err := fs.Parse(args); err != nil {
		return cfg, err
	}

	development := cfg.Env == envDevelopment

	// No fallback in any environment: without it no sign-in can ever verify, and a server that
	// starts anyway refuses every user while passing its health check.
	if cfg.GoogleClientId == "" {
		return cfg, errors.New("GOOGLE_CLIENT_ID is required")
	}

	if cfg.JWTSecret == "" {
		if !development {
			return cfg, errors.New("JWT_SECRET is required")
		}
		cfg.JWTSecret = "development-only-insecure-secret-do-not-deploy"
	}
	if !development && len(cfg.JWTSecret) < minJWTSecretBytes {
		return cfg, fmt.Errorf("JWT_SECRET must be at least %d bytes", minJWTSecretBytes)
	}

	// Missing CORS origins would otherwise start a server that passes its health probe and
	// then refuses every real browser request — a failure only visible from a browser.
	if len(cfg.CORSOrigins) == 0 {
		if !development {
			return cfg, errors.New("CORS_ORIGINS is required")
		}
		cfg.CORSOrigins = []string{"http://localhost:5173", "http://localhost:8080"}
	}

	if cfg.ProjectId == "" && development {
		cfg.ProjectId = developmentProjectId
	}

	return cfg, nil
}

// defaultProxyHops trusts Cloud Run's front end whenever the server is running on Cloud Run, which
// always sets K_SERVICE. Leaving it to a deploy flag would make forgetting it silently restore one
// rate-limit bucket shared by every caller.
func defaultProxyHops() int {
	if _, onCloudRun := os.LookupEnv("K_SERVICE"); onCloudRun {
		return 1
	}
	return 0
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
