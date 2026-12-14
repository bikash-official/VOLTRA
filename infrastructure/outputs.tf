output "aws_region" {
  value = var.aws_region
}

output "environment" {
  value = var.environment
}

output "vpc_id" {
  value = module.networking.vpc_id
}

output "private_app_subnet_ids" {
  value = module.networking.private_app_subnet_ids
}

output "backend_sg_id" {
  value = module.networking.backend_sg_id
}

output "alb_dns_name" {
  value = module.compute.alb_dns_name
}

output "alb_zone_id" {
  value = module.compute.alb_zone_id
}

output "alb_acm_certificate_arn" {
  value = local.effective_alb_acm_arn
}

output "cloudfront_acm_certificate_arn" {
  value = local.effective_cloudfront_acm_arn
}

output "cloudfront_domain_name" {
  value = module.storage_cdn.cloudfront_domain_name
}

output "cloudfront_distribution_id" {
  value = module.storage_cdn.cloudfront_distribution_id
}

output "cloudfront_hosted_zone_id" {
  value = module.storage_cdn.cloudfront_hosted_zone_id
}

output "storefront_url" {
  value = "https://${var.storefront_domain}"
}

output "api_url" {
  value = "https://${var.api_domain}"
}

output "media_bucket_name" {
  value = module.storage_cdn.media_bucket_id
}

output "media_bucket_arn" {
  value = module.storage_cdn.media_bucket_arn
}

output "ecs_cluster_name" {
  value = module.compute.ecs_cluster_name
}

output "backend_service_name" {
  value = module.compute.backend_service_name
}

output "storefront_service_name" {
  value = module.compute.storefront_service_name
}

output "backend_task_definition_family" {
  value = module.compute.backend_task_definition_family
}

output "backend_ecr_url" {
  value = module.compute.backend_ecr_url
}

output "storefront_ecr_url" {
  value = module.compute.storefront_ecr_url
}

output "database_url_secret_name" {
  value = module.security.database_url_secret_name
}

output "redis_url_secret_name" {
  value = module.security.redis_url_secret_name
}

output "app_secrets_name" {
  value = module.security.app_secrets_name
}

output "storefront_secrets_name" {
  value = module.security.storefront_secrets_name
}

output "waf_web_acl_arn" {
  value = module.compute.waf_web_acl_arn
}
