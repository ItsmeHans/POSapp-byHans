# Developer Onboarding

## Prerequisites
- Node.js 20+
- pnpm 10+
- Docker (optional but recommended)

## Install
- `pnpm install`

## Services
- `pos-frontend` (Vite)
- `pos-api` (NestJS + Drizzle)
- `pos-auth` (Better Auth)
- `pos-worker` (BullMQ + cron)

## Local run (no Docker)
- `pnpm -C pos-auth dev`
- `pnpm -C pos-api start:dev`
- `pnpm -C pos-worker start:dev`
- `pnpm -C pos-frontend dev --host 0.0.0.0 --port 5173`

## Database
- `pnpm -C pos-api db:push`
- `pnpm -C pos-api db:seed`
- `pnpm -C pos-api db:studio`
