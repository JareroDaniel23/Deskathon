# CI/CD con GitHub Actions por OIDC: sin llaves de AWS guardadas en GitHub.
# Solo los pushes a main del repo pueden asumir estos roles (un PR desde otra rama o un fork no despliega).

variable "github_repo" {
  description = "Repo de GitHub que despliega (owner/nombre)."
  type        = string
  default     = "JareroDaniel23/Deskathon"
}

# GitHub con "sujetos inmutables" firma el token con los IDs numéricos del dueño y del repo:
#   repo:JareroDaniel23@107593243/Deskathon@1492062469:ref:refs/heads/main
# (gh api repos/<owner>/<repo>/actions/oidc/customization/sub → sub_claim_prefix). Se aceptan los dos formatos.
variable "github_sub_prefix" {
  description = "Prefijo inmutable del sujeto OIDC del repo (vacío si el repo usa el formato clásico)."
  type        = string
  default     = "repo:JareroDaniel23@107593243/Deskathon@1492062469"
}

variable "github_deploy_ref" {
  description = "Rama desde la que GitHub Actions puede desplegar."
  type        = string
  default     = "refs/heads/main"
}

# El proveedor OIDC de GitHub ya existe en la cuenta (es uno por cuenta).
data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

data "aws_iam_policy_document" "github_assume" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [data.aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = compact(["repo:${var.github_repo}:ref:${var.github_deploy_ref}", var.github_sub_prefix == "" ? "" : "${var.github_sub_prefix}:ref:${var.github_deploy_ref}"])
    }
  }
}

# Web: subir web/ al bucket y limpiar la caché de CloudFront.
resource "aws_iam_role" "gha_web" {
  name               = "${var.project}-gha-web"
  assume_role_policy = data.aws_iam_policy_document.github_assume.json
}

resource "aws_iam_role_policy" "gha_web" {
  name = "desplegar-web"
  role = aws_iam_role.gha_web.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["s3:ListBucket"], Resource = aws_s3_bucket.web.arn },
      { Effect = "Allow", Action = ["s3:PutObject", "s3:DeleteObject", "s3:GetObject"], Resource = "${aws_s3_bucket.web.arn}/*" },
      { Effect = "Allow", Action = ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"], Resource = aws_cloudfront_distribution.studio.arn },
    ]
  })
}

# Estudio: construir la imagen, subirla a ECR y reiniciar el servicio.
resource "aws_iam_role" "gha_studio" {
  name               = "${var.project}-gha-studio"
  assume_role_policy = data.aws_iam_policy_document.github_assume.json
}

resource "aws_iam_role_policy" "gha_studio" {
  name = "desplegar-estudio"
  role = aws_iam_role.gha_studio.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["ecr:GetAuthorizationToken"], Resource = "*" },
      {
        Effect = "Allow"
        Action = ["ecr:BatchCheckLayerAvailability", "ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart", "ecr:CompleteLayerUpload", "ecr:PutImage"]
        Resource = aws_ecr_repository.studio.arn
      },
      { Effect = "Allow", Action = ["ecs:UpdateService", "ecs:DescribeServices"], Resource = aws_ecs_service.studio.id },
      # Los efectos de sonido viajan dentro de la imagen: se bajan de S3 antes de construir.
      { Effect = "Allow", Action = ["s3:ListBucket"], Resource = aws_s3_bucket.outputs.arn, Condition = { StringLike = { "s3:prefix" = ["sfx/*", "sfx"] } } },
      { Effect = "Allow", Action = ["s3:GetObject"], Resource = "${aws_s3_bucket.outputs.arn}/sfx/*" },
    ]
  })
}

output "gha_web_role_arn" { value = aws_iam_role.gha_web.arn }
output "gha_studio_role_arn" { value = aws_iam_role.gha_studio.arn }
