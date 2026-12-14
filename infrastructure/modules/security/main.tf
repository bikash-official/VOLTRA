variable "project_name" { type = string }
variable "environment" { type = string }
variable "media_bucket_arn" { type = string }
variable "secret_recovery_window_days" {
  type    = number
  default = 30
}

data "aws_caller_identity" "current" {}

locals {
  name_prefix = "${var.project_name}-${var.environment}"
}

data "aws_iam_policy_document" "kms_key_policy" {
  statement {
    sid    = "EnableRootAccountPermissions"
    effect = "Allow"
    principals {
      type        = "AWS"
      identifiers = ["arn:aws:iam::${data.aws_caller_identity.current.account_id}:root"]
    }
    actions   = ["kms:*"]
    resources = ["*"]
  }

  statement {
    sid    = "AllowCloudFrontOACDecryptMedia"
    effect = "Allow"
    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }
    actions = [
      "kms:Decrypt",
      "kms:Encrypt",
      "kms:GenerateDataKey*",
    ]
    resources = ["*"]
    condition {
      test     = "StringEquals"
      variable = "AWS:SourceAccount"
      values   = [data.aws_caller_identity.current.account_id]
    }
  }
}

resource "aws_kms_key" "corewave" {
  description             = "KMS encryption key for CoreWave RDS, ElastiCache, S3, and Secrets Manager"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  policy                  = data.aws_iam_policy_document.kms_key_policy.json

  tags = {
    Name = "${local.name_prefix}-kms"
  }
}

resource "aws_kms_alias" "corewave" {
  name          = "alias/${local.name_prefix}-key"
  target_key_id = aws_kms_key.corewave.key_id
}

# Random initial secrets for app signing (external Supabase/Upstash/Stripe values are rotated in Secrets Manager)
resource "random_password" "jwt_secret" {
  length  = 48
  special = false
}

resource "random_password" "cookie_secret" {
  length  = 48
  special = false
}

resource "random_password" "revalidate_secret" {
  length  = 32
  special = false
}

resource "aws_secretsmanager_secret" "database_url" {
  name                    = "${local.name_prefix}/backend/database-url"
  description             = "Supabase PostgreSQL DATABASE_URL connection string (populated by owner after apply)"
  kms_key_id              = aws_kms_key.corewave.arn
  recovery_window_in_days = var.secret_recovery_window_days
}

resource "aws_secretsmanager_secret_version" "database_url" {
  secret_id     = aws_secretsmanager_secret.database_url.id
  secret_string = "REPLACE_WITH_SUPABASE_DATABASE_URL"

  lifecycle {
    ignore_changes = [secret_string]
  }
}

resource "aws_secretsmanager_secret" "redis_url" {
  name                    = "${local.name_prefix}/backend/redis-url"
  description             = "Upstash TLS Redis REDIS_URL connection string (populated by owner after apply)"
  kms_key_id              = aws_kms_key.corewave.arn
  recovery_window_in_days = var.secret_recovery_window_days
}

resource "aws_secretsmanager_secret_version" "redis_url" {
  secret_id     = aws_secretsmanager_secret.redis_url.id
  secret_string = "REPLACE_WITH_UPSTASH_REDIS_URL"

  lifecycle {
    ignore_changes = [secret_string]
  }
}

resource "aws_secretsmanager_secret" "app_secrets" {
  name                    = "${local.name_prefix}/backend/app-secrets"
  description             = "JWT_SECRET, COOKIE_SECRET, Stripe keys, and Supabase Storage S3 credentials"
  kms_key_id              = aws_kms_key.corewave.arn
  recovery_window_in_days = var.secret_recovery_window_days
}

resource "aws_secretsmanager_secret_version" "app_secrets" {
  secret_id = aws_secretsmanager_secret.app_secrets.id
  secret_string = jsonencode({
    JWT_SECRET                         = random_password.jwt_secret.result
    COOKIE_SECRET                      = random_password.cookie_secret.result
    STRIPE_PUBLIC_KEY                  = "REPLACE_IN_SECRETS_MANAGER"
    STRIPE_SECRET_KEY                  = "REPLACE_IN_SECRETS_MANAGER"
    STRIPE_WEBHOOK_SECRET              = "REPLACE_IN_SECRETS_MANAGER"
    SUPABASE_STORAGE_ACCESS_KEY_ID     = "REPLACE_IN_SECRETS_MANAGER"
    SUPABASE_STORAGE_SECRET_ACCESS_KEY = "REPLACE_IN_SECRETS_MANAGER"
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

resource "aws_secretsmanager_secret" "storefront_secrets" {
  name                    = "${local.name_prefix}/storefront/app-secrets"
  description             = "Storefront REVALIDATE_SECRET and Medusa publishable API key"
  kms_key_id              = aws_kms_key.corewave.arn
  recovery_window_in_days = var.secret_recovery_window_days
}

resource "aws_secretsmanager_secret_version" "storefront_secrets" {
  secret_id = aws_secretsmanager_secret.storefront_secrets.id
  secret_string = jsonencode({
    REVALIDATE_SECRET                  = random_password.revalidate_secret.result
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY = "REPLACE_AFTER_INITIAL_SEED"
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

# ECS Task Execution Role (Pulls images from ECR + resolves container secrets at boot)
data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "ecs_execution" {
  name               = "${local.name_prefix}-ecs-execution-role"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy_attachment" "ecs_execution_managed" {
  role       = aws_iam_role.ecs_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

data "aws_iam_policy_document" "ecs_execution_secrets" {
  statement {
    sid     = "AllowReadProjectSecretsAndKms"
    actions = ["secretsmanager:GetSecretValue"]
    resources = [
      aws_secretsmanager_secret.database_url.arn,
      aws_secretsmanager_secret.redis_url.arn,
      aws_secretsmanager_secret.app_secrets.arn,
      aws_secretsmanager_secret.storefront_secrets.arn,
    ]
  }

  statement {
    sid       = "AllowKmsDecryptSecrets"
    actions   = ["kms:Decrypt"]
    resources = [aws_kms_key.corewave.arn]
  }
}

resource "aws_iam_role_policy" "ecs_execution_secrets" {
  name   = "${local.name_prefix}-ecs-exec-secrets"
  role   = aws_iam_role.ecs_execution.id
  policy = data.aws_iam_policy_document.ecs_execution_secrets.json
}

# Backend Task Role (Least-privilege S3 media access + runtime secret read)
resource "aws_iam_role" "backend_task" {
  name               = "${local.name_prefix}-backend-task-role"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

data "aws_iam_policy_document" "backend_task_policy" {
  statement {
    sid = "AllowMediaBucketObjectAccess"
    actions = [
      "s3:GetObject",
      "s3:PutObject",
      "s3:DeleteObject",
      "s3:ListBucket",
    ]
    resources = [
      var.media_bucket_arn,
      "${var.media_bucket_arn}/*",
    ]
  }

  statement {
    sid     = "AllowReadBackendSecrets"
    actions = ["secretsmanager:GetSecretValue"]
    resources = [
      aws_secretsmanager_secret.database_url.arn,
      aws_secretsmanager_secret.redis_url.arn,
      aws_secretsmanager_secret.app_secrets.arn,
    ]
  }

  statement {
    sid       = "AllowKmsDataKeyForMediaAndSecrets"
    actions   = ["kms:Decrypt", "kms:GenerateDataKey"]
    resources = [aws_kms_key.corewave.arn]
  }
}

resource "aws_iam_role_policy" "backend_task_policy" {
  name   = "${local.name_prefix}-backend-task-policy"
  role   = aws_iam_role.backend_task.id
  policy = data.aws_iam_policy_document.backend_task_policy.json
}

# Storefront Task Role (Minimal least-privilege runtime role)
resource "aws_iam_role" "storefront_task" {
  name               = "${local.name_prefix}-storefront-task-role"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}
