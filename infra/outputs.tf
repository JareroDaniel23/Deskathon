output "url" {
  description = "Dirección pública del estudio (HTTPS)."
  value       = "https://${aws_cloudfront_distribution.studio.domain_name}"
}

output "ecr_repository_url" {
  description = "Repositorio donde se sube la imagen."
  value       = aws_ecr_repository.studio.repository_url
}

output "web_bucket" {
  description = "Bucket de la web estática."
  value       = aws_s3_bucket.web.bucket
}

output "outputs_bucket" {
  description = "Bucket de videos y hojas de contactos."
  value       = aws_s3_bucket.outputs.bucket
}

output "github_token_secret" {
  description = "Secreto donde se carga el GITHUB_TOKEN."
  value       = one(aws_secretsmanager_secret.github_token[*].name)
}

output "cluster" {
  value = aws_ecs_cluster.main.name
}

output "service" {
  value = aws_ecs_service.studio.name
}

output "anthropic_api_key_secret" {
  description = "Secreto donde se carga la ANTHROPIC_API_KEY (vacío si se usa Bedrock)."
  value       = one(aws_secretsmanager_secret.anthropic_api_key[*].name)
}

output "elevenlabs_api_key_secret" {
  value = try(aws_secretsmanager_secret.elevenlabs_api_key[0].arn, null)
}
