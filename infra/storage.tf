# Imagen del estudio
resource "aws_ecr_repository" "studio" {
  name                 = var.project
  image_tag_mutability = "MUTABLE"
  force_delete         = true
  image_scanning_configuration { scan_on_push = true }
}

resource "aws_ecr_lifecycle_policy" "studio" {
  repository = aws_ecr_repository.studio.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Conservar las últimas 10 imágenes"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 10 }
      action       = { type = "expire" }
    }]
  })
}

# Videos y hojas de contactos (privado; el servidor los entrega)
resource "aws_s3_bucket" "outputs" {
  bucket_prefix = "${var.project}-outputs-"
  force_destroy = true
}

resource "aws_s3_bucket_lifecycle_configuration" "outputs" {
  bucket = aws_s3_bucket.outputs.id
  rule {
    id     = "expirar-videos"
    status = "Enabled"
    filter {}
    expiration { days = 30 }
  }
}

# Web estática (la de JR), servida solo a través de CloudFront
resource "aws_s3_bucket" "web" {
  bucket_prefix = "${var.project}-web-"
  force_destroy = true
}

resource "aws_s3_bucket_public_access_block" "all" {
  for_each                = { outputs = aws_s3_bucket.outputs.id, web = aws_s3_bucket.web.id }
  bucket                  = each.value
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Secretos: Terraform crea el contenedor vacío; el valor se carga fuera de Terraform
# para que no quede en el estado (ver README).
resource "aws_secretsmanager_secret" "github_token" {
  count                   = var.github_token_enabled ? 1 : 0
  name                    = "${var.project}/github-token"
  recovery_window_in_days = 0
}

resource "aws_secretsmanager_secret" "anthropic_api_key" {
  count                   = var.model_provider == "api_key" ? 1 : 0
  name                    = "${var.project}/anthropic-api-key"
  recovery_window_in_days = 0
}

# Voz en off (ElevenLabs). Sin valor, el estudio funciona sin voz.
resource "aws_secretsmanager_secret" "elevenlabs_api_key" {
  count                   = var.voice_enabled ? 1 : 0
  name                    = "${var.project}/elevenlabs-api-key"
  recovery_window_in_days = 0
}

# Códigos de invitación de un solo uso (lista separada por comas). El valor se carga fuera de Terraform.
resource "aws_secretsmanager_secret" "invite_codes" {
  name                    = "${var.project}/invite-codes"
  recovery_window_in_days = 0
}

resource "aws_cloudwatch_log_group" "studio" {
  name              = "/ecs/${var.project}"
  retention_in_days = 14
}
