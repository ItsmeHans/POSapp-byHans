# ADR 0001: Monorepo Services Layout

Date: 2026-01-19

## Status
Accepted

## Context
The POS system includes multiple runtime services: API, auth, worker, and frontend. We need a layout that keeps shared tooling (pnpm workspaces, Docker builds) consistent while allowing independent deploys.

## Decision
Adopt a monorepo structure with root-level services:
- `pos-frontend` for the POS UI (Vite + React)
- `pos-api` for core API (NestJS + Drizzle)
- `pos-auth` for authentication (Better Auth)
- `pos-worker` for background jobs (BullMQ + cron)

Use a root `pnpm-workspace.yaml` and root `pnpm-lock.yaml`. Dockerfiles build services from the workspace to keep dependency versions aligned.

## Consequences
- Single lockfile and shared tooling across services.
- Docker builds must use the workspace root as build context.
- Each service can still be deployed independently with its own Dockerfile.
