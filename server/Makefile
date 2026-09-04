DATABASE_URL ?= postgres://postgres:postgres@localhost/postgres?sslmode=disable
name ?= change_me

.PHONY: build vet test run migrate migrate-drop create_migration

build:
	go build ./...

vet:
	go vet ./...

test:
	go test ./...

# ENV defaults to production so a deployment can't reach the development fallbacks by
# forgetting a variable; a local run therefore has to ask for them.
run:
	ENV=development go run ./cmd/api

# make create_migration name=add_something
create_migration:
	migrate create -seq -ext=.sql -dir=./migrations $(name)

migrate:
	migrate -path=./migrations -database "$(DATABASE_URL)" up

migrate-drop:
	migrate -path=./migrations -database "$(DATABASE_URL)" down
