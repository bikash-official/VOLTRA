# VOLTRA

**Technology. Performance. Possibility.**

VOLTRA is an Australia-first computer hardware, gaming systems, custom PC configurator, and B2B procurement platform built with TypeScript, PostgreSQL, Redis, Next.js 16, Tailwind CSS, and Motion for React.

---

## Core Capabilities

- **Australia-First Storefront & Taxation** — `en-AU` currency formatting (`AUD`), server-calculated 10% GST + GST-exempt categories, Sydney local dispatch & pickup warehouse rules, and Australian postcode/delivery validation.
- **Custom PC Builder & Compatibility Engine** — 8-step interactive hardware configurator (`CPU`, `Motherboard`, `RAM`, `GPU`, `Storage`, `Case`, `Cooler`, `PSU`) with live rule validation for CPU socket, DDR4/DDR5 generation, GPU length, cooler clearance, and 20% PSU wattage headroom, plus one-click bulk add-to-cart.
- **Workshop Assembly & Quality Control (QC)** — Automated work order generation for custom PC orders, serial number tracking, mandatory 6-point QC testing checklist, and role-gated technician workspace at `/admin/assembly`.
- **Enterprise B2B Portal** — Multi-company management, employee roles, monthly spending limits, order approval workflows, quote negotiation with messaging, and bulk checkout.
- **Production-Ready Local Docker Stack** — Multi-stage backend (`@voltra/backend`) and storefront (`@voltra/storefront`) containers wired with PostgreSQL 16 and Redis 7.

---

## Quick Start (Local Docker Compose)

> **Prerequisites:** Node.js `>=22.23.4`, `pnpm@9.15.0`, Docker & Docker Compose.

1. Start PostgreSQL and Redis:

   ```bash
   docker compose up -d postgres redis
   ```

2. Build both application images (`@voltra/backend` and `@voltra/storefront`):

   ```bash
   docker compose build
   ```

3. Run migrations and execute the idempotent Australia-first VOLTRA seed (`VOLTRA_SEED_ADMIN=true`):

   ```bash
   docker compose --profile migrate run --rm backend-migrate
   ```

   Copy the printed `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` (`pk_...`) into `.env`, rebuild `storefront` if the key changed, and start the stack:

   ```bash
   docker compose build storefront
   docker compose up -d
   ```

4. Open the local services:
   - **Customer & B2B Storefront:** `http://localhost:8000/au`
   - **Custom PC Builder:** `http://localhost:8000/au/pc-builder`
   - **VOLTRA Operations Admin:** `http://localhost:9000/app`
   - **Workshop Assembly & QC Dashboard:** `http://localhost:8000/admin/assembly`

---

## Default Local Credentials

For the non-technical owner architecture guide, daily workflow, and unified login cheat sheet, see [docs/HOW_IT_WORKS.md](./docs/HOW_IT_WORKS.md). For full role matrices and operational routes, see [docs/ADMIN.md](./docs/ADMIN.md).

| Portal | URL | Email | Password |
| --- | --- | --- | --- |
| Operations Admin Console | `http://localhost:9000/app` | `admin@voltra.com.au` | `VoltraAdmin123!` |
| Workshop Assembly & QC | `http://localhost:8000/admin/assembly` | `admin@voltra.com.au` | `VoltraAdmin123!` |
| B2B Buyer Storefront (`VOLTRA Partner IT Pty Ltd`) | `http://localhost:8000/au/account` | `buyer@voltra.com.au` | `VoltraBuyer123!` |

---

## Project Structure

```text
voltra-commerce/
├── apps/
│   ├── backend/        # @voltra/backend — Commerce API, workflows, modules (company, quote, approval, assembly), Admin UI extensions
│   └── storefront/     # @voltra/storefront — Next.js 16 App Router storefront, PC Builder, Workshop QC UI
├── docs/
│   ├── ADMIN.md        # Operations admin modules, roles, routes & credentials
│   └── HOW_IT_WORKS.md # Non-technical owner guide, daily workflow & unified URLs
├── infrastructure/     # Modular AWS Terraform (ap-southeast-2)
├── docker-compose.yml
├── DEPLOYMENT_RUNBOOK.md
└── AGENTS.md
```

---

## Common Workspace Commands

```bash
pnpm install
pnpm --filter @voltra/backend exec tsc --noEmit
pnpm --filter @voltra/storefront exec tsc --noEmit
pnpm --filter @voltra/backend lint
pnpm --filter @voltra/storefront lint
pnpm --filter @voltra/backend build
pnpm --filter @voltra/storefront build
```

---

## Configuration Reference

### Backend (`apps/backend/.env` / Docker `backend`)

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (`ssl_mode=disable` supported locally) |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` / `COOKIE_SECRET` | Session and token signing secrets |
| `STORE_CORS` / `ADMIN_CORS` / `AUTH_CORS` | Allowed browser and container origins |
| `VOLTRA_PICKUP_POSTCODES` | Sydney metro Click & Collect eligible postcodes |

### Storefront (`apps/storefront/.env.local` / Docker `storefront`)

| Variable | Description |
| --- | --- |
| `MEDUSA_BACKEND_URL` | Internal SSR/Server Action backend URL (`http://backend:9000` in Docker) |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | Browser-accessible backend URL (`http://localhost:9000` locally) |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | Storefront publishable API key (`pk_...`) |
| `NEXT_PUBLIC_BASE_URL` | Storefront origin (`http://localhost:8000` locally) |
| `NEXT_PUBLIC_DEFAULT_REGION` | Default ISO storefront country (`au`) |
| `REVALIDATE_SECRET` | On-demand cache revalidation secret |

---

## License

Licensed under the [MIT License](./LICENSE).
