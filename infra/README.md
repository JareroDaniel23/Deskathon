# Infraestructura en AWS (Terraform)

Un solo contenedor encendido corre el servidor y los agentes. Coincide con CONTRACTS.md: un video a la vez y estado en memoria.

```
Navegador ──HTTPS──► CloudFront ─┬─ /        → S3 (web)
                                 └─ /api/*   → ALB → ECS Fargate (1 tarea, 4 vCPU / 16 GB)
                                                        │  imagen de ECR: Node + Claude Code + Chromium
                                                        │  + Playwright + ffmpeg + harness launch-reel
                                                        ├─► API de Claude (ANTHROPIC_API_KEY)
                                                        ├─► GitHub API y la landing del producto
                                                        └─► S3 (videos)
```

| Recurso | Para qué |
|---|---|
| VPC con 2 subredes públicas, sin NAT | La tarea sale a internet con IP pública; nos ahorramos el NAT |
| ECR | La imagen del estudio |
| ECS Fargate (1 servicio, 1 tarea) | Servidor + agentes. Al desplegar, apaga la tarea vieja antes de prender la nueva |
| ALB (idle timeout 300 s) | Recibe `/api/*`. Solo acepta tráfico desde CloudFront |
| CloudFront | HTTPS sin dominio propio. `/api/*` va sin caché ni compresión, para que el SSE funcione |
| S3 web + S3 videos | La web de JR (privada, detrás de CloudFront) y los MP4, que expiran a los 30 días |
| Secrets Manager | `ANTHROPIC_API_KEY` y `GITHUB_TOKEN` |
| IAM | Rol de ejecución (imagen, logs y secretos) y rol de tarea (S3 de videos; Bedrock solo si `model_provider = "bedrock"`) |
| CloudWatch Logs | Logs del contenedor, 14 días |
| AWS Budgets (opcional) | Alerta al 80 % y al 100 % proyectado del presupuesto mensual |

## Antes de empezar

- AWS CLI con credenciales (`aws login`) en la región del despliegue (por defecto `us-east-2`).
- Una API key de Claude. Conviene ponerle un límite de gasto en la consola de Claude.
- Terraform ≥ 1.6. Si no lo tienes instalado:
  `alias terraform='docker run --rm -it -v $PWD:/w -w /w -v $HOME/.aws:/root/.aws hashicorp/terraform:1.9'`

## Desplegar

```bash
cd infra
terraform init

# 1. Crea todo con el servicio apagado (todavía no hay imagen en ECR)
terraform apply -var desired_count=0

# 2. Carga los secretos fuera de Terraform (así no quedan en el estado)
aws secretsmanager put-secret-value --secret-id "$(terraform output -raw anthropic_api_key_secret)" --secret-string 'sk-ant-...'
# Voz en off (ElevenLabs); sin este valor el estudio funciona sin voz
aws secretsmanager put-secret-value --secret-id "$(terraform output -raw elevenlabs_api_key_secret)" --secret-string '...'
# (opcional, solo con -var github_token_enabled=true)
# aws secretsmanager put-secret-value --secret-id "$(terraform output -raw github_token_secret)" --secret-string 'ghp_...'

# 3. Sube la imagen
REPO=$(terraform output -raw ecr_repository_url)
aws ecr get-login-password | docker login --username AWS --password-stdin "${REPO%%/*}"
# Los efectos de sonido viajan dentro de la imagen: se bajan de S3 antes de construir
SFX_S3_URI="s3://$(terraform output -raw outputs_bucket)/sfx/" bash ../harness/launch-reel/skills/launch-reel/scripts/sync-sfx.sh
docker build -t "$REPO:latest" .. && docker push "$REPO:latest"

# 4. Enciende el servicio
terraform apply -var desired_count=1
terraform output url
```

Para subir la web: `aws s3 sync ../web/dist "s3://$(terraform output -raw web_bucket)" --delete`

Para usar una imagen nueva sin cambiar Terraform:
```bash
aws ecs update-service --cluster "$(terraform output -raw cluster)" --service "$(terraform output -raw service)" --force-new-deployment
```

## Apagar

- `terraform apply -var desired_count=0`: deja de cobrar Fargate y conserva todo lo demás.
- `terraform destroy`: borra todo, incluidos los buckets y la imagen.

## Costo aproximado

Fargate de 4 vCPU / 16 GB encendido todo el día, más el ALB, es el grueso: del orden de unos pocos dólares al día. CloudFront, S3 y los logs cuestan casi nada con tráfico de demo. Aparte va lo que cobren los modelos por cada video, con un tope de `max_budget_usd` por corrida. Para la alerta de Budgets, activa la etiqueta `Project` como *cost allocation tag* en Billing.

## Notas

- El healthcheck espera `GET /api/health`, que agrega el PR del servidor.
- Para usar Bedrock en lugar de la API key: `-var model_provider=bedrock` y habilitar los modelos de Claude en la consola de Bedrock. Para fijar modelos concretos, usa `model_env`.
- El estado de Terraform es local. Para trabajar en equipo conviene moverlo a un backend S3.
