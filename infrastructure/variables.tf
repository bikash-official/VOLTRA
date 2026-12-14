variable "aws_region" {
  description = "Primary AWS region for CoreWave Commerce (Sydney, Australia)."
  type        = string
  default     = "ap-southeast-2"
}

variable "project_name" {
  description = "Resource naming prefix."
  type        = string
  default     = "corewave"
}

variable "environment" {
  description = "Deployment environment name (e.g. staging or prod)."
  type        = string
  default     = "prod"
}

variable "vpc_cidr" {
  description = "CIDR block for the CoreWave VPC."
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "Sydney Availability Zones for Multi-AZ layout."
  type        = list(string)
  default     = ["ap-southeast-2a", "ap-southeast-2b"]
}

variable "single_nat_gateway" {
  description = "Set false in production for per-AZ NAT Gateway redundancy; true reduces idle NAT cost in staging."
  type        = bool
  default     = false
}

variable "storefront_domain" {
  description = "Primary storefront domain name."
  type        = string
  default     = "corewave.com.au"
}

variable "api_domain" {
  description = "Medusa backend API subdomain."
  type        = string
  default     = "api.corewave.com.au"
}

variable "alb_origin_domain" {
  description = "Optional custom hostname routed to the ALB and covered by the ap-southeast-2 ACM cert for CloudFront HTTPS origin TLS validation."
  type        = string
  default     = ""
}

variable "include_www_alias" {
  description = "Include www.<storefront_domain> in CloudFront aliases, CORS, and managed ACM SANs (true for apex prod domains, false for staging subdomains)."
  type        = bool
  default     = true
}

variable "media_bucket_name" {
  description = "Globally unique AWS S3 fallback bucket name for CoreWave product media and documents."
  type        = string
  default     = "corewave-media-prod"
}

variable "media_bucket_force_destroy" {
  description = "Allow Terraform destroy to delete non-empty S3 fallback bucket (false for production, true for ephemeral staging)."
  type        = bool
  default     = false
}

variable "supabase_storage_endpoint" {
  description = "Optional Supabase Storage S3-compatible endpoint (https://<project-ref>.storage.supabase.co/storage/v1/s3). Leave empty to use AWS S3 fallback."
  type        = string
  default     = ""
}

variable "supabase_storage_bucket" {
  description = "Supabase Storage bucket name when using Supabase Storage S3-compatible endpoint."
  type        = string
  default     = "media"
}

variable "supabase_storage_public_url" {
  description = "Public base URL for Supabase Storage bucket objects (https://<project-ref>.supabase.co/storage/v1/object/public/media)."
  type        = string
  default     = ""
}

variable "secret_recovery_window_days" {
  description = "Secrets Manager recovery window in days (30 for production; 0 allows clean staging destroy/recreate)."
  type        = number
  default     = 30
}

variable "manage_acm_certificates" {
  description = "When true, Terraform provisions and DNS-validates both the ap-southeast-2 ALB cert and us-east-1 CloudFront cert in route53_zone_id."
  type        = bool
  default     = false
}

variable "manage_dns_records" {
  description = "When true, Terraform creates Route 53 Alias records for storefront_domain, api_domain, and alb_origin_domain in route53_zone_id (enable for staging only; keep false for gated prod cutover)."
  type        = bool
  default     = false
}

variable "route53_zone_id" {
  description = "Route 53 Hosted Zone ID used when manage_acm_certificates or manage_dns_records is true."
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "External ACM TLS certificate ARN in ap-southeast-2 for the ALB HTTPS listener (required when manage_acm_certificates = false)."
  type        = string
  default     = ""

  validation {
    condition     = var.acm_certificate_arn == "" || (!strcontains(var.acm_certificate_arn, "00000000") && !strcontains(var.acm_certificate_arn, ":123456789012:"))
    error_message = "acm_certificate_arn cannot be the 00000000 placeholder ARN. Provide a real ap-southeast-2 ACM certificate ARN or set manage_acm_certificates = true."
  }
}

variable "cloudfront_acm_certificate_arn" {
  description = "External ACM TLS certificate ARN in us-east-1 for CloudFront custom domain aliases (required when manage_acm_certificates = false)."
  type        = string
  default     = ""

  validation {
    condition     = var.cloudfront_acm_certificate_arn == "" || (!strcontains(var.cloudfront_acm_certificate_arn, "00000000") && !strcontains(var.cloudfront_acm_certificate_arn, ":123456789012:"))
    error_message = "cloudfront_acm_certificate_arn cannot be the 00000000 placeholder ARN. Provide a real us-east-1 ACM certificate ARN or set manage_acm_certificates = true."
  }
}

variable "backend_image_tag" {
  description = "Docker image tag in ECR for corewave-backend."
  type        = string
  default     = "latest"
}

variable "storefront_image_tag" {
  description = "Docker image tag in ECR for corewave-storefront."
  type        = string
  default     = "latest"
}

variable "ecs_desired_count" {
  description = "Initial desired Fargate tasks per service."
  type        = number
  default     = 2
}

variable "ecs_min_tasks" {
  description = "Minimum Fargate tasks per service."
  type        = number
  default     = 2
}

variable "ecs_max_tasks" {
  description = "Maximum Fargate tasks per service under auto-scaling."
  type        = number
  default     = 10
}

variable "ecs_backend_cpu" {
  description = "Fargate CPU units for Medusa backend task."
  type        = string
  default     = "1024"
}

variable "ecs_backend_memory" {
  description = "Fargate memory (MiB) for Medusa backend task."
  type        = string
  default     = "2048"
}

variable "ecs_storefront_cpu" {
  description = "Fargate CPU units for Next.js storefront task."
  type        = string
  default     = "1024"
}

variable "ecs_storefront_memory" {
  description = "Fargate memory (MiB) for Next.js storefront task."
  type        = string
  default     = "2048"
}

variable "waf_mode" {
  description = "WAF rule profile: 'full' (CommonRuleSet + KnownBadInputs + RateLimit) for prod or 'basic' (CommonRuleSet + RateLimit) for staging."
  type        = string
  default     = "full"

  validation {
    condition     = contains(["basic", "full"], var.waf_mode)
    error_message = "waf_mode must be either 'basic' or 'full'."
  }
}

variable "use_cloudfront_default_tls" {
  description = "Staging-only fallback: use CloudFront default *.cloudfront.net TLS without custom Route 53/ACM domain (blocked in prod)."
  type        = bool
  default     = false
}

variable "additional_cors_origins" {
  description = "Additional explicit HTTPS origins appended to STORE_CORS, ADMIN_CORS, and AUTH_CORS (e.g. Vercel frontend URLs)."
  type        = list(string)
  default     = []
}

variable "api_base_url_override" {
  description = "Optional explicit HTTPS base URL for MEDUSA_BACKEND_URL / storefront API calls (e.g. CloudFront distribution URL when using default TLS)."
  type        = string
  default     = ""
}
