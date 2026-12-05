# The emulator is part of the Google Cloud CLI: `gcloud components install cloud-firestore-emulator`.
EMULATOR_HOST ?= localhost:8085

.PHONY: build vet test test-emulator run emulator allow revoke allowed

build:
	go build ./...

vet:
	go vet ./...

test:
	go test ./...

# The Firestore tests skip without an emulator; this runs them against one started by `make emulator`.
test-emulator:
	FIRESTORE_EMULATOR_HOST=$(EMULATOR_HOST) go test -race ./...

emulator:
	gcloud emulators firestore start --host-port=$(EMULATOR_HOST)

# ENV defaults to production so a deployment can't reach the development fallbacks by
# forgetting a variable; a local run therefore has to ask for them. GOOGLE_CLIENT_ID has no
# fallback anywhere: export it, or prefix the command.
run:
	ENV=development FIRESTORE_EMULATOR_HOST=$(EMULATOR_HOST) go run ./cmd/api

# make allow email=you@example.com — against the emulator; set GOOGLE_CLOUD_PROJECT and unset
# FIRESTORE_EMULATOR_HOST to manage the real allowlist with your gcloud credentials.
allow:
	FIRESTORE_EMULATOR_HOST=$(EMULATOR_HOST) go run ./cmd/allowlist add $(email)

revoke:
	FIRESTORE_EMULATOR_HOST=$(EMULATOR_HOST) go run ./cmd/allowlist remove $(email)

allowed:
	FIRESTORE_EMULATOR_HOST=$(EMULATOR_HOST) go run ./cmd/allowlist list
