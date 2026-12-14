# VOLTRA — Local Database Setup, Backup & Migration Safety Guide

## Principles
1. **Never edit or delete already-applied migrations** under `apps/backend/src/modules/*/migrations/`.
2. **Track seed execution safely**: Medusa records executed `src/migration-scripts/*.ts` files by filename in the `script_migrations` table (`finished_at` timestamp).
3. **Add new features additively**: When adding or altering custom module models, generate a new migration with:
   ```bash
   cd apps/backend
   pnpm medusa db:generate <module>
   ```
   and apply it with `pnpm medusa db:migrate`.

---

## 1. Clean Local Database Setup Sequence (PostgreSQL on `localhost:5432`)

1. Ensure PostgreSQL 15+ is running on `localhost:5432` and `apps/backend/.env` has `DATABASE_URL` pointing to a dedicated database (e.g. `voltra_dev`).
2. Create the empty database (using Docker Postgres or local `psql`):
   ```powershell
   docker exec voltra-db psql -U voltra -d postgres -c "CREATE DATABASE voltra_dev;"
   ```
3. Run schema migrations and the idempotent Australia-first seed (`initial-data-seed.ts` + `region-store-policies.ts`):
   ```powershell
   cd apps/backend
   pnpm medusa db:migrate
   ```
4. Create a local Medusa Admin user:
   ```powershell
   cd apps/backend
   pnpm medusa user -e admin@voltra.local -p <your-local-password>
   ```
5. Retrieve the seeded Publishable API Key token (`pk_...`) from `api_key` or Medusa Admin (`http://localhost:9000/app` → Settings → Publishable API Keys) and set `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` in `apps/storefront/.env.local`.

---

## 2. Backing Up Before Structural Changes

Always take a timestamped logical backup before generating/running new migrations:

```powershell
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
docker exec voltra-db pg_dump -U voltra -Fc voltra_dev > "voltra_dev_$timestamp.dump"
```

To restore from backup:

```powershell
docker exec -i voltra-db pg_restore -U voltra -d voltra_dev --clean --if-exists < "voltra_dev_<timestamp>.dump"
```

---

## 3. Recovering / Recreating the Development Database if Initial Migration Fails

If `pnpm medusa db:migrate` fails on a fresh local environment (e.g., interrupted seed or connection error):

1. Drop and recreate the local development database (**never** run against production):
   ```powershell
   docker exec voltra-db psql -U voltra -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'voltra_dev' AND pid <> pg_backend_pid();"
   docker exec voltra-db psql -U voltra -d postgres -c "DROP DATABASE IF EXISTS voltra_dev;"
   docker exec voltra-db psql -U voltra -d postgres -c "CREATE DATABASE voltra_dev;"
   ```
2. Re-run migrations cleanly:
   ```powershell
   cd apps/backend
   pnpm medusa db:migrate
   ```
3. If only `initial-data-seed.ts` failed before setting `finished_at` in `script_migrations`, Medusa automatically retries it on the next `pnpm medusa db:migrate`. Because `initial-data-seed.ts` checks existing records before inserting, partial re-runs remain safe.
