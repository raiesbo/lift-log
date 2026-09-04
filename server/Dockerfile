FROM golang:1.25-alpine AS build

WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /bin/api ./cmd/api

FROM alpine:3.22 AS runtime

RUN apk add --no-cache ca-certificates wget && adduser -D -u 10001 api

COPY --from=build /bin/api /usr/local/bin/api

USER api
EXPOSE 4001

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --spider -q http://localhost:4001/v1/healthcheck || exit 1

ENTRYPOINT ["/usr/local/bin/api"]
