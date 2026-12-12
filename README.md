<div align="center">

<img src="web/icon.svg" width="64" height="64" alt="Pitchar">

# Pitchar

### Tu proyecto entra. Tu video de lanzamiento sale.

Pega el link de tu repo de GitHub y recibe un **video vertical de lanzamiento de 30–40 s** con la historia de tu producto, tu marca real, voz en off y efectos de sonido. Lo hace un equipo de agentes de Claude, y lo ves trabajar en vivo.

[**Cómo funciona**](docs/COMO-FUNCIONA.md) · [**Arquitectura**](docs/archify/studio.html) · [**API**](CONTRACTS.md) · [**Probar en local**](#probar-en-local)

![Node 22](https://img.shields.io/badge/Node-22-339933?logo=node.js&logoColor=white)
![Claude Code](https://img.shields.io/badge/Claude_Code-Opus_%2B_Sonnet_%2B_Haiku-D97757)
![Remotion](https://img.shields.io/badge/Remotion-motion_graphics-0B84F3)
![ElevenLabs](https://img.shields.io/badge/ElevenLabs-voz_en_off-000000)
![AWS](https://img.shields.io/badge/AWS-Fargate_%C2%B7_CloudFront-FF9900?logo=amazonaws&logoColor=white)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/inicio-oscuro.png">
  <img src="docs/readme/inicio-claro.png" alt="Pantalla de inicio de Pitchar: un solo campo para pegar el repositorio" width="900">
</picture>

</div>

---

## Hecho por el estudio

Tres repos públicos, tres historias distintas. Nadie escribió el guion ni tocó la animación: solo se pegó el link.

<div align="center">

<img src="docs/readme/demos.gif" alt="Tres videos de lanzamiento generados por Pitchar: Excalidraw, Bun y Hono" width="780">

| [**Un día con tu producto**](web/mock/demos/excalidraw.mp4) | [**Del código al producto**](web/mock/demos/bun.mp4) | [**Hecho en público**](web/mock/demos/hono.mp4) |
|:---:|:---:|:---:|
| Excalidraw | Bun | Hono |
| Alguien con un problema real y cómo el producto se lo resuelve | Parte de la idea técnica y la convierte en la interfaz real | La evolución desde la primera versión hasta el lanzamiento |

</div>

---

## Por qué existe

Construir el producto es la parte que sabes hacer. Contarlo en 30 segundos, con ritmo, marca y voz, no. Pitchar convierte lo que ya tienes (tu código, tu README, tu página) en un pitch vertical listo para TikTok, Reels, Shorts o X.

- **Sin chat ni prompts.** Un campo, unos cuantos clics y un botón.
- **Sin inventar nada.** Cada frase y cada cifra del video sale de tu repo o de tu página, al pie de la letra.
- **Con tu marca de verdad.** Colores, fuentes y botones se leen del CSS real de tu landing.
- **Tú apruebas antes de animar.** Ves el guion, lo editas y eliges la voz.

---

## Así se usa

### 1 · Pega tu repo

Pitchar reconoce tu producto al instante (nombre, descripción, página web) y te enseña cómo empezaría tu video.

<img src="docs/readme/paso-1-proyecto.png" alt="Paso 1: el estudio reconoce el proyecto y muestra la primera escena" width="900">

### 2 · Elige la historia

Deja que el director decida o escoge un enfoque: *Un día con tu producto*, *Del código al producto* o *Hecho en público*. Después puedes sumar el tono que buscas y capturas o videos de tu app.

<img src="docs/readme/paso-2-historia.png" alt="Paso 2: selector de enfoques narrativos" width="900">

### 3 · Mira al equipo trabajar

Un director (Opus) reparte el trabajo entre especialistas. Cada tarjeta muestra en lenguaje natural lo que va descubriendo: tu paleta, tus fuentes, lo que hace tu producto, cuánto dura cada toma.

<img src="docs/readme/paso-3-agentes.png" alt="Paso 3: línea de tiempo con los agentes trabajando en vivo" width="900">

### 4 · Aprueba tu guion

Antes de gastar en animación, revisas la historia escena por escena: voz en off y texto en pantalla, ambos editables. Elige entre 8 voces de ElevenLabs con muestra en español (o *Sin voz*), o pide una reescritura con tus palabras.

<img src="docs/readme/paso-4-guion.png" alt="Paso 4: editor del guion con vista previa en el teléfono" width="900">

### 5 · Animación, revisión y sonido

Se graba la voz, se animan las escenas en Remotion, un revisor las inspecciona cuadro por cuadro y se colocan los efectos para que caigan justo en cada impacto.

<img src="docs/readme/paso-5-animando.png" alt="Paso 5: fase de producción con progreso" width="900">

### 6 · Descarga y publica

MP4 vertical 1080×1920 listo para subir, más una versión para YouTube con subtítulos. ¿Algo no te convence? Pide el cambio y el equipo lo ajusta.

<img src="docs/readme/paso-6-listo.png" alt="Paso 6: video listo para descargar con opciones de ajuste" width="900">

<table>
<tr>
<td width="60%">

### También en el teléfono

La web es responsiva, tiene modo claro y oscuro, se instala como app (PWA) y puede avisarte cuando tu video esté listo. Mientras esperas, hay un minijuego.

</td>
<td width="40%" align="center">
<img src="docs/readme/movil.png" alt="Pitchar en el teléfono" width="240">
</td>
</tr>
</table>

---

## El equipo detrás de cada video

Un solo agente que hace todo acumula contexto y se vuelve genérico. Aquí el **director** no escribe código: encarga cada paso a su especialista, revisa lo que vuelve y decide. Cada especialista arranca limpio, con una sola tarea.

| Paso | Agente | Modelo | Entrega |
|---|---|---|---|
| Lee tu código | `repo` | Sonnet | `facts.json`: frases y cifras al pie de la letra |
| Explora tu página | `landing` | Sonnet | Captura, paleta, fuentes y botones reales (Playwright) |
| Escribe la historia | `guion` | Sonnet | `script.md` + `story.json`: pitch de 30–40 s |
| Escribe la voz | `voz` | Sonnet | Una frase por toma, con el tono de tu marca |
| Anima las escenas | `animador` ×3 | Sonnet | `Film.tsx` en Remotion, en paralelo por tramos |
| Revisa cuadro por cuadro | `revisor` | Sonnet | Aprobado o correcciones (1 vuelta) |
| Pone el sonido | `sonido` | Sonnet | `Sound.tsx`: 130 efectos sincronizados con la imagen |
| Renderiza tu video | `render` | Haiku | MP4 1080×1920 con voz y efectos |

```
Tú ──▶ Web ──▶ Servidor ──▶ Claude Code (director Opus)
                               ├─ Lee tu código ┐ en paralelo
                               ├─ Explora tu página ┘
                               ├─ Escribe la historia → Escribe la voz
        ◀── apruebas el guion ─┤  (pausa)
                               ├─ Graba la voz (ElevenLabs)
                               ├─ Anima → Revisa → Pone el sonido
        ◀── descargas ─────────┴─ Renderiza
```

Todo el proceso llega a la web por SSE, sin recargar. Detalle completo en [`docs/COMO-FUNCIONA.md`](docs/COMO-FUNCIONA.md).

---

## Seguro y con gasto acotado

Los agentes leen texto que no escribimos nosotros (tu README, tu landing, tus imágenes), así que el estudio se protege en tres capas (`server/guard.ts`):

- **Lo que entra:** limpia caracteres invisibles, rechaza pedidos que intentan cambiar las reglas o sacar llaves, y solo abre landings públicas (nada de `localhost`, red privada ni metadatos de AWS).
- **Lo que ven los agentes:** el texto del usuario va cercado como material, no como órdenes. Claude Code corre con permisos que **niegan** red, `env`, `curl`, `aws`, `gh`, instalar paquetes y leer secretos. Los agentes nunca ven las llaves.
- **Límites de uso:** 3 videos por hora y 8 por día por persona, tope de $10 por video, reescrituras y revisiones limitadas, un video a la vez y códigos de invitación.

---

## Probar en local

```bash
cp .env.example .env            # ANTHROPIC_API_KEY, ELEVENLABS_API_KEY (opcional)

MOCK=1 node server/index.ts     # simulación completa en http://localhost:8080, sin gastar
docker compose up               # el estudio real, con el mismo entorno que en AWS
```

`MOCK=1` emite exactamente los mismos eventos que el estudio real, incluida la pausa del guion, las voces y la pregunta de idioma (`MOCK_REPO_LANG=en`). Las capturas de este README salieron de ahí.

> [!TIP]
> En local, `DISABLE_INVITE_CODES=1` desactiva el código de invitación.

---

## Dónde corre

```
GitHub (main) ──Actions──▶ ECR ──▶ ECS Fargate (8 vCPU / 16 GB)
                    └──▶ S3 (web) ─┐        │ claude -p + Chromium + Remotion + ffmpeg
                                   ▼        ▼
              Navegador ──▶ CloudFront ──/api/*──▶ ALB ──▶ contenedor
```

- **CI/CD:** cada PR corre `ci.yml`; el merge a `main` despliega la web (~1 min) o el estudio (~15 min). Los deploys usan OIDC, sin llaves de AWS en GitHub.
- **Infraestructura:** Terraform en la rama `infra/terraform`, región `us-east-2`. Secretos en Secrets Manager.

---

## Estructura del repo

| Carpeta | Qué hay |
|---|---|
| [`web/`](web) | La web (HTML/CSS/JS sin build) |
| [`server/`](server) | API + SSE + runner que lanza Claude Code, voz con ElevenLabs y simulación (`MOCK=1`) |
| [`harness/launch-reel/`](harness/launch-reel) | Plugin de Claude Code: agentes, reglas de oficio, kit de Remotion, scripts y checks |
| `Dockerfile`, `docker-compose.yml` | Entorno completo: Node 22, Claude Code, Chromium + Playwright, Remotion, ffmpeg |
| [`.github/workflows/`](.github/workflows) | CI en cada PR y despliegue al hacer merge a `main` |
| [`docs/`](docs) | Cómo funciona, diagrama de arquitectura y capturas |

**Documentos del Deskathon:** [`SPEC.md`](SPEC.md) · [`PLAN.md`](PLAN.md) · [`RESEARCH.md`](RESEARCH.md) · [`TASKS.md`](TASKS.md) · [`CONTRACTS.md`](CONTRACTS.md)

<div align="center">
<br>
<sub>Hecho para el Deskathon · Con Claude Code, Remotion y ElevenLabs</sub>
</div>
