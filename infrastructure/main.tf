# CoreWave Commerce — Hybrid AWS + Supabase Postgres/Storage + Upstash Redis Architecture
# Managed data plane (RDS & ElastiCache) is replaced by Supabase Postgres + Storage and Upstash Redis.
# AWS hosts VPC, ECS Fargate, ALB, WAFv2, CloudFront CDN, S3 fallback bucket, Dual-ACM, and Secrets Manager.

module "networking" {
  source = "./modules/networking"

  project_name       = var.project_name
  environment        = var.environment
  vpc_cidr           = var.vpc_cidr
  availability_zones = var.availability_zones
  single_nat_gateway = var.single_nat_gateway
}

module "security" {
  source = "./modules/security"

  project_name                = var.project_name
  environment                 = var.environment
  media_bucket_arn            = "arn:aws:s3:::${var.media_bucket_name}"
  secret_recovery_window_days = var.secret_recovery_window_days
}

module "compute" {
  source = "./modules/compute"

  aws_region                  = var.aws_region
  project_name                = var.project_name
  environment                 = var.environment
  vpc_id                      = module.networking.vpc_id
  public_subnet_ids           = module.networking.public_subnet_ids
  private_app_subnet_ids      = module.networking.private_app_subnet_ids
  alb_sg_id                   = module.networking.alb_sg_id
  backend_sg_id               = module.networking.backend_sg_id
  storefront_sg_id            = module.networking.storefront_sg_id
  acm_certificate_arn         = local.effective_alb_acm_arn
  storefront_domain           = var.storefront_domain
  api_domain                  = var.api_domain
  include_www_alias           = var.include_www_alias
  media_bucket_name           = var.media_bucket_name
  supabase_storage_endpoint   = var.supabase_storage_endpoint
  supabase_storage_bucket     = var.supabase_storage_bucket
  supabase_storage_public_url = var.supabase_storage_public_url
  ecs_execution_role_arn      = module.security.ecs_execution_role_arn
  backend_task_role_arn       = module.security.backend_task_role_arn
  storefront_task_role_arn    = module.security.storefront_task_role_arn
  database_url_secret_arn     = module.security.database_url_secret_arn
  redis_url_secret_arn        = module.security.redis_url_secret_arn
  app_secrets_arn             = module.security.app_secrets_arn
  storefront_secrets_arn      = module.security.storefront_secrets_arn
  backend_image_tag           = var.backend_image_tag
  storefront_image_tag        = var.storefront_image_tag
  ecs_desired_count           = var.ecs_desired_count
  ecs_min_tasks               = var.ecs_min_tasks
  ecs_max_tasks               = var.ecs_max_tasks
  ecs_backend_cpu             = var.ecs_backend_cpu
  ecs_backend_memory          = var.ecs_backend_memory
  ecs_storefront_cpu          = var.ecs_storefront_cpu
  ecs_storefront_memory       = var.ecs_storefront_memory
  waf_mode                    = var.waf_mode
  additional_cors_origins     = var.additional_cors_origins
  api_base_url_override       = var.api_base_url_override

  depends_on = [terraform_data.acm_certificate_guard]
}

module "storage_cdn" {
  source = "./modules/storage_cdn"

  project_name                   = var.project_name
  environment                    = var.environment
  media_bucket_name              = var.media_bucket_name
  media_bucket_force_destroy     = var.media_bucket_force_destroy
  kms_key_arn                    = module.security.kms_key_arn
  alb_dns_name                   = module.compute.alb_dns_name
  alb_origin_domain              = var.alb_origin_domain
  storefront_domain              = var.storefront_domain
  include_www_alias              = var.include_www_alias
  cloudfront_acm_certificate_arn = local.effective_cloudfront_acm_arn

  depends_on = [terraform_data.acm_certificate_guard]
}
