variable "aws_region" { type = string }
variable "project_name" { type = string }
variable "environment" { type = string }
variable "vpc_id" { type = string }
variable "public_subnet_ids" { type = list(string) }
variable "private_app_subnet_ids" { type = list(string) }
variable "alb_sg_id" { type = string }
variable "backend_sg_id" { type = string }
variable "storefront_sg_id" { type = string }
variable "acm_certificate_arn" { type = string }
variable "storefront_domain" { type = string }
variable "api_domain" { type = string }
variable "include_www_alias" {
  type    = bool
  default = true
}
variable "media_bucket_name" { type = string }
variable "supabase_storage_endpoint" {
  type    = string
  default = ""
}
variable "supabase_storage_bucket" {
  type    = string
  default = "media"
}
variable "supabase_storage_public_url" {
  type    = string
  default = ""
}
variable "ecs_execution_role_arn" { type = string }
variable "backend_task_role_arn" { type = string }
variable "storefront_task_role_arn" { type = string }
variable "database_url_secret_arn" { type = string }
variable "redis_url_secret_arn" { type = string }
variable "app_secrets_arn" { type = string }
variable "storefront_secrets_arn" { type = string }
variable "backend_image_tag" { type = string }
variable "storefront_image_tag" { type = string }
variable "ecs_desired_count" {
  type    = number
  default = 2
}
variable "ecs_min_tasks" { type = number }
variable "ecs_max_tasks" { type = number }
variable "ecs_backend_cpu" {
  type    = string
  default = "1024"
}
variable "ecs_backend_memory" {
  type    = string
  default = "2048"
}
variable "ecs_storefront_cpu" {
  type    = string
  default = "1024"
}
variable "ecs_storefront_memory" {
  type    = string
  default = "2048"
}
variable "waf_mode" {
  type    = string
  default = "full"
}
variable "additional_cors_origins" {
  type    = list(string)
  default = []
}
variable "api_base_url_override" {
  type    = string
  default = ""
}

locals {
  name_prefix          = "${var.project_name}-${var.environment}"
  effective_api_origin = var.api_base_url_override != "" ? var.api_base_url_override : "https://${var.api_domain}"
  effective_sf_origin  = "https://${var.storefront_domain}"
  base_store_origins   = var.include_www_alias ? [local.effective_sf_origin, "https://www.${var.storefront_domain}"] : [local.effective_sf_origin]
  store_cors           = join(",", distinct(concat(local.base_store_origins, var.additional_cors_origins)))
  admin_cors           = join(",", distinct(concat([local.effective_api_origin, local.effective_sf_origin], var.additional_cors_origins)))
  auth_cors            = join(",", distinct(concat([local.effective_api_origin, local.effective_sf_origin], var.additional_cors_origins)))
  active_listener_arn  = var.acm_certificate_arn != "" ? aws_lb_listener.https[0].arn : aws_lb_listener.http.arn
}

# ECR Repositories (environment-scoped so staging and prod never collide)
resource "aws_ecr_repository" "backend" {
  name                 = "${local.name_prefix}-backend"
  image_tag_mutability = "MUTABLE"
  force_delete         = var.environment != "prod"

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_repository" "storefront" {
  name                 = "${local.name_prefix}-storefront"
  image_tag_mutability = "MUTABLE"
  force_delete         = var.environment != "prod"

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_lifecycle_policy" "repos" {
  for_each = {
    backend    = aws_ecr_repository.backend.name
    storefront = aws_ecr_repository.storefront.name
  }

  repository = each.value
  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Retain last 20 container images"
        selection = {
          tagStatus   = "any"
          countType   = "imageCountMoreThan"
          countNumber = 20
        }
        action = {
          type = "expire"
        }
      }
    ]
  })
}

# CloudWatch Logs
resource "aws_cloudwatch_log_group" "backend" {
  name              = "/ecs/${local.name_prefix}/backend"
  retention_in_days = var.environment == "prod" ? 30 : 7
}

resource "aws_cloudwatch_log_group" "storefront" {
  name              = "/ecs/${local.name_prefix}/storefront"
  retention_in_days = var.environment == "prod" ? 30 : 7
}

# Application Load Balancer
resource "aws_lb" "main" {
  name                       = "${local.name_prefix}-alb"
  internal                   = false
  load_balancer_type         = "application"
  security_groups            = [var.alb_sg_id]
  subnets                    = var.public_subnet_ids
  drop_invalid_header_fields = true

  tags = {
    Name = "${local.name_prefix}-alb"
  }
}

resource "aws_lb_target_group" "storefront" {
  name        = "${local.name_prefix}-sf-tg"
  port        = 8000
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = var.vpc_id

  health_check {
    path                = "/api/health"
    healthy_threshold   = 2
    unhealthy_threshold = 4
    interval            = 30
    timeout             = 10
    matcher             = "200-399"
  }
}

resource "aws_lb_target_group" "backend" {
  name        = "${local.name_prefix}-be-tg"
  port        = 9000
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = var.vpc_id

  health_check {
    path                = "/health"
    healthy_threshold   = 2
    unhealthy_threshold = 4
    interval            = 30
    timeout             = 5
    matcher             = "200"
  }
}

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.main.arn
  port              = 80
  protocol          = "HTTP"

  dynamic "default_action" {
    for_each = var.acm_certificate_arn != "" ? [1] : []
    content {
      type = "redirect"

      redirect {
        port        = "443"
        protocol    = "HTTPS"
        status_code = "HTTP_301"
      }
    }
  }

  dynamic "default_action" {
    for_each = var.acm_certificate_arn == "" ? [1] : []
    content {
      type             = "forward"
      target_group_arn = aws_lb_target_group.storefront.arn
    }
  }
}

resource "aws_lb_listener" "https" {
  count = var.acm_certificate_arn != "" ? 1 : 0

  load_balancer_arn = aws_lb.main.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.acm_certificate_arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.storefront.arn
  }
}

resource "aws_lb_listener_rule" "backend_api_host" {
  count = var.acm_certificate_arn != "" ? 1 : 0

  listener_arn = aws_lb_listener.https[0].arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    host_header {
      values = [var.api_domain]
    }
  }
}

resource "aws_lb_listener_rule" "workshop_storefront_path" {
  listener_arn = local.active_listener_arn
  priority     = 15

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.storefront.arn
  }

  condition {
    path_pattern {
      values = ["/admin/assembly", "/admin/assembly/*"]
    }
  }
}

resource "aws_lb_listener_rule" "backend_api_paths" {
  listener_arn = local.active_listener_arn
  priority     = 20

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    path_pattern {
      values = ["/store/*", "/auth/*", "/health", "/app", "/app/*"]
    }
  }
}

resource "aws_lb_listener_rule" "backend_admin_api_paths" {
  listener_arn = local.active_listener_arn
  priority     = 22

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    path_pattern {
      values = ["/admin", "/admin/*"]
    }
  }
}

resource "aws_lb_listener_rule" "backend_static_paths" {
  listener_arn = local.active_listener_arn
  priority     = 24

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    path_pattern {
      values = ["/static/*"]
    }
  }
}

resource "aws_lb_listener_rule" "backend_webhook_paths" {
  listener_arn = local.active_listener_arn
  priority     = 25

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.backend.arn
  }

  condition {
    path_pattern {
      values = ["/webhooks/*", "/hooks/*"]
    }
  }
}

# AWS WAFv2 Attached to ALB
resource "aws_wafv2_web_acl" "alb" {
  name        = "${local.name_prefix}-alb-waf"
  description = "WAF protecting CoreWave Commerce ALB with AWS Managed Rules"
  scope       = "REGIONAL"

  default_action {
    allow {}
  }

  rule {
    name     = "AWSManagedRulesCommonRuleSet"
    priority = 10

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesCommonRuleSet"
        vendor_name = "AWS"

        rule_action_override {
          name = "SizeRestrictions_BODY"
          action_to_use {
            count {}
          }
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "${local.name_prefix}-common-rules"
      sampled_requests_enabled   = true
    }
  }

  dynamic "rule" {
    for_each = var.waf_mode == "full" ? [1] : []
    content {
      name     = "AWSManagedRulesKnownBadInputsRuleSet"
      priority = 20

      override_action {
        none {}
      }

      statement {
        managed_rule_group_statement {
          name        = "AWSManagedRulesKnownBadInputsRuleSet"
          vendor_name = "AWS"
        }
      }

      visibility_config {
        cloudwatch_metrics_enabled = true
        metric_name                = "${local.name_prefix}-known-bad-inputs"
        sampled_requests_enabled   = true
      }
    }
  }

  rule {
    name     = "RateLimitPerIp"
    priority = 30

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit              = 2000
        aggregate_key_type = "IP"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "${local.name_prefix}-rate-limit"
      sampled_requests_enabled   = true
    }
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "${local.name_prefix}-alb-waf"
    sampled_requests_enabled   = true
  }
}

resource "aws_wafv2_web_acl_association" "alb" {
  resource_arn = aws_lb.main.arn
  web_acl_arn  = aws_wafv2_web_acl.alb.arn
}

# ECS Fargate Cluster
resource "aws_ecs_cluster" "main" {
  name = "${local.name_prefix}-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# Backend Task Definition (Medusa v2 :9000)
resource "aws_ecs_task_definition" "backend" {
  family                   = "${local.name_prefix}-backend"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.ecs_backend_cpu
  memory                   = var.ecs_backend_memory
  execution_role_arn       = var.ecs_execution_role_arn
  task_role_arn            = var.backend_task_role_arn

  container_definitions = jsonencode([
    {
      name      = "corewave-backend"
      image     = "${aws_ecr_repository.backend.repository_url}:${var.backend_image_tag}"
      essential = true
      portMappings = [
        {
          containerPort = 9000
          hostPort      = 9000
          protocol      = "tcp"
        }
      ]
      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "MEDUSA_BACKEND_URL", value = local.effective_api_origin },
        { name = "STORE_CORS", value = local.store_cors },
        { name = "ADMIN_CORS", value = local.admin_cors },
        { name = "AUTH_CORS", value = local.auth_cors },
        { name = "S3_BUCKET_NAME", value = var.media_bucket_name },
        { name = "S3_REGION", value = var.aws_region },
        { name = "S3_FILE_URL", value = var.api_base_url_override != "" ? var.api_base_url_override : local.effective_sf_origin },
        { name = "SUPABASE_STORAGE_BUCKET", value = var.supabase_storage_bucket },
        { name = "SUPABASE_STORAGE_REGION", value = var.aws_region },
        { name = "SUPABASE_STORAGE_ENDPOINT", value = var.supabase_storage_endpoint },
        { name = "SUPABASE_STORAGE_PUBLIC_URL", value = var.supabase_storage_public_url },
        { name = "COREWAVE_PICKUP_POSTCODES", value = "2000-2234,2555-2574,2745-2770" }
      ]
      secrets = [
        { name = "DATABASE_URL", valueFrom = var.database_url_secret_arn },
        { name = "REDIS_URL", valueFrom = var.redis_url_secret_arn },
        { name = "JWT_SECRET", valueFrom = "${var.app_secrets_arn}:JWT_SECRET::" },
        { name = "COOKIE_SECRET", valueFrom = "${var.app_secrets_arn}:COOKIE_SECRET::" },
        { name = "STRIPE_PUBLIC_KEY", valueFrom = "${var.app_secrets_arn}:STRIPE_PUBLIC_KEY::" },
        { name = "STRIPE_SECRET_KEY", valueFrom = "${var.app_secrets_arn}:STRIPE_SECRET_KEY::" },
        { name = "STRIPE_WEBHOOK_SECRET", valueFrom = "${var.app_secrets_arn}:STRIPE_WEBHOOK_SECRET::" },
        { name = "SUPABASE_STORAGE_ACCESS_KEY_ID", valueFrom = "${var.app_secrets_arn}:SUPABASE_STORAGE_ACCESS_KEY_ID::" },
        { name = "SUPABASE_STORAGE_SECRET_ACCESS_KEY", valueFrom = "${var.app_secrets_arn}:SUPABASE_STORAGE_SECRET_ACCESS_KEY::" }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.backend.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }
    }
  ])
}

# Storefront Task Definition (Next.js :8000)
resource "aws_ecs_task_definition" "storefront" {
  family                   = "${local.name_prefix}-storefront"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.ecs_storefront_cpu
  memory                   = var.ecs_storefront_memory
  execution_role_arn       = var.ecs_execution_role_arn
  task_role_arn            = var.storefront_task_role_arn

  container_definitions = jsonencode([
    {
      name      = "corewave-storefront"
      image     = "${aws_ecr_repository.storefront.repository_url}:${var.storefront_image_tag}"
      essential = true
      portMappings = [
        {
          containerPort = 8000
          hostPort      = 8000
          protocol      = "tcp"
        }
      ]
      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = "8000" },
        { name = "NEXT_PUBLIC_MEDUSA_BACKEND_URL", value = local.effective_api_origin },
        { name = "MEDUSA_BACKEND_URL", value = local.effective_api_origin },
        { name = "NEXT_PUBLIC_BASE_URL", value = local.effective_sf_origin },
        { name = "NEXT_PUBLIC_DEFAULT_REGION", value = "au" }
      ]
      secrets = [
        { name = "REVALIDATE_SECRET", valueFrom = "${var.storefront_secrets_arn}:REVALIDATE_SECRET::" },
        { name = "NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY", valueFrom = "${var.storefront_secrets_arn}:NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY::" },
        { name = "STRIPE_PUBLIC_KEY", valueFrom = "${var.app_secrets_arn}:STRIPE_PUBLIC_KEY::" }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.storefront.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }
    }
  ])
}

# ECS Services with Zero-Downtime Rolling Deployments & Circuit Breaker
resource "aws_ecs_service" "backend" {
  name                               = "${local.name_prefix}-backend"
  cluster                            = aws_ecs_cluster.main.id
  task_definition                    = aws_ecs_task_definition.backend.arn
  desired_count                      = var.ecs_desired_count
  launch_type                        = "FARGATE"
  health_check_grace_period_seconds  = 90
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = var.private_app_subnet_ids
    security_groups  = [var.backend_sg_id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.backend.arn
    container_name   = "corewave-backend"
    container_port   = 9000
  }

  lifecycle {
    ignore_changes = [desired_count]
  }
}

resource "aws_ecs_service" "storefront" {
  name                               = "${local.name_prefix}-storefront"
  cluster                            = aws_ecs_cluster.main.id
  task_definition                    = aws_ecs_task_definition.storefront.arn
  desired_count                      = var.ecs_desired_count
  launch_type                        = "FARGATE"
  health_check_grace_period_seconds  = 60
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = var.private_app_subnet_ids
    security_groups  = [var.storefront_sg_id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.storefront.arn
    container_name   = "corewave-storefront"
    container_port   = 8000
  }

  lifecycle {
    ignore_changes = [desired_count]
  }
}

# ECS Fargate Auto-Scaling (Min 2, Max 10 on CPU and Memory)
resource "aws_appautoscaling_target" "services" {
  for_each = {
    backend    = aws_ecs_service.backend.name
    storefront = aws_ecs_service.storefront.name
  }

  max_capacity       = var.ecs_max_tasks
  min_capacity       = var.ecs_min_tasks
  resource_id        = "service/${aws_ecs_cluster.main.name}/${each.value}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "cpu" {
  for_each = aws_appautoscaling_target.services

  name               = "${local.name_prefix}-${each.key}-cpu-scaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = each.value.resource_id
  scalable_dimension = each.value.scalable_dimension
  service_namespace  = each.value.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 70.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}

resource "aws_appautoscaling_policy" "memory" {
  for_each = aws_appautoscaling_target.services

  name               = "${local.name_prefix}-${each.key}-memory-scaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = each.value.resource_id
  scalable_dimension = each.value.scalable_dimension
  service_namespace  = each.value.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageMemoryUtilization"
    }
    target_value       = 75.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}
