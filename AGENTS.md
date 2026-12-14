# AGENTS.md

**CoreWave Commerce** (`corewave-commerce`): a pnpm + Turborepo monorepo combining the `@corewave/backend` commerce API/operations server (`apps/backend`) and the `@corewave/storefront` Next.js 16 App Router retail, Custom PC Builder, B2B portal, and Workshop QC application (`apps/storefront`).

## Before You Start

1. **Package manager**: `pnpm@9.15.0` (pinned in root `package.json` `packageManager` and `pnpm-lock.yaml`). Never use `npm` or `yarn`, and never hand-edit `pnpm-lock.yaml`.
2. **Workspace packages**:
   - Backend: `@corewave/backend` (`apps/backend`)
   - Storefront: `@corewave/storefront` (`apps/storefront`)
3. **Node engine**: Node `>=22.23.4` (`engine-strict=true` in `.npmrc`).
4. **Local Docker split**: inside Docker Compose, server-side storefront fetches and Server Actions reach the backend via `MEDUSA_BACKEND_URL=http://backend:9000`, while browser requests use `NEXT_PUBLIC_MEDUSA_BACKEND_URL=http://localhost:9000`. Never hardcode `NEXT_PUBLIC_MEDUSA_BACKEND_URL` inside `"use server"` actions or SSR helpers.

## Commands

Run from repo root unless noted:

| Task | Command |
| --- | --- |
| Install & update lockfile | `pnpm install` |
| Typecheck backend & storefront | `pnpm --filter @corewave/backend exec tsc --noEmit` / `pnpm --filter @corewave/storefront exec tsc --noEmit` |
| Lint apps | `pnpm --filter @corewave/backend lint` / `pnpm --filter @corewave/storefront lint` |
| Build both apps | `pnpm --filter @corewave/backend build` / `pnpm --filter @corewave/storefront build` |
| Storefront unit tests (`jiti`) | `pnpm exec jiti apps/storefront/src/lib/__tests__/<suite>.test.ts` |
| Backend HTTP integration tests | `pnpm test:integration:http` (requires reachable PostgreSQL) |
| Run DB migrations & seed | `cd apps/backend && pnpm medusa db:migrate` |
| Generate additive module migration | `cd apps/backend && pnpm medusa db:generate <module>` (`company`, `quote`, `approval`, `assembly`, `review`, `wishlist`, `merchandising`, `corewave_audit`, `supplier`, `procurement`, `inventory_ops`, `rma`, `support`, `finance_ops`, `cms`, `marketing`, `brand`, `prebuilt`, `comparison`) |
| Docker clean migration & seed | `docker compose --profile migrate run --rm backend-migrate` |

> Do not rely on `pnpm test` or `pnpm test:unit`: root `test` currently runs empty unless paired with the `jiti` storefront suites under `apps/storefront/src/lib/__tests__/`.

## Directory Structure

```text
.
├── apps/
│   ├── backend/                         # @corewave/backend
│   │   ├── medusa-config.ts             # Registers company, quote, approval, assembly, review, wishlist, merchandising, corewave_audit, supplier, procurement, inventory_ops, rma, support, finance_ops, cms, marketing, brand, prebuilt, comparison modules + cookie/SSL flags
│   │   ├── integration-tests/           # HTTP specs + integration seeders/auth helpers
│   │   └── src/
│   │       ├── admin/                   # Operations Admin UI routes (approvals, assembly, audit, brands, companies, comparison, content, coupons, dispatch-rules, finance, finance/tax-report, inventory-ops, invoices, merchandising, newsletter, prebuilts, purchase-orders, quotes, refunds, reports, reviews, rmas, roles, suppliers, support, warehouses), styles & widgets
│   │       ├── api/                     # admin/, store/, and webhooks/stripe endpoints, middlewares.ts, RBAC authorizeRoles(), BOLA ensureCompanyAccess(), & adminAuditMiddleware guards
│   │       ├── lib/                     # rbac.ts (12-role single source of truth), stripe-config.ts (Stripe key validation + HMAC webhook verification), audit-context.ts, audit-snapshots.ts, inventory-availability.ts, bi-reports.ts, marketing-coupons.ts
│   │       ├── links/                   # Cross-module links (brand-product, cms-content-block-section, company, employee, cart, order, quote, approval, assembly, product-review, customer-wishlist, merchandising-*, prebuilt-product, supplier-*, variant-inventory-profile-*)
│   │       ├── migration-scripts/       # initial-data-seed.ts (Australia region, 10% GST, Sydney & Melbourne hubs, catalogue, merchandising, suppliers, staff roles, B2B buyer)
│   │       ├── modules/                 # Custom domain modules: approval/, assembly/, audit/, brand/, cms/, company/, comparison/, finance-ops/, inventory-ops/, marketing/, merchandising/, prebuilt/, procurement/, quote/, review/, rma/, supplier/, support/, wishlist/
│   │       ├── subscribers/             # order.placed assembly, invoice, coupon usage, inventory commit/release, transactional React Email dispatcher (corewave-email-dispatcher.ts), variant-inventory-profile sync & audit-domain-events immutable ledger subscriber
│   │       └── workflows/               # approval/, assembly/, brand/, cms/, company/, comparison/, employee/, finance-ops/, inventory-ops/, marketing/, merchandising/, order/, prebuilt/, procurement/, quote/, review/, rma/, supplier/, support/, wishlist/, hooks/
│   └── storefront/                      # @corewave/storefront (Next.js 16 App Router)
│       └── src/
│           ├── app/                     # Root layout, error/not-found, [countryCode] retail routes, /admin/assembly
│           ├── lib/                     # config.ts (sdk), context/ (cart, session), data/, motion/, pc-builder/, util/
│           └── modules/                 # account, assembly, cart, categories, checkout, common, home, layout, pc-builder, products, quotes, search
├── docs/
│   └── ADMIN.md                         # Operations Admin modules, roles, routes & seeded credentials
├── infrastructure/                      # Hybrid AWS ECS Fargate + ALB + WAFv2 + CloudFront + S3 fallback + Dual-ACM + Secrets Manager Terraform (ap-southeast-2 + us-east-1; RDS/ElastiCache replaced by Supabase Postgres/Storage + Upstash Redis)
├── docker-compose.yml
└── docker-compose.override.yml
```

## Deterministic Seeding & Local Credentials

`apps/backend/src/migration-scripts/initial-data-seed.ts` runs idempotently during `db:migrate` (and `docker compose --profile migrate run --rm backend-migrate` with `COREWAVE_SEED_ADMIN=true`):

- **Region & Tax**: Australia (`au`), currency `AUD`, 10% GST default tax rate + GST-Exempt tax category, Sydney development warehouse (`CoreWave Sydney Hub`), and AU shipping options (Standard Metro, Regional, Express, Click & Collect).
- **Staff Accounts (`metadata.role`)**: All 12 canonical staff roles are seeded deterministically (`admin@`, `merch@`, `tech@`, `support@`, `finance@`, `marketing@`, `supplier@`, `purchasing@`, `inventory@`, `qc@`, `sales@`, `catalogue@corewave.com.au`) — see [docs/ADMIN.md](./docs/ADMIN.md).
- **Default B2B Buyer (Customer — NOT staff)**: `buyer@corewave.com.au` / `CoreWaveBuyer123!` — linked to `CoreWave Partner IT Pty Ltd` (`procurement@corewave.com.au`, `$50,000` AUD monthly spending limit).

See [docs/ADMIN.md](./docs/ADMIN.md) for the complete operations matrix and credential table.

## Coding Conventions

- **Framework imports**: Backend server code (`api`, `workflows`, `modules`, `links`, `subscribers`, `jobs`) imports strictly from `@medusajs/framework/*` subpaths (never raw `@medusajs/utils` or `@medusajs/types`), while Admin UI and Storefront use `@medusajs/admin-sdk`, `@medusajs/ui`, `@medusajs/icons`, `@medusajs/js-sdk`, and `@medusajs/types`.
- **Business logic in workflows**: API routes validate payloads and invoke workflows under `apps/backend/src/workflows/`. Use workflow hooks in `src/workflows/hooks/` rather than duplicating core flows.
- **RBAC (`authorizeRoles` + 12-role matrix)**: Never hardcode ad-hoc role strings in routes or middlewares. Define all roles and route-group permissions in `apps/backend/src/lib/rbac.ts`, and guard every `/admin/*` endpoint using `authenticateAndAuthorizeRoles(...)` or `authorizeRoles(...)` from `apps/backend/src/api/middlewares/authorize-roles.ts` (which composes Medusa v2 native `authenticate()` + `authorize()` + `normalizeStaffRole()`).
- **Immutable Audit Ledger (`corewave_audit`)**: Never expose `update` or `delete` operations on `audit_entry`. Layer B (`adminAuditMiddleware`) owns HTTP-triggered `/admin/*` mutations and propagates `request_id` correlation; Layer A (`audit-domain-events.ts`) owns non-HTTP domain events and skips/deduplicates HTTP-correlated events via `request_id` so queues produce one row, locked by PostgreSQL `BEFORE UPDATE OR DELETE` (`trg_audit_entry_immutable`) and `BEFORE TRUNCATE` (`trg_audit_entry_no_truncate`) triggers.
- **Availability, Reservations & Dispatch ETA (`inventory_ops`)**: Storefront badges and checkout delivery estimates must read from the server availability state machine (`/store/inventory/availability`), never hardcoded frontend stock/ETA text. Customer company roles (`company_admin`/`employee`) remain strictly isolated from staff roles via `ensureCompanyAccess()` / `ensureApprovalCompanyAdmin()`.
- **Error handling**: Throw `MedusaError` in backend steps/routes (`@medusajs/eslint-plugin`).
- **Additive schema discipline**: Never edit or delete already-applied migrations under `src/modules/*/migrations/`. Always generate new additive migrations with `pnpm medusa db:generate <module>`.
- **Extension points only**: Never edit `node_modules/` or framework internals. Use Admin widgets, routes, and `src/admin/styles/admin-brand.css` for branding and UI customization.
- **Storefront state & SSR safety**: Keep data fetching in `apps/storefront/src/lib/data/*` via `sdk` or `MEDUSA_BACKEND_URL`. Guard `localStorage` and `window` behind `typeof window === "undefined"` checks or `useEffect` / `useSyncExternalStore`.

## Off-Limits

- `node_modules/`: read-only reference; never patch installed packages.
- `.env`, `.env.local`: never commit or log live secrets.
- `pnpm-lock.yaml`: modify only via `pnpm install` / `pnpm add`.
- Existing migration files in `apps/backend/src/modules/*/migrations/`: never edit applied migrations.
- `.medusa/`, `.next/`, `.turbo/`: build artifacts.
