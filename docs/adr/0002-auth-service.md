# ADR 0002: Separate Auth Service

Date: 2026-01-19

## Status
Accepted

## Context
Authentication needs to be shared across the POS UI and API while keeping auth logic isolated for security and future growth.

## Decision
Create a dedicated `pos-auth` service using Better Auth and Drizzle ORM. The API validates sessions by calling the auth service at `/api/auth/session`.

## Consequences
- Auth and API scale independently.
- API must be configured with `AUTH_SERVICE_URL`.
- Shared database must include Better Auth tables in its schema.
