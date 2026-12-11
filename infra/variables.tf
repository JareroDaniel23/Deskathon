variable "region" {
  description = "Región de AWS."
  type        = string
  default     = "us-east-2"
}

variable "project" {
  description = "Prefijo de todos los recursos."
  type        = string
  default     = "deskathon-studio"
}

variable "image_tag" {
  description = "Tag de la imagen en ECR que corre el servicio."
  type        = string
  default     = "latest"
}

variable "task_cpu" {
  description = "CPU de la tarea Fargate (8 vCPU: los renders de revisión y final bajan a la mitad)."
  type        = number
  default     = 8192
}

variable "task_memory" {
  description = "Memoria de la tarea Fargate en MiB."
  type        = number
  default     = 16384
}

variable "desired_count" {
  description = "Tareas encendidas. 1 = un video a la vez (CONTRACTS.md); 0 = apagado sin destruir."
  type        = number
  default     = 1
}

variable "model_provider" {
  description = "Cómo llama Claude Code a los modelos: api_key (secreto ANTHROPIC_API_KEY) o bedrock (rol de la tarea, sin llaves)."
  type        = string
  default     = "api_key"
  validation {
    condition     = contains(["bedrock", "api_key"], var.model_provider)
    error_message = "model_provider debe ser bedrock o api_key."
  }
}

variable "model_env" {
  description = "Variables opcionales de modelo para Claude Code (p. ej. ANTHROPIC_DEFAULT_SONNET_MODEL con un inference profile de Bedrock)."
  type        = map(string)
  default     = {}
}

variable "max_budget_usd" {
  description = "Tope de gasto en modelo por video (--max-budget-usd)."
  type        = number
  default     = 5
}

variable "monthly_budget_usd" {
  description = "Alerta de gasto mensual de la cuenta para este proyecto."
  type        = number
  default     = 100
}

variable "alert_email" {
  description = "Correo para las alertas de presupuesto. Vacío = sin alerta."
  type        = string
  default     = ""
}

variable "github_token_enabled" {
  description = "Inyectar GITHUB_TOKEN desde Secrets Manager. Sin token, el estudio usa la API pública de GitHub (60 consultas/h)."
  type        = bool
  default     = false
}

variable "voice_enabled" {
  description = "Crea el secreto de ElevenLabs para la voz en off (el valor se carga fuera de Terraform)."
  type        = bool
  default     = true
}
