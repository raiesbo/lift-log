package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"cloud.google.com/go/firestore"

	"github.com/raiesbo/lift-log/config"
	"github.com/raiesbo/lift-log/internal/infrastructure"
	"github.com/raiesbo/lift-log/internal/infrastructure/persistence"
	"github.com/raiesbo/lift-log/internal/usecases"
)

func main() {
	if err := run(); err != nil {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := infrastructure.LoadConfig(os.Args[1:])
	if err != nil {
		return err
	}

	ctx := context.Background()

	projectId := cfg.ProjectId
	if projectId == "" {
		projectId = firestore.DetectProjectID
	}
	// Lazy: no connection is made here, so a container starts in milliseconds and costs nothing
	// until the first request. The client reads FIRESTORE_EMULATOR_HOST itself for local runs.
	store, err := firestore.NewClient(ctx, projectId)
	if err != nil {
		return fmt.Errorf("creating firestore client: %w", err)
	}
	defer func() { _ = store.Close() }()

	verifier, err := infrastructure.NewGoogleTokenVerifier(ctx, cfg.GoogleClientId)
	if err != nil {
		return fmt.Errorf("creating google token verifier: %w", err)
	}

	app := &infrastructure.Application{
		Cfg:    cfg,
		Tokens: config.NewTokenService(cfg.JWTSecret),
		UsersSrv: usecases.NewUsersService(
			verifier,
			persistence.NewAllowlist(store),
			persistence.NewUsersRepo(store),
		),
		SyncSrv: usecases.NewSyncService(persistence.NewEntriesRepo(store)),
	}

	server := &http.Server{
		Addr:              fmt.Sprintf(":%d", cfg.Port),
		Handler:           app.Router(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    16 << 10,
	}

	shutdownErr := make(chan error, 1)
	go func() {
		quit := make(chan os.Signal, 1)
		signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
		<-quit

		// Cloud Run sends SIGTERM and allows 10 seconds before SIGKILL.
		ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
		defer cancel()

		slog.Info("shutting down")
		shutdownErr <- server.Shutdown(ctx)
	}()

	slog.Info("starting server", "addr", server.Addr, "env", cfg.Env)
	if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}

	return <-shutdownErr
}
