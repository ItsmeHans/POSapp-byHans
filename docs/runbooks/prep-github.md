# Runbook: Prepare for GitHub Push

## Checklist
- Remove local artifacts: `node_modules`, `dist`, `.env` files.
- Ensure `.env.example` files exist for all services.
- Ensure `.gitignore` is present at repo root.

## Quick command
```bash
rm -rf node_modules pos-api/node_modules pos-auth/node_modules pos-worker/node_modules pos-frontend/node_modules
rm -rf pos-api/dist pos-worker/dist
rm -f pos-api/.env pos-auth/.env pos-worker/.env pos-frontend/.env
rm -f pos-frontend/package-lock.json
```

## Optional
- Run `pnpm install` to regenerate lockfile if needed.
- Run tests if required.
