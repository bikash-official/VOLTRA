# CoreWave Commerce — Operations & Admin Reference

This guide documents all active CoreWave Commerce operational modules, the 12-role RBAC governance matrix, the immutable audit ledger (`corewave_audit`), administrative interfaces, and local development credentials.

---

## 1. Portals & Seeded Credentials (Local Docker)

All local accounts are seeded idempotently by `apps/backend/src/migration-scripts/initial-data-seed.ts` during `docker compose --profile migrate run --rm backend-migrate`.

| Scope | Portal URL | Email / Identifier | Password | Role / Account Type |
| --- | --- | --- | --- | --- |
| **1. Operations Admin Console (Full)** | `http://localhost:9000/app` | `admin@corewave.com.au` | `CoreWaveAdmin123!` | Staff User (`super_admin`): unrestricted access across all admin, finance, roles, audit, merchandising, and workshop portals |
| **2. Merchandising Studio Staff** | `http://localhost:9000/app/merchandising` | `merch@corewave.com.au` | `CoreWaveMerch123!` | Staff User (`merchandiser`): access to `/app/merchandising` & `/admin/merchandising/*`; blocked (`403`) on finance, inventory, roles, and audit |
| **3. Workshop Assembly & QC Dashboard** | `http://localhost:8000/admin/assembly` | `tech@corewave.com.au` | `CoreWaveTech123!` | Staff User (`fulfillment_technician`): access to `/admin/assembly` & inventory; blocked (`403`) on quotes, finance, and roles |
| **4. Supplier Manager Staff** | `http://localhost:9000/app/suppliers` | `supplier@corewave.com.au` | `CoreWaveSup123!` | Staff User (`supplier_manager`): access to `/app/suppliers` & `/admin/suppliers*`; blocked (`403`) on `/admin/finance*` |
| **5. Purchasing Manager Staff** | `http://localhost:9000/app/purchase-orders` | `purchasing@corewave.com.au` | `CoreWavePurch123!` | Staff User (`purchasing_manager`): creates/receives POs & goods receipts (`inventory` increment) |
| **6. Inventory Manager Staff** | `http://localhost:9000/app/inventory-ops` | `inventory@corewave.com.au` | `CoreWaveInv123!` | Staff User (`inventory_manager`): multi-warehouse stock, reservations, warehouses, and dispatch rules |
| **7. Finance Manager Staff** | `http://localhost:9000/app/finance` | `finance@corewave.com.au` | `CoreWaveFinance123!` | Staff User (`finance_manager`): Finance/GST ledger, Refunds, Invoices, B2B approvals/quotes, read-only `/app/audit` |
| **8. Support Agent Staff** | `http://localhost:9000/app/rmas` | `support@corewave.com.au` | `CoreWaveSupport123!` | Staff User (`support_agent`): `/app/rmas`, `/app/support`, orders & customers; blocked (`403`) on `/app/finance*` |
| **9. Marketing Manager Staff** | `http://localhost:9000/app/content` | `marketing@corewave.com.au` | `CoreWaveMarketing123!` | Staff User (`marketing_manager`): `/app/content`, `/app/coupons`, `/app/newsletter`, `/app/brands`, `/app/prebuilts`, `/app/comparison`; blocked (`403`) on `/app/reports` |
| **10. QC Manager Staff** | `http://localhost:8000/admin/assembly` | `qc@corewave.com.au` | `CoreWaveQc123!` | Staff User (`qc_manager`): `/admin/assembly`, `/app/assembly`, `/app/rmas`, `/app/inventory-ops`; blocked (`403`) on finance, quotes, and roles |
| **11. Sales Manager Staff** | `http://localhost:9000/app/quotes` | `sales@corewave.com.au` | `CoreWaveSales123!` | Staff User (`sales_manager`): `/app/quotes`, `/app/approvals`, `/app/companies`, orders, customers, and `/app/reports` (revenue only, margin hidden) |
| **12. Catalogue Manager Staff** | `http://localhost:9000/app/products` | `catalogue@corewave.com.au` | `CoreWaveCatalogue123!` | Staff User (`catalogue_manager`): products, categories, collections, `/app/brands`, `/app/prebuilts`, `/app/comparison`, `/app/reviews` |
| **13. B2B Corporate Storefront Portal** | `http://localhost:8000/au/account` | `buyer@corewave.com.au` | `CoreWaveBuyer123!` | Storefront Customer (`Alex Chen`, NOT staff; `company_admin` under **CoreWave Partner IT Pty Ltd**) |

---

## 2. 12-Role RBAC Governance Matrix (`apps/backend/src/lib/rbac.ts`)

Every admin endpoint is protected via `authenticateAndAuthorizeRoles(...)` / `authorizeRoles(...)` in `apps/backend/src/api/middlewares/authorize-roles.ts`, extending Medusa native `authenticate("user", ["session", "bearer"])` + `authorize(...)` and resolving canonical roles from `user.metadata.role` (legacy `"admin"` maps to `"super_admin"`; legacy `"support"` maps to `"support_agent"`; unrecognized role strings fail closed).

| Role | Permitted Route Groups & Primary Portals |
| --- | --- |
| `super_admin` | **All 37 route groups** (`products`, `categories`, `collections`, `brands`, `orders`, `customers`, `companies`, `quotes`, `approvals`, `inventory`, `warehouses`, `suppliers`, `procurement`, `purchase_orders`, `assembly`, `qc`, `rma`, `reviews`, `support`, `merchandising`, `campaigns`, `sections`, `bundles`, `announcements`, `conditions`, `content`, `coupons`, `newsletter`, `prebuilts`, `comparison`, `finance`, `refunds`, `invoices`, `reports`, `roles`, `audit`, `settings`) |
| `catalogue_manager` | `products`, `categories`, `collections`, `brands`, `conditions`, `prebuilts`, `comparison`, `reviews` |
| `inventory_manager` | `inventory`, `warehouses` |
| `supplier_manager` | `suppliers`, `brands`, `procurement`, `inventory` |
| `purchasing_manager` | `procurement`, `purchase_orders`, `suppliers`, `inventory`, `warehouses` |
| `sales_manager` | `orders`, `customers`, `companies`, `quotes`, `approvals`, `reports` |
| `finance_manager` | `finance`, `refunds`, `invoices`, `orders`, `customers`, `companies`, `quotes`, `approvals`, `reports` (revenue/GST only; cost/margin hidden), `audit` (read-only) |
| `fulfillment_technician` | `assembly`, `qc`, `inventory`, `warehouses` (`/admin/assembly`) |
| `qc_manager` | `assembly`, `qc`, `rma`, `inventory`, `warehouses` |
| `support_agent` | `orders`, `customers`, `rma`, `reviews`, `support` (denied on product price edits) |
| `merchandiser` | `merchandising`, `campaigns`, `sections`, `bundles`, `announcements`, `conditions`, `products`, `categories`, `collections`, `brands`, `coupons` |
| `marketing_manager` | `campaigns`, `coupons`, `content`, `newsletter`, `brands`, `prebuilts`, `comparison`, `announcements` (denied `/app/reports`) |

---

## 3. Immutable Audit Log (`corewave_audit` / `audit_entry`)

Registered as `AUDIT_MODULE = "corewave_audit"` (`apps/backend/src/modules/audit/`).

- **Table Schema (`audit_entry`)**: `id` (`aud_*`), `actor_id`, `actor_email`, `actor_role`, `action`, `resource_type`, `resource_id`, `before` (`jsonb`), `after` (`jsonb`), `ip`, `user_agent`, `request_id`, `created_at`, `updated_at`, `deleted_at`.
- **Indexes**: `(actor_id, created_at)`, `(resource_type, resource_id)`, `(action)`, and unique partial index on `(request_id) WHERE request_id IS NOT NULL AND deleted_at IS NULL`.
- **Service Contract**: `AuditModuleService` exposes only `record(input)` (idempotent per `request_id`) and read queries; `updateAuditEntries`, `deleteAuditEntries`, `softDeleteAuditEntries`, and `restoreAuditEntries` throw `MedusaError.Types.NOT_ALLOWED`.
- **DB-Level Immutability**: `Migration20261213095600.ts` installs `corewave_prevent_audit_mutation()` and row-level trigger `trg_audit_entry_immutable` (`BEFORE UPDATE OR DELETE`), and `Migration20261213103000.ts` installs statement-level trigger `trg_audit_entry_no_truncate` (`BEFORE TRUNCATE`). Any `UPDATE`, `DELETE`, or `TRUNCATE` raises a PostgreSQL exception.
- **Two-Layer Population & Single-Source `request_id` Rule**:
  - **Layer B (`apps/backend/src/api/middlewares/admin-audit.ts`)** owns all HTTP-triggered mutations under `/admin/*` (capturing `before`/`after` snapshots, actor, role, IP, UA, and `request_id`), registering short-lived correlation IDs across `product`, `product_variant`, `inventory_item`, and target entities.
  - **Layer A (`apps/backend/src/subscribers/audit-domain-events.ts`)** owns non-HTTP domain events (`order.placed`, scheduled jobs, webhooks, direct workflows) and carries `request_id` across queued workflows; when an HTTP-correlated `request_id` matches, `AuditModuleService.record()` deduplicates cleanly to a single row.
- **Customer Company Role Isolation (`1A` BOLA Fix)**: Customer B2B company roles (`company_admin`, `employee`) live strictly on `customer`/`employee` and are enforced per-company via `ensureCompanyAccess()` and `ensureApprovalCompanyAdmin()` (`apps/backend/src/api/middlewares/ensure-role.ts`), never crossing into the 12 staff roles.

---

## 4. Backend Custom Modules (`apps/backend/src/modules/`)

| Module | Registration Constant | Models | Purpose |
| --- | --- | --- | --- |
| **Company** (`company`) | `COMPANY_MODULE` | `company`, `employee` | B2B accounts, Australian company details, employee membership, admin flags, and spending limit reset intervals |
| **Quote** (`quote`) | `QUOTE_MODULE` | `quote`, `message` | B2B quote lifecycle, staff price negotiation, and threaded customer/merchant messaging |
| **Approval** (`approval`) | `APPROVAL_MODULE` | `approval`, `approval_settings`, `approval_status` | Configurable order/cart approval rules per company (`requires_admin_approval`, `requires_sales_manager_approval`) and approval auditing |
| **Assembly** (`assembly`) | `ASSEMBLY_MODULE` | `work_order` | Custom PC Assembly Work Orders triggered on `order.placed`, component manifest tracking, part serial number capture, 6-point QC checklist state, and dispatch status |
| **Review** (`review`) | `REVIEW_MODULE` | `product_review` | Moderation-gated product reviews (`pending` -> `approved` / `rejected`) linked to `ProductModule`, with `order_id` Verified Purchase detection |
| **Wishlist** (`wishlist`) | `WISHLIST_MODULE` | `customer_wishlist` | Server-synced per-customer product ID wishlist linked to `CustomerModule` with merge-on-login support |
| **Merchandising** (`merchandising`) | `MERCHANDISING_MODULE` | `merchandising_campaign`, `merchandising_homepage_section`, `merchandising_bundle`, `merchandising_bundle_item`, `merchandising_condition_grading`, `merchandising_announcement_slide` | Admin-managed homepage section ordering & toggles, hero slides, rotating announcements, timed Flash/Combo campaigns synced with Medusa Promotions, bundles, and Open Box/Refurbished variant grading |
| **Audit** (`corewave_audit`) | `AUDIT_MODULE` | `audit_entry` | Append-only, DB-trigger-locked (`UPDATE`/`DELETE`/`TRUNCATE` blocked) operational audit ledger |
| **Supplier** (`supplier`) | `SUPPLIER_MODULE` | `supplier`, `supplier_product` | Supplier directory, SKU cost/availability/ETA mapping, CSV import/export, and clearly-labelled `dev_stub` feed adapter |
| **Procurement** (`procurement`) | `PROCUREMENT_MODULE` | `purchase_order`, `purchase_order_line`, `goods_receipt` | PO lifecycle (`draft -> sent -> supplier_confirmed -> partially_received -> received -> closed`), assembly WO links, and goods receipts incrementing hub inventory |
| **Inventory Ops** (`inventory_ops`) | `INVENTORY_OPS_MODULE` | `warehouse_rule`, `stock_reservation`, `variant_inventory_profile` | Multi-warehouse config (Sydney Hub + Melbourne Partner Hub), TTL cart/checkout reservations (expanding bundles & prebuilts), 8-state availability state machine, server Dispatch-ETA, and indexed condition/warranty columns |
| **RMA** (`rma`) | `RMA_MODULE` | `rma`, `rma_item` | Return/repair/warranty workflows, status timelines, Workshop QC serial verification, and audited refund/replacement completion |
| **Support** (`support`) | `SUPPORT_MODULE` | `support_ticket`, `support_message` | Omnichannel customer/B2B ticket desk, staff assignment, and SLA message threads |
| **Finance Ops** (`finance_ops`) | `FINANCE_OPS_MODULE` | `corewave_refund_reason`, `corewave_refund_record`, `invoice_record`, `finance_sequence` | Partial/full AUD refunds against real captured payments and atomic Postgres sequential tax invoices (`INV-YYYY-NNNN`) |
| **CMS** (`cms`) | `CMS_MODULE` | `cms_content_page`, `cms_content_block` | DB-driven Markdown blog posts, hardware buying guides, scheduled publishing, SEO metadata, and reusable section blocks |
| **Marketing** (`marketing`) | `MARKETING_MODULE` | `marketing_coupon_rule`, `marketing_coupon_usage`, `marketing_newsletter_subscriber` | Server-validated scoped coupons (synced to Medusa Promotions with global & per-customer caps) + opt-in subscriber list |
| **Brand** (`brand`) | `BRAND_MODULE` | `corewave_brand` | Brand store metadata, uploaded logos (`sdk.admin.upload.create`), featured strip sorting, and `brand -> product` links |
| **Prebuilt** (`prebuilt`) | `PREBUILT_MODULE` | `prebuilt_recipe`, `prebuilt_item` | Turnkey workshop PC BOM recipes, virtual SKU publishing to `gaming-pcs`, atomic component reservations, and auto-created Assembly Work Orders |
| **Comparison** (`comparison`) | `COMPARISON_MODULE` | `comparison_attribute` | Admin-configured category-scoped hardware spec rows driving `/au/compare` |

---

## 5. Admin Routes & UI Extensions

### A. CoreWave Operations Admin (`http://localhost:9000/app`)

| Route | Source File | Role Access / Description |
| --- | --- | --- |
| `/app/roles` | `apps/backend/src/admin/routes/roles/page.tsx` | `super_admin`: 12-role permission matrix grid + staff role assignment console (`staff.role.changed`) |
| `/app/audit` | `apps/backend/src/admin/routes/audit/page.tsx` | `super_admin`, `finance_manager`: read-only searchable/filterable audit log with inline Before/After diff viewer & CSV export |
| `/app/finance` | `apps/backend/src/admin/routes/finance/page.tsx` | `super_admin`, `finance_manager`: Net AUD revenue after refund deductions, 10% GST vs GST-Exempt breakdown, and captures (renders `—` when unrecorded) |
| `/app/finance/tax-report` | `apps/backend/src/admin/routes/finance/tax-report/page.tsx` | `super_admin`, `finance_manager`: Period-bucketed (daily/weekly/monthly/quarterly) 10% GST vs GST-Exempt BAS preparation report & CSV export |
| `/app/refunds` | `apps/backend/src/admin/routes/refunds/page.tsx` | `super_admin`, `finance_manager`: Partial & full AUD refunds tied to real captured payments + configurable Refund Reasons editor |
| `/app/invoices` | `apps/backend/src/admin/routes/invoices/page.tsx` | `super_admin`, `finance_manager`: Auto-generated sequential tax invoices (`INV-YYYY-NNNN`) with GST breakdown |
| `/app/rmas` | `apps/backend/src/admin/routes/rmas/page.tsx` | `super_admin`, `support_agent`, `qc_manager`: Return/repair/warranty queue, Workshop QC serial lookup, status timeline, and refund/replacement actions |
| `/app/support` | `apps/backend/src/admin/routes/support/page.tsx` | `super_admin`, `support_agent`: Customer support ticket desk, staff agent assignment, status SLA workflow, and message thread |
| `/app/suppliers` | `apps/backend/src/admin/routes/suppliers/page.tsx` | `super_admin`, `supplier_manager`, `purchasing_manager`: Supplier directory, SKU feed mapping, CSV import/export, and dev-only stub sync |
| `/app/purchase-orders` | `apps/backend/src/admin/routes/purchase-orders/page.tsx` | `super_admin`, `purchasing_manager`, `supplier_manager`: PO creation, lifecycle transitions, assembly WO linking, and Goods Receipts |
| `/app/inventory-ops` | `apps/backend/src/admin/routes/inventory-ops/page.tsx` | `super_admin`, `inventory_manager`, `fulfillment_technician`, `qc_manager`, `purchasing_manager`: Sydney vs Melbourne stock matrix, active TTL reservations, low-stock alerts, condition filter, and inventory audit history |
| `/app/warehouses` | `apps/backend/src/admin/routes/warehouses/page.tsx` | `super_admin`, `inventory_manager`, `fulfillment_technician`, `qc_manager`, `purchasing_manager`: Warehouse hub kind, processing days, Click & Collect flags, and low-stock thresholds |
| `/app/dispatch-rules` | `apps/backend/src/admin/routes/dispatch-rules/page.tsx` | `super_admin`, `inventory_manager`, `fulfillment_technician`, `qc_manager`, `purchasing_manager`: AU metro/regional/remote carrier transit days & reservation TTL view |
| `/app/merchandising` | `apps/backend/src/admin/routes/merchandising/page.tsx` | `super_admin`, `merchandiser`: Merchandising Studio (`Sections`, `Campaigns`, `Bundles`, `Announcements`, `Condition Grading`) + `product.details.after` widget |
| `/app/content` | `apps/backend/src/admin/routes/content/page.tsx` | `super_admin`, `marketing_manager`: Markdown blog/guide editor, image upload, schedule/publish, and SEO metadata |
| `/app/coupons` | `apps/backend/src/admin/routes/coupons/page.tsx` | `super_admin`, `marketing_manager`, `merchandiser`: Promo code rules (`COMBO`, `WELCOME10`), scopes, validity, and usage caps |
| `/app/newsletter` | `apps/backend/src/admin/routes/newsletter/page.tsx` | `super_admin`, `marketing_manager`: Opt-in newsletter subscriber list, double-opt-in dev stub status, and CSV export |
| `/app/brands` | `apps/backend/src/admin/routes/brands/page.tsx` | `super_admin`, `marketing_manager`, `catalogue_manager`, `merchandiser`, `supplier_manager`: Brand CRUD, logo upload, featured strip sort, and metadata backfill |
| `/app/prebuilts` | `apps/backend/src/admin/routes/prebuilts/page.tsx` | `super_admin`, `marketing_manager`, `catalogue_manager`: Turnkey PC BOM editor and one-click virtual SKU publish to `/au/collections/gaming-pcs` |
| `/app/comparison` | `apps/backend/src/admin/routes/comparison/page.tsx` | `super_admin`, `marketing_manager`, `catalogue_manager`: Category-scoped compare table attributes |
| `/app/reports` | `apps/backend/src/admin/routes/reports/page.tsx` | `super_admin`, `finance_manager`, `sales_manager` (cost & margin strictly visible to `super_admin` only; redacted to `null` for `finance_manager`/`sales_manager`): Revenue, gross margin vs supplier cost, low-stock, supplier SLA & CSV export |
| `/app/reviews` | `apps/backend/src/admin/routes/reviews/page.tsx` | `super_admin`, `catalogue_manager`, `support_agent`: Product reviews & Product Q&A moderation queue (`pending`, `approved`, `rejected`, staff answers) |
| `/app/assembly` | `apps/backend/src/admin/routes/assembly/page.tsx` | `super_admin`, `fulfillment_technician`, `qc_manager`: Operations overview of Custom PC Assembly Work Orders |
| `/app/quotes`, `/app/approvals`, `/app/companies` | `apps/backend/src/admin/routes/{quotes,approvals,companies}/` | `super_admin`, `sales_manager`, `finance_manager`: B2B quotes, cart/order approvals, and company controls |
| Login & Shell Branding Widgets | `apps/backend/src/admin/widgets/` | CoreWave Commerce Graphite/Cyan visual identity and role-aware sidebar visibility |

### B. Storefront Workshop & Internal APIs (`http://localhost:8000`)

| Route | Source File | Auth / Role Guard |
| --- | --- | --- |
| `/admin/assembly` | `apps/storefront/src/app/admin/assembly/page.tsx` | `verifyWorkshopSession()` (`super_admin`, `fulfillment_technician`, `qc_manager`) |
| `POST /api/admin/auth/login` | `apps/storefront/src/app/api/admin/auth/login/route.ts` | Authenticates via backend `/auth/user/emailpass` + checks `extractAllowedRole()` |
| `POST /api/admin/auth/logout` | `apps/storefront/src/app/api/admin/auth/logout/route.ts` | Clears `corewave_admin_jwt` HTTP-only cookie |
| `GET /api/admin/assembly` & `PATCH /api/admin/assembly/[id]` | `apps/storefront/src/app/api/admin/assembly/` | Forwards technician auth to backend `/admin/assembly` endpoints |

---

## 6. Backend REST Endpoints (`apps/backend/src/api/admin/` & `store/`)

- **Governance & Finance**: `GET /admin/me/permissions`, `GET /admin/roles`, `POST /admin/roles/assign`, `GET /admin/audit` (`?format=csv` supported; `POST/PATCH/PUT/DELETE` rejected), `GET /admin/finance`, `GET /admin/finance/tax-report` (`?period=daily|weekly|monthly|quarterly&format=csv`), `GET/POST /admin/refunds`, `GET /admin/refunds/:id`, `GET/POST/DELETE /admin/refunds/reasons`, `GET/POST /admin/invoices`, `GET/POST /admin/invoices/:id`
- **After-Sales (RMA & Support)**: `GET/POST /admin/rmas`, `GET/POST/DELETE /admin/rmas/:id`, `GET/POST /admin/support/tickets`, `GET/POST/DELETE /admin/support/tickets/:id`, `POST /admin/support/tickets/:id/messages`
- **B2B**: `/admin/companies*`, `/admin/quotes*`, `/admin/approvals*`
- **Workshop & Moderation**: `/admin/assembly*`, `/admin/reviews*`, `/admin/questions*`
- **Payments & Transactional Emails**: `POST /webhooks/stripe` (HMAC-SHA256 verified Stripe webhook; returns `503` when keys are unconfigured), React Email templates under `apps/backend/src/emails/` (`order-confirmation`, `shipping-notice`, `rma-update`, `quote-approval`)
- **Supplier, Procurement & Inventory Ops**: `/admin/suppliers*` (`catalog/export`, `catalog/import`, `:id/products`, `:id/sync-stub`), `/admin/purchase-orders*` (`:id`, `:id/receive`), `/admin/inventory*` (`adjust`, `reservations/sweep`), `/admin/warehouses*`, `/admin/dispatch-rules*`
- **Merchandising, CMS, Marketing, Brands, Prebuilts, Comparison & BI**: `/admin/merchandising/*`, `/admin/content*` (`blocks`), `/admin/coupons*`, `/admin/newsletter*` (`export`), `/admin/brands*` (`backfill`), `/admin/prebuilts*` (`:id/publish`), `/admin/comparison*`, `/admin/reports` (`?period=...&section=...&format=csv`)
- **Storefront Public & Authenticated APIs**: `GET /store/inventory/availability`, `GET/POST/DELETE /store/inventory/reservations`, `POST /store/bundles/:id/add-to-cart`, `GET /store/merchandising/{home,announcements,active-campaigns,countdown}`, `GET /store/content`, `GET /store/content/:slug`, `GET /store/coupons`, `POST /store/coupons/validate`, `POST /store/newsletter/{subscribe,confirm,unsubscribe}`, `GET /store/brands`, `GET /store/brands/:handle`, `GET /store/prebuilts`, `GET /store/comparison/attributes`, `GET/POST /store/products/:id/reviews`, `GET/POST /store/products/:id/questions`, `GET/POST/DELETE /store/wishlist`, `GET/POST /store/rmas`, `GET /store/rmas/:id`, `GET/POST /store/support/tickets`, `GET /store/support/tickets/:id`, `POST /store/support/tickets/:id/messages`, `GET /store/orders/:id/invoice`

---

## 7. Supplier Feed Adapter Contract (`apps/backend/src/utils/supplier-adapter.ts`)

`DEV_STUB_SUPPLIER_ADAPTER` implements the stable `SupplierFeedAdapter` contract so production AWS distributor integrations (EDI/REST/SFTP) can drop in without altering workflows or API routes:

| Member | Signature / Type | Behaviour & Error Contract |
| --- | --- | --- |
| `readonly id` | `string` (`"dev_stub"`) | Unique adapter identifier included in `SupplierFeedAdapterResult.adapter_id`. |
| `readonly isLive` | `boolean` (`false` in stub) | Must be `true` only for verified distributor credentials; `false` triggers development-stub disclaimers in Admin UI and audit notes. |
| `readonly disclaimer` | `string` | Explicit non-live notice propagated to feed sync responses and UI banners. |
| `syncCatalogFeed(...)` | `(supplierCode: string, defaultLeadTimeDays: number, items: SupplierFeedItemInput[]) => Promise<SupplierFeedAdapterResult>` | Maps mapped supplier items (`id`, `supplier_sku`, `product_variant_id`, `supplier_cost`, `supplier_availability`, `supplier_eta_days`) into `SupplierFeedSyncUpdate[]` (`id`, `supplier_availability`, `supplier_eta_days`, `last_feed_sync_at`, `is_dev_stub`). Future live adapters must preserve `OUT_OF_STOCK -> supplier_eta_days: null`, enforce idempotent updates by `supplier_sku`, and throw `MedusaError(MedusaError.Types.UNEXPECTED_STATE \| INVALID_DATA, ...)` on upstream timeout/auth failures so `syncSupplierStubFeedWorkflow` leaves existing catalog rows intact. |
