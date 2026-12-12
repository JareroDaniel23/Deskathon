# Deskathon Studio

Pega el link de tu repo de GitHub y recibe un video vertical de lanzamiento (pitch de 30–40 s) con la historia de tu producto, tu marca real, voz en off y efectos de sonido. Lo hace un equipo de agentes de Claude que ves trabajar en vivo: un director Opus que delega en especialistas que leen tu código, exploran tu página, escriben la historia y la voz, animan, revisan, ponen el sonido y renderizan.

- **Cómo funciona** (agentes, delegación, harness, voz, infraestructura, CI/CD): [`docs/COMO-FUNCIONA.md`](docs/COMO-FUNCIONA.md)
- **Diagrama de arquitectura:** [`docs/archify/studio.html`](docs/archify/studio.html)
- **Contrato de la API (servidor ↔ web):** [`CONTRACTS.md`](CONTRACTS.md)
- **Especificación y plan del Deskathon:** [`SPEC.md`](SPEC.md), [`PLAN.md`](PLAN.md), [`RESEARCH.md`](RESEARCH.md), [`TASKS.md`](TASKS.md)

## Estructura

| Carpeta | Qué hay |
|---|---|
| `web/` | La web (HTML/CSS/JS sin build). Se despliega sola al hacer merge a `main` |
| `server/` | API + SSE + runner que lanza Claude Code, voz con ElevenLabs y simulación (`MOCK=1`) |
| `harness/launch-reel/` | Plugin de Claude Code: reglas de oficio, kit de Remotion, scripts y checks |
| `Dockerfile`, `docker-compose.yml` | Entorno completo: Node 22, Claude Code, Chromium + Playwright, Remotion, ffmpeg |
| `.github/workflows/` | CI en cada PR y despliegue de web y estudio al hacer merge a `main` |
| `docs/` | Cómo funciona y diagrama |

La infraestructura (Terraform para AWS) vive en la rama `infra/terraform`.

## Probar en local

```bash
MOCK=1 node server/index.ts   # http://localhost:8080, simulación completa sin gastar
```
