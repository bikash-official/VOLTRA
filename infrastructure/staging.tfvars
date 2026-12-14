# CoreWave Commerce — Hybrid Staging Infrastructure Validation Variables (ap-southeast-2)
# HYBRID STACK: AWS ECS/ALB/WAF/CloudFront/S3-fallback + Supabase Postgres/Storage + Upstash Redis.
# RDS and ElastiCache modules are REMOVED (replaced by Supabase + Upstash).
# Contains ZERO secrets. Paste Supabase DATABASE_URL, Upstash REDIS_URL, and Supabase Storage S3 keys
# into AWS Secrets Manager after `terraform apply`.

aws_region  = "ap-southeast-2"
environment = "staging"
vpc_cidr    = "10.10.0.0/16"

# Cost-reduced staging compute & network sizing
single_nat_gateway          = true
ecs_desired_count           = 1
ecs_min_tasks               = 1
ecs_max_tasks               = 2
ecs_backend_cpu             = "1024"
ecs_backend_memory          = "2048"
ecs_storefront_cpu          = "512"
ecs_storefront_memory       = "1024"
waf_mode                    = "basic"
media_bucket_name           = "corewave-media-staging"
media_bucket_force_destroy  = true
secret_recovery_window_days = 0

# Supabase Storage (S3-compatible endpoint). Leave endpoint/public_url empty until the
# Supabase project is created so AWS S3 (corewave-media-staging) works as an immediate fallback.
supabase_storage_bucket     = "media"
supabase_storage_endpoint   = ""
supabase_storage_public_url = ""

# Clean CoreWave staging domain (Option A: dedicated corewave.com.au Route 53 hosted zone;
# Option B: neutral staging domain owned by CoreWave; zero external project domains).
# Populate route53_zone_id with the new CoreWave Route 53 Hosted Zone ID before `terraform apply`.
storefront_domain       = "staging.corewave.com.au"
api_domain              = "api-staging.corewave.com.au"
alb_origin_domain       = "origin-staging.corewave.com.au"
include_www_alias       = false
manage_acm_certificates = true
manage_dns_records      = true
route53_zone_id         = ""
