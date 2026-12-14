output "vpc_id" { value = aws_vpc.main.id }
output "public_subnet_ids" { value = aws_subnet.public[*].id }
output "private_app_subnet_ids" { value = aws_subnet.private_app[*].id }
output "alb_sg_id" { value = aws_security_group.alb.id }
output "storefront_sg_id" { value = aws_security_group.ecs_storefront.id }
output "backend_sg_id" { value = aws_security_group.ecs_backend.id }
