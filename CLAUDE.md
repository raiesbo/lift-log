# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Lift Log is pivoting to a **client-first, offline-first Progressive Web App**. Active work is in `client/`: a
mobile-first, installable PWA where all data is stored locally on-device (no server dependency to function). The
`server/` Go/Postgres backend is paused — its code remains for reference, but nothing currently integrates with it.

This is a personal, intentionally-overengineered learning project (see README.md). No AI is used in the app itself.

## Working in this repo

- Client work → see `client/CLAUDE.md`
- Server work → see `server/CLAUDE.md`

`client/` and `server/` are independent projects with their own toolchains — day-to-day development commands live
in each directory's CLAUDE.md. The root `docker-compose.yml` builds/runs the client's `Dockerfile`
(`docker compose up --build client`); the server isn't wired into it yet since it's paused.
