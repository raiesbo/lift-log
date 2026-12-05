// Command allowlist grants, revokes and lists sync access. It writes the same documents an
// operator can create by hand in the Firestore console (allowedUsers/{email}); it exists so the
// local emulator, which has no console, can be given a user too.
//
//	go run ./cmd/allowlist add you@example.com
//	go run ./cmd/allowlist remove you@example.com
//	go run ./cmd/allowlist list
//
// Against Google Cloud it uses Application Default Credentials and GOOGLE_CLOUD_PROJECT; with
// FIRESTORE_EMULATOR_HOST set it talks to the emulator instead.
package main

import (
	"context"
	"fmt"
	"os"

	"cloud.google.com/go/firestore"

	"github.com/raiesbo/lift-log/internal/infrastructure/persistence"
	"github.com/raiesbo/lift-log/internal/usecases"
)

func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, "allowlist:", err)
		os.Exit(1)
	}
}

func run(args []string) error {
	if len(args) == 0 || (args[0] != "list" && len(args) != 2) {
		return fmt.Errorf("usage: allowlist add|remove <email> | allowlist list")
	}

	projectId := os.Getenv("GOOGLE_CLOUD_PROJECT")
	if projectId == "" {
		if os.Getenv("FIRESTORE_EMULATOR_HOST") == "" {
			return fmt.Errorf("set GOOGLE_CLOUD_PROJECT, or FIRESTORE_EMULATOR_HOST for the emulator")
		}
		projectId = "demo-lift-log"
	}

	ctx := context.Background()
	client, err := firestore.NewClient(ctx, projectId)
	if err != nil {
		return err
	}
	defer func() { _ = client.Close() }()
	allowlist := persistence.NewAllowlist(client)

	switch args[0] {
	case "list":
		emails, err := allowlist.List(ctx)
		if err != nil {
			return err
		}
		for _, email := range emails {
			fmt.Println(email)
		}
		return nil
	case "add":
		email := usecases.NormalizeEmail(args[1])
		if err := allowlist.Grant(ctx, email); err != nil {
			return err
		}
		fmt.Println("granted", email)
		return nil
	case "remove":
		email := usecases.NormalizeEmail(args[1])
		if err := allowlist.Revoke(ctx, email); err != nil {
			return err
		}
		fmt.Println("revoked", email)
		return nil
	default:
		return fmt.Errorf("unknown command %q", args[0])
	}
}
