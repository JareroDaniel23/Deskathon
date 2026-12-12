resource "aws_ecs_cluster" "main" {
  name = var.project
}

locals {
  model_env = merge(
    var.model_provider == "bedrock" ? { CLAUDE_CODE_USE_BEDROCK = "1", AWS_REGION = var.region } : {},
    var.model_env,
  )
  secrets = concat(
    [for s in aws_secretsmanager_secret.github_token : { name = "GITHUB_TOKEN", valueFrom = s.arn }],
    [for s in aws_secretsmanager_secret.anthropic_api_key : { name = "ANTHROPIC_API_KEY", valueFrom = s.arn }],
    [for s in aws_secretsmanager_secret.elevenlabs_api_key : { name = "ELEVENLABS_API_KEY", valueFrom = s.arn }],
    [{ name = "INVITE_CODES", valueFrom = aws_secretsmanager_secret.invite_codes.arn }],
  )
}

resource "aws_ecs_task_definition" "studio" {
  family                   = var.project
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.task_cpu
  memory                   = var.task_memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }
  ephemeral_storage { size_in_gib = 50 } # carpetas de trabajo + renders

  container_definitions = jsonencode([{
    name         = "studio"
    image        = "${aws_ecr_repository.studio.repository_url}:${var.image_tag}"
    essential    = true
    portMappings = [{ containerPort = 8080, protocol = "tcp" }]
    environment = [for k, v in merge(local.model_env, {
      PORT           = "8080"
      JOBS_DIR       = "/data/jobs"
      OUTPUTS_BUCKET = aws_s3_bucket.outputs.bucket
      MAX_BUDGET_USD = tostring(var.max_budget_usd)
      # La web llega por CloudFront pero el servidor ve el Host del balanceador: se permite su origen explícitamente.
      CORS_ORIGINS   = "https://${aws_cloudfront_distribution.studio.domain_name}"
    }) : { name = k, value = v }]
    secrets = local.secrets
    healthCheck = {
      command     = ["CMD-SHELL", "curl -fs http://localhost:8080/api/health || exit 1"]
      interval    = 30
      timeout     = 5
      retries     = 3
      startPeriod = 30
    }
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.studio.name
        awslogs-region        = var.region
        awslogs-stream-prefix = "studio"
      }
    }
  }])
}

resource "aws_ecs_service" "studio" {
  name            = var.project
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.studio.arn
  desired_count   = var.desired_count
  launch_type     = "FARGATE"
  # Un solo trabajo en memoria: se apaga la tarea vieja antes de levantar la nueva.
  deployment_minimum_healthy_percent = 0
  deployment_maximum_percent         = 100
  health_check_grace_period_seconds  = 60

  network_configuration {
    subnets          = aws_subnet.public[*].id
    security_groups  = [aws_security_group.task.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.studio.arn
    container_name   = "studio"
    container_port   = 8080
  }

  depends_on = [aws_lb_listener.http]
}
