# POS Monorepo

Full-stack POS system with separate frontend, API, auth, and worker services.

## Services
- `pos-frontend`: Vite + React POS UI
- `pos-api`: NestJS API with Drizzle ORM
- `pos-auth`: Better Auth service with Drizzle ORM
- `pos-worker`: BullMQ + cron worker

## Quick start
```bash
pnpm install
cp pos-api/.env.example pos-api/.env
cp pos-auth/.env.example pos-auth/.env
cp pos-worker/.env.example pos-worker/.env
cp pos-frontend/.env.example pos-frontend/.env

docker compose up -d postgres redis
pnpm -C pos-api db:push
pnpm -C pos-api db:seed

docker compose up --build -d
```

## Ports
- Frontend: 5173
- API: 4000
- Auth: 4100
- Worker: 4200
- Postgres: 5432
- Redis: 6379

## Docs
See `docs/` for ADRs, runbooks, API notes, and onboarding.
# POSapp-byHans
