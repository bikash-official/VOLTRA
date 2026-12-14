# How VOLTRA Works — Owner's Guide

Welcome to **VOLTRA**! You do not need to be a developer to run or understand this website. Everything powering VOLTRA works just like a well-organized restaurant.

---

## 1. The Restaurant Analogy (How the Parts Fit Together)

| Real-World Role | What It Actually Is | Where It Runs |
| --- | --- | --- |
| **The Dining Room** | **VOLTRA Storefront** (`Next.js`) — The shopfront your customers browse, customize PCs in, and check out from. Also acts as the front door for your Operations Admin at `/app/login`. | Vercel (`voltra-new.vercel.app`) |
| **The Kitchen** | **VOLTRA Commerce Engine** (`Medusa Backend` on `ECS`) — Prepares product catalogues, calculates 10% Australian GST, verifies PC orders, checks warehouse stock, and runs the back-office Operations Admin. | AWS Sydney (`ap-southeast-2`, behind CloudFront) |
| **The Pantry** | **Database & Media Storage** (`PostgreSQL` + `S3/Storage`) — Safely stores every product, price, order, B2B quote, customer account, and immutable audit record. | Supabase PostgreSQL & Media Storage |
| **The Order Ticket Counter** | **High-Speed Cache** (`Redis`) — Keeps fast temporary records (cart totals, stock reservation locks, event notifications) so the kitchen never gets backed up. | Upstash Redis (or Docker Redis locally) |

### Why One Domain Works Everywhere
Previously, the storefront was on `voltra-new.vercel.app` while the Admin Panel sat on a separate AWS address (`d24snzp7x5wine.cloudfront.net/app`). We added a built-in proxy rule in `apps/storefront/next.config.js` so visiting **`https://voltra-new.vercel.app/app/login`** (or **`http://localhost:8000/app/login`** locally) silently hands your browser directly to the Kitchen's Admin Panel without leaving the main VOLTRA website address.

---

## 2. Your Daily Workflow

### A. How to Add a Product
1. Open the **Operations Admin** at `/app/login` and sign in with `admin@voltra.com.au`.
2. Click **Products -> Create** in the left sidebar.
3. Fill in the **Title**, **Handle** (URL slug), **Description**, and upload product photos.
4. Set the **AUD price** (10% GST-inclusive settings are configured automatically for Australia), assign the hardware category (e.g. *Graphics Cards*, *CPUs*), and set available stock in the **Sydney Development Warehouse** (or **Inventory** -> **Inventory Ops**).
5. Publish the product — it will appear on `/au/store` and in category/brand filters automatically.

### B. How a Customer Buys It
1. A shopper visits `https://voltra-new.vercel.app/au` (or picks compatible parts inside `/au/pc-builder`).
2. Clicking **Add to Cart** creates a live cart tracked in the backend and temporarily reserves warehouse stock so two buyers cannot buy the last GPU at once.
3. At `/au/checkout`, the Storefront submits the customer's shipping postcode, calculates AUD totals + 10% GST via the Kitchen (never fake frontend math), and creates the confirmed Order inside the **Pantry** (Supabase Postgres).
4. If the order includes a **Custom PC Build**, the Kitchen automatically generates a **Workshop Assembly Work Order** so technicians can pick parts, record serial numbers, and complete the 6-point QC checklist before dispatch.

### C. How to Fulfill an Order
1. Sign in to the **Operations Admin** at `/app/login` and click **Orders**.
2. Click the new order number to review items, payment status, GST invoice (`Invoices`), and shipping address.
3. For Custom PC builds, your workshop technician opens **Workshop QC** (`/admin/assembly`), checks off parts & serial numbers, passes the 6-point QC test, and marks the unit ready to ship.
4. Back in **Orders**, create the **Fulfillment** and mark it **Shipped** with tracking details.

---

## 3. Login Cheat Sheet (One Unified Domain)

| Portal | Unified Live URL (Vercel) | Local Docker URL | Email | Password |
| --- | --- | --- | --- | --- |
| **Customer Storefront** | `https://voltra-new.vercel.app/au` | `http://localhost:8000/au` | *(Public / Guest browsing)* | — |
| **Operations Admin Panel** | `https://voltra-new.vercel.app/app/login` | `http://localhost:8000/app/login` | `admin@voltra.com.au` | `VoltraAdmin123!` |
| **Workshop Assembly & QC** | `https://voltra-new.vercel.app/admin/assembly` | `http://localhost:8000/admin/assembly` | `tech@voltra.com.au` | `VOLTRATech123!` |
| **B2B Buyer Portal** | `https://voltra-new.vercel.app/au/account` | `http://localhost:8000/au/account` | `buyer@voltra.com.au` | `VoltraBuyer123!` |

> Note: Direct backend admin access also remains active locally at `http://localhost:9000/app` if you ever want to open the Kitchen directly during development.

---

## 4. Known Staging Proxy Limitation (`X-Forwarded-Proto` & Session Cookies)

While `/app/login` renders directly inside the main Vercel domain (`https://voltra-new.vercel.app/app/login`) without changing the browser URL, keep this **staging environment note** in mind:

- **What happens in staging:** Because Vercel (`HTTPS`) proxies requests over AWS CloudFront to the staging ECS container (`HTTP` behind the ALB with `ADMIN_SESSION_COOKIE_SECURE=false` or differing forwarded protocol headers across CloudFront -> ALB -> ECS), proxied cookie forwarding (`Set-Cookie` / `Cookie` across `voltra-new.vercel.app` -> `d24snzp7x5wine.cloudfront.net`) can strip or fail to persist admin session cookies (`connect.sid`) across requests on the staging proxy.
- **Workaround during staging:** If signing in at `https://voltra-new.vercel.app/app/login` does not keep you logged in after submitting credentials, sign in directly via `https://d24snzp7x5wine.cloudfront.net/app/login` (tested live in Phase 17/18) or test locally via `http://localhost:8000/app/login` (`http://localhost:9000/app`).
- **Permanent production fix:** When cutting over to the custom domain (`voltra.com.au` + `api.voltra.com.au` behind AWS ACM TLS certificates and `ADMIN_SESSION_COOKIE_SECURE=true`), same-site HTTPS cookies and `X-Forwarded-Proto: https` are preserved end-to-end.
