# VOLTRA — AWS Production Deployment Runbook (`ap-southeast-2`)

Target AWS Region: **`ap-southeast-2` (Sydney, Australia)**  
Architecture: **Hybrid AWS + Supabase + Upstash** — Multi-AZ VPC, AWS WAFv2, CloudFront CDN, Application Load Balancer, ECS Fargate (`voltra-backend` + `voltra-storefront`), AWS S3 fallback bucket (`voltra-media-staging` / `voltra-media-prod`), AWS Secrets Manager, **Supabase PostgreSQL + Supabase Storage (`media` bucket via S3-compatible protocol)**, and **Upstash TLS Redis** (while Medusa native auth stays untouched). RDS and ElastiCache modules have been removed from Terraform to cut staging/idle infrastructure cost.

> **Important Safety Notice:** Do not run `terraform apply` or deploy until DNS ownership, ACM certificates, Stripe/payment credentials, and reviewed Australian Consumer Law policies are ready.

---

## 1. Prerequisites & Remote State Bootstrap (One-Time Setup)

1. Install local tooling (`aws` CLI v2, `terraform >= 1.9.0`, `docker`, `pnpm@9.15.0`).
2. Authenticate with the target AWS account (`aws sts get-caller-identity`) targeting `ap-southeast-2`.
3. Create the encrypted S3 bucket and DynamoDB lock table for Terraform remote state:

   ```bash
   aws s3api create-bucket \
     --bucket voltra-terraform-state-ap-southeast-2 \
     --region ap-southeast-2 \
     --create-bucket-configuration LocationConstraint=ap-southeast-2

   aws s3api put-bucket-versioning \
     --bucket voltra-terraform-state-ap-southeast-2 \
     --versioning-configuration Status=Enabled

   aws s3api put-bucket-encryption \
     --bucket voltra-terraform-state-ap-southeast-2 \
     --server-side-encryption-configuration '{
       "Rules": [{"ApplyServerSideEncryptionByDefault": {"SSEAlgorithm": "aws:kms"}, "BucketKeyEnabled": true}]
     }'

   aws s3api put-public-access-block \
     --bucket voltra-terraform-state-ap-southeast-2 \
     --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

   aws dynamodb create-table \
     --table-name voltra-terraform-locks \
     --attribute-definitions AttributeName=LockID,AttributeType=S \
     --key-schema AttributeName=LockID,KeyType=HASH \
     --billing-mode PAY_PER_REQUEST \
     --region ap-southeast-2
   ```

4. Copy `infrastructure/backend.tf.example` to `infrastructure/backend.tf` and uncomment the `backend "s3"` block.
5. Initialize Terraform and isolate environments using Terraform workspaces (`staging` vs `prod`):

   ```bash
   cd infrastructure
   terraform init
   terraform workspace select -or-create staging   # or `prod` for production
   ```

---

## 2. Dual TLS Certificates (ACM), Secrets Ordering & Infrastructure Plan

### 2.1 Dual-ACM Requirement (`ap-southeast-2` + `us-east-1`)

AWS requires **two separate ACM certificates** for custom-domain HTTPS termination across ALB and CloudFront:
1. **`ap-southeast-2` (Sydney)** — attached to the ALB HTTPS listener (`acm_certificate_arn`), covering `storefront_domain`, `api_domain`, and `alb_origin_domain` (plus `www.<storefront_domain>` when `include_www_alias = true`).
2. **`us-east-1` (N. Virginia)** — attached to the CloudFront distribution (`cloudfront_acm_certificate_arn`), covering `storefront_domain` (plus `www.<storefront_domain>` when `include_www_alias = true`).

Terraform enforces a **plan-time guard** (`terraform_data.acm_certificate_guard` + variable validations in `infrastructure/variables.tf` and `infrastructure/acm_dns.tf`) that **fails `terraform plan`** if either ARN is empty, in the wrong region, or still uses a `00000000` placeholder (unless `manage_acm_certificates = true` with a valid `route53_zone_id` is explicitly enabled).

### 2.2 AWS Secrets Manager Ordering (Supabase, Upstash, Stripe, Publishable Key)

**Never store real secrets in `*.tfvars`, `.env`, or Git.** VOLTRA follows a strict 4-step secrets ordering lifecycle:

1. **Terraform creates secret containers with safe placeholders**: `infrastructure/modules/security/main.tf` provisions:
   - `voltra-<env>/backend/database-url` (`"REPLACE_WITH_SUPABASE_DATABASE_URL"`)
   - `voltra-<env>/backend/redis-url` (`"REPLACE_WITH_UPSTASH_REDIS_URL"`)
   - `voltra-<env>/backend/app-secrets` (`JWT_SECRET`, `COOKIE_SECRET` auto-generated; `STRIPE_PUBLIC_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_STORAGE_ACCESS_KEY_ID`, `SUPABASE_STORAGE_SECRET_ACCESS_KEY` set to `"REPLACE_IN_SECRETS_MANAGER"`)
   - `voltra-<env>/storefront/app-secrets` (`REVALIDATE_SECRET` auto-generated; `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` set to `"REPLACE_AFTER_INITIAL_SEED"`)
   All secret versions declare `lifecycle { ignore_changes = [secret_string] }` so subsequent Terraform plans never overwrite rotated values.
2. **Apply infrastructure**: Run `terraform apply` to provision VPC, ECS Fargate, ALB, WAFv2, CloudFront, S3 fallback bucket, Dual-ACM certs, ECR, and Secrets Manager placeholders. While Stripe placeholders remain intact, `@medusajs/medusa/payment-stripe` stays inactive, `pp_system_default` remains active, `POST /webhooks/stripe` returns `503`, and the storefront renders Stripe as a non-interactive placeholder.
3. **Owner provisions Supabase + Upstash and pastes real values directly into AWS Secrets Manager console**:
   - **Supabase Postgres (`ap-southeast-1` / `ap-southeast-2`)**: Create a Supabase project, copy the **Session Pooler** connection string (`postgresql://postgres.<ref>:<password>@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres?uselibpqcompat=true&sslmode=require` — IPv4-compatible, avoids `SELF_SIGNED_CERT_IN_CHAIN` with `pg-connection-string`, and supports `db:migrate` DDL advisory locks), and paste it into `voltra-<env>/backend/database-url`. (`medusa-config.ts` also automatically injects `uselibpqcompat=true` for bare `sslmode=require`.)
   - **Supabase Storage (`media` bucket)**: Create a public bucket named `media` in Supabase Storage, generate an S3 Access Key ID + Secret Access Key under *Project Settings → Storage → S3 Access Keys*, paste the keys into `voltra-<env>/backend/app-secrets` (`SUPABASE_STORAGE_ACCESS_KEY_ID`, `SUPABASE_STORAGE_SECRET_ACCESS_KEY`), and set `supabase_storage_endpoint` (`https://<ref>.storage.supabase.co/storage/v1/s3`) + `supabase_storage_public_url` (`https://<ref>.supabase.co/storage/v1/object/public/media`) in `staging.tfvars` (or leave empty to use the AWS S3 fallback bucket automatically).
   - **Upstash Redis (`ap-southeast-2` Sydney)**: Create an Upstash Redis database, copy the TLS URL (`rediss://default:<token>@<endpoint>.upstash.io:6379`), and paste it into `voltra-<env>/backend/redis-url`. Local Docker development continues using `redis://redis:6379`.
   - **Stripe (optional until ready)**: Paste real `STRIPE_PUBLIC_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` into `voltra-<env>/backend/app-secrets`.
   - **Admin Session Cookie behind CloudFront HTTP→ALB (`staging`)**: When CloudFront terminates TLS (`https://d24snzp7x5wine.cloudfront.net`) and forwards HTTP to an ALB without an ACM cert (`X-Forwarded-Proto: http`), set `ADMIN_SESSION_COOKIE_SECURE=false` on the staging ECS task definition so `express-session` emits `connect.sid` on `/auth/session`. Keep `ADMIN_SESSION_COOKIE_SECURE` unset/`true` in production (`voltra.com.au`) where ALB terminates HTTPS.
   - **Vercel Automation E2E Bypass (optional for staging CI)**: In Vercel Dashboard (*Settings → Firewall → Protection Bypass Secrets*), create a Protection Bypass Secret and pass `VERCEL_PROTECTION_BYPASS=<secret>` when running headless Playwright checks against `voltra-new.vercel.app` (sends `x-vercel-protection-bypass`).
4. **Run migrations & force ECS task redeploy**: Run `db:migrate` via ECS `run-task` against Supabase Postgres, update `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` in `voltra-<env>/storefront/app-secrets`, and force a new deployment on both ECS services (`aws ecs update-service --cluster voltra-<env>-cluster --service voltra-<env>-backend --force-new-deployment` and `voltra-<env>-storefront`).

### 2.3 Hybrid Staging Validation vs Production Plan

- **Staging validation (`infrastructure/staging.tfvars`, workspace `staging`)**: Cost-reduced AWS compute + Supabase Postgres/Storage + Upstash Redis (`single_nat_gateway = true`, ECS `desired_count = 1` / `min = 1`, `waf_mode = "basic"`, CloudFront enabled, S3 fallback `voltra-media-staging`, independent VOLTRA staging subdomain `staging.voltra.com.au`, zero RDS/ElastiCache cost).
  - *Brand Separation & Teardown Verified*: Any prior validation stack on external domains has been torn down (`87` resources destroyed, `NXDOMAIN` confirmed), and `route53_zone_id` in `infrastructure/staging.tfvars` stays blank until a dedicated VOLTRA domain (`voltra.com.au` or neutral VOLTRA staging domain) + Route 53 Hosted Zone is provisioned.
  ```bash
  cd infrastructure
  terraform workspace select -or-create staging
  terraform fmt -check -recursive
  terraform validate
  terraform plan -var-file=staging.tfvars -out=tfplan-staging
  ```
- **Staging teardown (exact destroy command)**:
  ```bash
  cd infrastructure
  terraform workspace select staging
  terraform destroy -var-file=staging.tfvars
  ```
- **Production (`infrastructure/terraform.tfvars`, gitignored, workspace `prod`)**: Dual NAT Gateways, ECS `min = 2..10`, `waf_mode = "full"`, S3 fallback `voltra-media-prod`, Supabase Pro + PITR + Upstash Pay-as-you-go Redis, manual DNS cutover (`manage_dns_records = false`).
  ```bash
  cd infrastructure
  terraform workspace select -or-create prod
  terraform fmt -check -recursive
  terraform validate
  terraform plan -var-file=terraform.tfvars -out=tfplan-prod
  ```

---

## 3. Build & Push Production Docker Images to ECR

GitHub Actions (`.github/workflows/deploy.yml`) builds and pushes images automatically on `main`. For manual bootstrap before the first ECS deploy:

```bash
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.ap-southeast-2.amazonaws.com"

aws ecr get-login-password --region ap-southeast-2 \
  | docker login --username AWS --password-stdin "${ECR_REGISTRY}"

docker build -f apps/backend/Dockerfile -t "${ECR_REGISTRY}/voltra-backend:latest" .
docker push "${ECR_REGISTRY}/voltra-backend:latest"

docker build -f apps/storefront/Dockerfile -t "${ECR_REGISTRY}/voltra-storefront:latest" .
docker push "${ECR_REGISTRY}/voltra-storefront:latest"
```

> **SSG & Container Build Source of Truth:** The Next.js production image build (`apps/storefront/Dockerfile`) — not ad-hoc host `pnpm build` commands that lack live backend/publishable-key env wiring — is the canonical source of truth for Storefront static generation (SSG). CI/CD pipelines must inject `MEDUSA_BACKEND_URL` and `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` as build context when baking static product/category paths inside the container image.

---

## 4. Production Database Migration & Australia-First Seeding

Supabase PostgreSQL (`ap-southeast-2` Sydney) is reached over TLS (`sslmode=require`) via its Session Pooler connection string stored in AWS Secrets Manager (`voltra-<env>/backend/database-url`). Execute migrations and one-time initial seeding through a secure one-off ECS Fargate task inside the private application subnets (`run-task`):

1. **Run Schema Migrations** (`company`, `quote`, `approval`, `assembly`, and commerce core):

   ```bash
   aws ecs run-task \
     --region ap-southeast-2 \
     --cluster voltra-prod-cluster \
     --launch-type FARGATE \
     --task-definition voltra-backend \
     --network-configuration "awsvpcConfiguration={subnets=[<PRIVATE_APP_SUBNET_1>,<PRIVATE_APP_SUBNET_2>],securityGroups=[<BACKEND_SG_ID>],assignPublicIp=DISABLED}" \
     --overrides '{"containerOverrides":[{"name":"voltra-backend","command":["pnpm","medusa","db:migrate"]}]}'
   ```

   Wait for exit code `0` in CloudWatch Logs (`/ecs/voltra/backend`).

2. **Seed Australia Region, 10% GST Tax Rules, Sydney Warehouse & Initial Data**:
   `pnpm medusa db:migrate` executes `apps/backend/src/migration-scripts/initial-data-seed.ts` automatically on migration. To synchronize PC Builder hardware specs or re-verify idempotently via a one-off task:

   ```bash
   aws ecs run-task \
     --region ap-southeast-2 \
     --cluster voltra-prod-cluster \
     --launch-type FARGATE \
     --task-definition voltra-backend \
     --network-configuration "awsvpcConfiguration={subnets=[<PRIVATE_APP_SUBNET_1>,<PRIVATE_APP_SUBNET_2>],securityGroups=[<BACKEND_SG_ID>],assignPublicIp=DISABLED}" \
     --overrides '{"containerOverrides":[{"name":"voltra-backend","command":["pnpm","medusa","exec","./src/scripts/sync-pc-builder-catalog.ts"]}]}'
   ```

3. **Create Production Staff & Super Admin User**:

   ```bash
   aws ecs run-task \
     --region ap-southeast-2 \
     --cluster voltra-prod-cluster \
     --launch-type FARGATE \
     --task-definition voltra-backend \
     --network-configuration "awsvpcConfiguration={subnets=[<PRIVATE_APP_SUBNET_1>,<PRIVATE_APP_SUBNET_2>],securityGroups=[<BACKEND_SG_ID>],assignPublicIp=DISABLED}" \
     --overrides '{"containerOverrides":[{"name":"voltra-backend","command":["pnpm","medusa","user","-e","admin@voltra.com.au","-p","<STRONG_PASSWORD>"]}] }'
   ```

4. **Update Publishable API Key Secret**:
   Retrieve the generated `apk_*` publishable key from VOLTRA Operations Admin (`https://api.voltra.com.au/app`) and update `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` inside AWS Secrets Manager (`voltra-prod/storefront/app-secrets`), then force a new deployment of `voltra-storefront`.

---

## 5. DNS Cutover Checklist (Amazon Route 53)

Before switching live DNS TTLs:
- Lower existing record TTLs to `60s` 24 hours prior to cutover.
- Verify `https://<ALB_DNS>/health` returns HTTP `200 OK` and storefront `/au` renders cleanly.
- Create/update Route 53 Alias records in the `voltra.com.au` Hosted Zone:
  - [ ] **`voltra.com.au` (A & AAAA Alias)**: Point to `cloudfront_domain_name` (`cloudfront_hosted_zone_id`) — or directly to `alb_dns_name` (`alb_zone_id`) if CloudFront custom domain alias is deferred.
  - [ ] **`www.voltra.com.au` (A & AAAA Alias)**: Point to `cloudfront_domain_name` (`cloudfront_hosted_zone_id`).
  - [ ] **`api.voltra.com.au` (A & AAAA Alias)**: Point directly to `alb_dns_name` (`alb_zone_id`) so Operations Admin, webhooks, and SSR API traffic bypass unnecessary edge caching.
- Verify TLS certificates, `STORE_CORS` / `ADMIN_CORS`, `/sitemap.xml`, `/robots.txt`, and CloudFront cache headers after cutover.

---

## 6. Disaster Recovery & Rollback Strategy

- **Supabase PostgreSQL (`ap-southeast-2`)**: Managed PostgreSQL over TLS (`sslmode=require`) with automated daily backups (and Point-In-Time Recovery on Supabase Pro). Use the **Session Pooler** connection string (`:5432`) for `db:migrate` DDL advisory locks.
- **Pre-Migration Database Snapshot**: Before running `db:migrate` on any production schema change, take a logical dump (`pg_dump -Fc --no-owner --no-acl "$DATABASE_URL" -f voltra_pre_migrate.dump`) and/or manual Supabase database backup.
- **Upstash TLS Redis (`ap-southeast-2`)**: `@medusajs/medusa/cache-redis` and `@medusajs/medusa/event-bus-redis` activate automatically over TLS (`rediss://`) when `REDIS_URL` is populated in Secrets Manager; local Docker development continues using `redis://redis:6379`.
- **Supabase Storage (`media` bucket) + AWS S3 Fallback (`voltra-media-staging` / `voltra-media-prod`)**: `@medusajs/medusa/file-s3` uploads to Supabase Storage via its native S3-compatible endpoint (`forcePathStyle: true`) when `SUPABASE_STORAGE_ENDPOINT` + S3 access keys are configured, and falls back automatically to the KMS-encrypted, versioned AWS S3 bucket (`s3-iam-role`, `acl: false`) served via CloudFront OAC.
- **ECS Fargate Auto-Scaling & Traffic Engineering**: `autocannon` load testing demonstrated single-process Next.js SSR handles 1 concurrent request safely while bursting concurrency saturates one SSR worker; keep **ECS Fargate auto-scaling min 2 -> max 10 tasks** plus CloudFront edge caching for public catalogue routes before peak campaigns.
- **Staging Latency Topology Note (Honest Infrastructure Guidance)**: Staging responsiveness reflects topology rather than application bundle weight: (1) a single staging ECS backend task (`desired_count = 1`), (2) cross-region RTT per query between Sydney ECS (`ap-southeast-2`) and Supabase PostgreSQL (`ap-southeast-1`), (3) in-memory cache/event-bus fallback when `REDIS_URL` is omitted or unconfigured, and (4) uncached SSR routes on dynamic pages. Before public production launch on `voltra.com.au`, place PostgreSQL in `ap-southeast-2` (Sydney) with Transaction/Session Pooling, enable TLS Upstash Redis in `ap-southeast-2`, run `min = 2` ECS tasks, and configure CloudFront ISR/static route caching.
- **Storefront Core Web Vitals Optimizations (Phase 19 + Phase 21)**:
  - **Inline Critical CSS & Cache Headers** (`apps/storefront/next.config.js`): `experimental.inlineCss: true` inlines CSS into `<head>` to eliminate render-blocking stylesheet requests; immutable 1-year `Cache-Control` headers applied to `/_next/static/*`, `/images/*`, and brand SVG assets, plus `s-maxage=10, stale-while-revalidate=60` on public catalogue routes and `s-maxage=60, stale-while-revalidate=300` on `/api/storefront/*`.
  - **Local Compressed WebP Hero LCP Assets** (`apps/storefront/public/images/hero/`): local `spotlight-mobile.webp` (`380px`), `spotlight-desktop.webp`, `banner-mobile.webp`, `banner-desktop.webp`, and promo tile `.webp` assets eliminate third-party TLS/DNS latency on LCP with viewport-scoped `<link rel="preload" as="image">`.
  - **Async Motion & Deferred Non-Critical UI**: `LazyMotion` loads `domAnimation` asynchronously (`src/lib/motion/motion-features.ts`) without blocking initial hydration, `LiveChatMount` defers loading until user scroll/interaction or idle callback, below-fold rails are code-split via `next/dynamic`, infinite hero pulse loops are replaced with CSS shadows, and mobile disables marquee auto-scroll under `768px`.
  - **Server TTL Caching (`src/lib/util/server-ttl-cache.ts`)**: in-memory TTL cache with inflight deduplication caches Category Tree & Brand Directory (1h), Collections (10m), public Product Listings (5m), public PDP lookups (1m), and Merchandising payloads (60s). Production must pair this with same-region Sydney Postgres (`ap-southeast-2`), TLS Redis (`REDIS_URL`), and CloudFront SSR edge caching.
- **ECS Fargate Rollback**: Both services run with `deployment_minimum_healthy_percent = 100`, `deployment_maximum_percent = 200`, and **Deployment Circuit Breaker + Automatic Rollback** enabled. Failed container health checks automatically revert to the prior healthy task definition revision.

---

## 7. Pre-Launch GO / NO-GO Readiness Gate

| Gate | Target / Pass Criterion |
| --- | --- |
| RBAC, Field Isolation & BOLA | `0` route-matrix mismatches across all 12 staff roles + customer role; supplier cost/margin stripped for non-`super_admin`; cross-company/cross-customer BOLA returns `403/404`. |
| Concurrency, Promo Stacking & Idempotency | Single/parallel reservation locks (`pg_advisory_xact_lock`), atomic bundles (`0` partial holds), single coupon enforcement, `Idempotency-Key` safe replay. |
| Security, Uploads & Audit Immutability | CSP/HSTS/XSS headers active, rate limiting (`429`), upload & CSV sanitization enforced, DB triggers blocking `UPDATE`/`DELETE`/`TRUNCATE` on `audit_entry`, **`0` critical / `0` high `pnpm audit --prod` advisories** (`tar >= 8.0.2` pinned via `pnpm.overrides`). |
| Accessibility (WCAG 2.2 AA) & Hydration | `0` critical/serious `axe-core` failures across storefront & `/app/*` admin; `0` React hydration errors. |
| **Performance (Core Web Vitals)** | **Mobile Lighthouse >= 80** on `/au`, `/au/store`, `/au/pc-builder`; **Desktop Lighthouse >= 90**; **CLS < 0.1** on all key routes; **LCP < 2.5s desktop / < 3.0s mobile** on local production Docker build (sustained burst SSR concurrency handled via ECS `min = 2..10` + CloudFront caching). |
| External Legal & Payment Cutover | Production Stripe/PayPal secrets loaded in Secrets Manager, real distributor adapters swapped in, ACM certs active, Australian Consumer Law review sign-off completed. |
