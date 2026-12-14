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

# Clean CoreWave staging configuration.
# Uses CloudFront default HTTPS (*.cloudfront.net) + Supabase Postgres/Storage
# until a custom CoreWave domain + Route 53 Hosted Zone ID is provided.
storefront_domain          = "staging.corewave.com.au"
api_domain                 = "api-staging.corewave.com.au"
alb_origin_domain          = ""
include_www_alias          = false
manage_acm_certificates    = false
manage_dns_records         = false
use_cloudfront_default_tls = true
route53_zone_id            = ""
api_base_url_override      = "https://d24snzp7x5wine.cloudfront.net"
additional_cors_origins = [
  "https://d24snzp7x5wine.cloudfront.net",
  "https://voltra-new-bikash-yadav-s-projects.vercel.app",
  "https://voltra-new.vercel.app",
  "https://voltra-bikash-yadav-s-projects.vercel.app",
]
