# Runbook: API Service

## Purpose
Run and configure the NestJS API.

## Start (dev)
- `pnpm -C pos-api start:dev`

## Required env
- `DATABASE_URL`
- `AUTH_SERVICE_URL`

## Health
- `GET http://localhost:4000/health`
