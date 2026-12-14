output "media_bucket_id" { value = aws_s3_bucket.media.id }
output "media_bucket_arn" { value = aws_s3_bucket.media.arn }
output "cloudfront_domain_name" { value = aws_cloudfront_distribution.cdn.domain_name }
output "cloudfront_distribution_id" { value = aws_cloudfront_distribution.cdn.id }
output "cloudfront_hosted_zone_id" { value = aws_cloudfront_distribution.cdn.hosted_zone_id }
