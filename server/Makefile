create_migration:
	migrate create -seq -ext=.sql -dir=./migrations create_movies_table
migrate:
	migrate -path=./migrations -database "postgres://postgres:postgres@localhost/postgres?sslmode=disable" up
migrate-drop:
	migrate -path=./migrations -database "postgres://postgres:postgres@localhost/postgres?sslmode=disable" down
