# Runbook: Drizzle Studio

## Purpose
Access Drizzle Studio for SQL schema inspection.

## API Database
1. Ensure `DATABASE_URL` is set in `pos-api/.env`.
2. Run `pnpm -C pos-api db:studio`.
3. Open `https://local.drizzle.studio`.

## Auth Database
1. Ensure `DATABASE_URL` is set in `pos-auth/.env`.
2. Run `pnpm -C pos-auth db:studio`.
3. Open `https://local.drizzle.studio`.

## Port Forwarding (Termius)
Forward `127.0.0.1:4983` (Studio agent) from the server and open `https://local.drizzle.studio` on your phone.
