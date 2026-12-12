data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

# Rol de ejecución: bajar la imagen, escribir logs y leer los secretos al arrancar.
resource "aws_iam_role" "execution" {
  name               = "${var.project}-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy_attachment" "execution" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_role_policy" "execution_secrets" {
  name = "leer-secretos"
  role = aws_iam_role.execution.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = concat(aws_secretsmanager_secret.github_token[*].arn, aws_secretsmanager_secret.anthropic_api_key[*].arn, aws_secretsmanager_secret.elevenlabs_api_key[*].arn, [aws_secretsmanager_secret.invite_codes.arn])
    }]
  })
}

# Rol de la tarea: lo que el estudio y los agentes pueden hacer en AWS.
resource "aws_iam_role" "task" {
  name               = "${var.project}-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

data "aws_iam_policy_document" "task" {
  statement {
    sid       = "Videos"
    actions   = ["s3:PutObject", "s3:GetObject"]
    resources = ["${aws_s3_bucket.outputs.arn}/*"]
  }
  dynamic "statement" {
    for_each = var.model_provider == "bedrock" ? [1] : []
    content {
      sid = "ModelosClaude"
      actions = [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream",
        "bedrock:ListInferenceProfiles",
        "bedrock:GetInferenceProfile",
      ]
      resources = [
        "arn:aws:bedrock:*::foundation-model/anthropic.*",
        "arn:aws:bedrock:*:${data.aws_caller_identity.me.account_id}:inference-profile/*",
      ]
    }
  }
}

resource "aws_iam_role_policy" "task" {
  name   = "estudio"
  role   = aws_iam_role.task.id
  policy = data.aws_iam_policy_document.task.json
}
