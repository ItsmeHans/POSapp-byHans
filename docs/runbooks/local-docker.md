# Runbook: Local Docker Stack

## Purpose
Run the full POS stack locally using Docker Compose.

## Steps
1. Start infrastructure:
   - `docker compose up -d postgres redis`
2. Build and run services:
   - `docker compose up --build -d`
3. Check health:
   - API: `http://localhost:4000/health`
   - Auth: `http://localhost:4100/health`
   - Worker: `http://localhost:4200/health`

## Troubleshooting
- If builds fail with lockfile errors, run `pnpm install` at repo root and rebuild.
- If Postgres is empty, run `pnpm -C pos-api db:push` and `pnpm -C pos-api db:seed`.
