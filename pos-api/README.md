# pos-api

NestJS API service for POS domain modules. Auth is delegated to the `pos-auth` service (Better Auth).

## Scripts
- `pnpm start:dev` - run API in dev mode
- `pnpm build` - compile API
- `pnpm db:generate` - generate migrations
- `pnpm db:migrate` - apply migrations
- `pnpm db:push` - push schema to database
- `pnpm db:studio` - launch Drizzle Studio
- `pnpm db:seed` - seed starter data

## Environment
See `.env.example` for required variables.
