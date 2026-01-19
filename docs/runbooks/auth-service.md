# Runbook: Auth Service

## Purpose
Run and configure Better Auth service.

## Start (dev)
- `pnpm -C pos-auth dev`

## Required env
- `DATABASE_URL`
- `BETTER_AUTH_URL`
- `BETTER_AUTH_SECRET`

## Health
- `GET http://localhost:4100/health`
