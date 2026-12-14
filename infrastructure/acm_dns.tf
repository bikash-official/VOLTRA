locals {
  cloudfront_cert_domains = var.include_www_alias ? [
    var.storefront_domain,
    "www.${var.storefront_domain}",
  ] : [var.storefront_domain]

  alb_cert_sans = distinct(compact(concat(
    var.include_www_alias ? ["www.${var.storefront_domain}"] : [],
    [var.api_domain, var.alb_origin_domain]
  )))

  alb_cert_domains = distinct(concat([var.storefront_domain], local.alb_cert_sans))

  effective_alb_acm_arn = var.manage_acm_certificates ? aws_acm_certificate_validation.alb[0].certificate_arn : var.acm_certificate_arn

  effective_cloudfront_acm_arn = var.manage_acm_certificates ? aws_acm_certificate_validation.cloudfront[0].certificate_arn : var.cloudfront_acm_certificate_arn

  allow_default_tls = var.use_cloudfront_default_tls && var.environment != "prod"
}

# Plan-time hard guard: fail immediately if dual-ACM requirements (ap-southeast-2 for ALB
# and us-east-1 for CloudFront) are missing, wrong-region, or still set to 00000000 placeholders.
resource "terraform_data" "acm_certificate_guard" {
  input = {
    environment                    = var.environment
    manage_acm_certificates        = var.manage_acm_certificates
    use_cloudfront_default_tls     = var.use_cloudfront_default_tls
    acm_certificate_arn            = var.acm_certificate_arn
    cloudfront_acm_certificate_arn = var.cloudfront_acm_certificate_arn
    route53_zone_id                = var.route53_zone_id
  }

  lifecycle {
    precondition {
      condition     = !(var.use_cloudfront_default_tls && var.environment == "prod")
      error_message = "Safety guard: use_cloudfront_default_tls cannot be enabled in prod. Provision real dual-ACM certificates."
    }

    precondition {
      condition = local.allow_default_tls ? true : (var.manage_acm_certificates ? (var.route53_zone_id != "") : (
        var.acm_certificate_arn != "" &&
        !strcontains(var.acm_certificate_arn, "00000000") &&
        !strcontains(var.acm_certificate_arn, ":123456789012:") &&
        startswith(var.acm_certificate_arn, "arn:aws:acm:${var.aws_region}:")
      ))
      error_message = "ALB TLS check failed: provide a valid ${var.aws_region} acm_certificate_arn (not empty or 00000000 placeholder), or set manage_acm_certificates = true with a valid route53_zone_id."
    }

    precondition {
      condition = local.allow_default_tls ? true : (var.manage_acm_certificates ? (var.route53_zone_id != "") : (
        var.cloudfront_acm_certificate_arn != "" &&
        !strcontains(var.cloudfront_acm_certificate_arn, "00000000") &&
        !strcontains(var.cloudfront_acm_certificate_arn, ":123456789012:") &&
        startswith(var.cloudfront_acm_certificate_arn, "arn:aws:acm:us-east-1:")
      ))
      error_message = "CloudFront TLS check failed: provide a valid us-east-1 cloudfront_acm_certificate_arn (not empty or 00000000 placeholder), or set manage_acm_certificates = true with a valid route53_zone_id."
    }

    precondition {
      condition     = !(var.environment == "staging" && (var.storefront_domain == "corewave.com.au" || var.api_domain == "api.corewave.com.au"))
      error_message = "Safety guard: staging environment must never target the public corewave.com.au domain."
    }
  }
}

# 1. ALB ACM Certificate (ap-southeast-2)
resource "aws_acm_certificate" "alb" {
  count = var.manage_acm_certificates ? 1 : 0

  domain_name               = var.storefront_domain
  subject_alternative_names = local.alb_cert_sans
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }

  tags = {
    Name = "${var.project_name}-${var.environment}-alb-cert"
  }
}

# 2. CloudFront ACM Certificate (us-east-1 — required by AWS CloudFront)
resource "aws_acm_certificate" "cloudfront" {
  count    = var.manage_acm_certificates ? 1 : 0
  provider = aws.us_east_1

  domain_name               = var.storefront_domain
  subject_alternative_names = var.include_www_alias ? ["www.${var.storefront_domain}"] : []
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }

  tags = {
    Name = "${var.project_name}-${var.environment}-cloudfront-cert"
  }
}

# DNS validation records in Route 53. Because ALB SANs are a strict superset of
# CloudFront SANs and ACM validation CNAMEs are deterministic per (account, domain),
# creating one record per domain cleanly validates both ap-southeast-2 and us-east-1 certs.
resource "aws_route53_record" "acm_validation" {
  for_each = var.manage_acm_certificates ? toset(local.alb_cert_domains) : toset([])

  zone_id         = var.route53_zone_id
  allow_overwrite = true
  name = one([
    for dvo in aws_acm_certificate.alb[0].domain_validation_options :
    dvo.resource_record_name if dvo.domain_name == each.value
  ])
  type = one([
    for dvo in aws_acm_certificate.alb[0].domain_validation_options :
    dvo.resource_record_type if dvo.domain_name == each.value
  ])
  records = [one([
    for dvo in aws_acm_certificate.alb[0].domain_validation_options :
    dvo.resource_record_value if dvo.domain_name == each.value
  ])]
  ttl = 60
}

resource "aws_acm_certificate_validation" "alb" {
  count = var.manage_acm_certificates ? 1 : 0

  certificate_arn         = aws_acm_certificate.alb[0].arn
  validation_record_fqdns = [for r in aws_route53_record.acm_validation : r.fqdn]
}

resource "aws_acm_certificate_validation" "cloudfront" {
  count    = var.manage_acm_certificates ? 1 : 0
  provider = aws.us_east_1

  certificate_arn = aws_acm_certificate.cloudfront[0].arn
  validation_record_fqdns = [
    for domain, r in aws_route53_record.acm_validation :
    r.fqdn if contains(local.cloudfront_cert_domains, domain)
  ]
}

# Staging DNS Alias records (disabled in production so public cutover remains manually gated)
resource "aws_route53_record" "storefront" {
  count = var.manage_dns_records ? 1 : 0

  zone_id = var.route53_zone_id
  name    = var.storefront_domain
  type    = "A"

  alias {
    name                   = module.storage_cdn.cloudfront_domain_name
    zone_id                = module.storage_cdn.cloudfront_hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "api" {
  count = var.manage_dns_records ? 1 : 0

  zone_id = var.route53_zone_id
  name    = var.api_domain
  type    = "A"

  alias {
    name                   = module.compute.alb_dns_name
    zone_id                = module.compute.alb_zone_id
    evaluate_target_health = true
  }
}

resource "aws_route53_record" "alb_origin" {
  count = var.manage_dns_records && var.alb_origin_domain != "" ? 1 : 0

  zone_id = var.route53_zone_id
  name    = var.alb_origin_domain
  type    = "A"

  alias {
    name                   = module.compute.alb_dns_name
    zone_id                = module.compute.alb_zone_id
    evaluate_target_health = true
  }
}
