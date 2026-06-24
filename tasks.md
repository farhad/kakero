# Task Ledger

## 2026-06-23

- Started the project from an empty repository.
- Created Invoice Sprint, a small full-stack web app for generating overdue-invoice follow-up sequences and a $1000-in-30-days revenue plan under a $50 budget.
- Added Express API endpoints for health checks and sprint plan generation.
- Added React UI for invoice inputs, generated reminders, copy actions, and revenue plan display.
- Added backend, domain, and frontend tests using Vitest, Supertest, and Testing Library.
- Added lint, build, Dockerfile, Docker Compose, and test documentation files.
- Added pnpm build-script approval and Docker ignore rules for reproducible container builds.
- Fixed the production start command to use the emitted server entrypoint.
- Started the app with Docker Compose and verified the health and sprint-plan API endpoints on port 4174.

## 2026-06-24

- Fixed the production browser route that returned Express `Not Found` instead of the frontend app.
- Added backend coverage for serving the frontend shell.
- Expanded the product from a simple invoice tool into a launch workspace with offer positioning, guarantee, checkout call to action, outreach copy, and 30-day monetization targets.
- Added backend and frontend coverage for launch assets and monetization targets.
- Replaced the prototype app with Kakero Penalty Clash, a mobile-first online penalty game.
- Added a Vert.x Kotlin backend, Postgres persistence, Redis-backed matchmaking/live match state, WebSocket gameplay, and plain HTML/CSS/JavaScript frontend.
- Added Docker Compose services for the app, PostgreSQL, and Redis.
- Updated backend and frontend test ledgers for the penalty game.
- Switched startup schema creation to deterministic statement-by-statement migration and quieted runtime logging.
- Added automated frontend asset tests for mobile viewport, nine-zone goal UI, mobile CSS constraints, WebSocket connection, and quota prompt handling.
- Verified live Docker WebSocket gameplay through CPU fallback and round resolution.
