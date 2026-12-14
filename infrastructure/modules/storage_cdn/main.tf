variable "project_name" { type = string }
variable "environment" { type = string }
variable "media_bucket_name" { type = string }
variable "media_bucket_force_destroy" {
  type    = bool
  default = false
}
variable "kms_key_arn" { type = string }
variable "alb_dns_name" { type = string }
variable "alb_origin_domain" {
  type    = string
  default = ""
}
variable "storefront_domain" { type = string }
variable "include_www_alias" {
  type    = bool
  default = true
}
variable "cloudfront_acm_certificate_arn" { type = string }

locals {
  name_prefix = "${var.project_name}-${var.environment}"
  cloudfront_aliases = var.cloudfront_acm_certificate_arn != "" ? (
    var.include_www_alias ? [var.storefront_domain, "www.${var.storefront_domain}"] : [var.storefront_domain]
  ) : []
  alb_origin_host = (var.cloudfront_acm_certificate_arn != "" && var.alb_origin_domain != "") ? var.alb_origin_domain : var.alb_dns_name
  # AWS Managed CloudFront Cache & Origin Request Policy IDs
  caching_optimized_policy_id      = "658327ea-f89d-4fab-a63d-7e88639e58f6"
  caching_disabled_policy_id       = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad"
  all_viewer_except_host_policy_id = "b689b0a8-53d0-40ab-baf2-68738e2966ac"
}

resource "aws_s3_bucket" "media" {
  bucket        = var.media_bucket_name
  force_destroy = var.media_bucket_force_destroy

  tags = {
    Name = var.media_bucket_name
  }
}

resource "aws_s3_bucket_public_access_block" "media" {
  bucket = aws_s3_bucket.media.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "media" {
  bucket = aws_s3_bucket.media.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "media" {
  bucket = aws_s3_bucket.media.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = var.kms_key_arn
      sse_algorithm     = "aws:kms"
    }
    bucket_key_enabled = true
  }
}

resource "aws_cloudfront_origin_access_control" "s3_media" {
  name                              = "${local.name_prefix}-s3-oac"
  description                       = "Origin Access Control for CoreWave S3 media bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "cdn" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "CoreWave Commerce AU CloudFront CDN (S3 media + ALB origin)"
  price_class         = "PriceClass_All"
  http_version        = "http2and3"
  aliases             = local.cloudfront_aliases
  wait_for_deployment = false

  # Origin 1: S3 Media Bucket (Product images, SVGs, manuals)
  origin {
    domain_name              = aws_s3_bucket.media.bucket_regional_domain_name
    origin_id                = "s3-corewave-media"
    origin_access_control_id = aws_cloudfront_origin_access_control.s3_media.id
  }

  # Origin 2: Application Load Balancer (Next.js Storefront & Medusa API)
  origin {
    domain_name = local.alb_origin_host
    origin_id   = "alb-corewave-origin"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = var.cloudfront_acm_certificate_arn != "" ? "https-only" : "http-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  # Default SSR & Storefront Behavior
  default_cache_behavior {
    target_origin_id         = "alb-corewave-origin"
    viewer_protocol_policy   = "redirect-to-https"
    allowed_methods          = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods           = ["GET", "HEAD"]
    compress                 = true
    cache_policy_id          = local.caching_disabled_policy_id
    origin_request_policy_id = local.all_viewer_except_host_policy_id
  }

  # Next.js immutable build assets
  ordered_cache_behavior {
    path_pattern           = "/_next/static/*"
    target_origin_id       = "alb-corewave-origin"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true
    cache_policy_id        = local.caching_optimized_policy_id
  }

  # Product images & media hosted on S3
  ordered_cache_behavior {
    path_pattern           = "/media/*"
    target_origin_id       = "s3-corewave-media"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true
    cache_policy_id        = local.caching_optimized_policy_id
  }

  # Never cache Next.js API handlers, Medusa Storefront API, webhooks, or Workshop Admin routes
  dynamic "ordered_cache_behavior" {
    for_each = ["/api/*", "/store/*", "/admin/*", "/app", "/app/*", "/auth/*", "/webhooks/*", "/hooks/*"]
    content {
      path_pattern             = ordered_cache_behavior.value
      target_origin_id         = "alb-corewave-origin"
      viewer_protocol_policy   = "redirect-to-https"
      allowed_methods          = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
      cached_methods           = ["GET", "HEAD"]
      compress                 = true
      cache_policy_id          = local.caching_disabled_policy_id
      origin_request_policy_id = local.all_viewer_except_host_policy_id
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = var.cloudfront_acm_certificate_arn == "" ? true : null
    acm_certificate_arn            = var.cloudfront_acm_certificate_arn != "" ? var.cloudfront_acm_certificate_arn : null
    ssl_support_method             = var.cloudfront_acm_certificate_arn != "" ? "sni-only" : null
    minimum_protocol_version       = var.cloudfront_acm_certificate_arn != "" ? "TLSv1.2_2021" : "TLSv1"
  }

  tags = {
    Name = "${local.name_prefix}-cdn"
  }
}

data "aws_iam_policy_document" "media_bucket_policy" {
  statement {
    sid    = "AllowCloudFrontOACReadOnly"
    effect = "Allow"

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.media.arn}/*"]

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.cdn.arn]
    }
  }

  statement {
    sid    = "DenyInsecureTransport"
    effect = "Deny"

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    actions = ["s3:*"]
    resources = [
      aws_s3_bucket.media.arn,
      "${aws_s3_bucket.media.arn}/*",
    ]

    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }
}

resource "aws_s3_bucket_policy" "media" {
  bucket = aws_s3_bucket.media.id
  policy = data.aws_iam_policy_document.media_bucket_policy.json

  depends_on = [aws_s3_bucket_public_access_block.media]
}
