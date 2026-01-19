# Runbook: Worker Service

## Purpose
Run background jobs with BullMQ and cron.

## Start (dev)
- `pnpm -C pos-worker start:dev`

## Required env
- `REDIS_HOST`
- `REDIS_PORT`

## Health
- `GET http://localhost:4200/health`
