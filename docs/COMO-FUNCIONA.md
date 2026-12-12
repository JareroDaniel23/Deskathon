# Cómo funciona Deskathon Studio

Pegas el link de tu repo de GitHub y el estudio te entrega un video vertical de lanzamiento (pitch de 30–40 s), con historia propia, la marca real de tu producto, voz en off y efectos de sonido. Lo hace un equipo de agentes que puedes ver trabajar en vivo.

- Diagrama de arquitectura: [`docs/archify/studio.html`](archify/studio.html) (ábrelo en el navegador; cada nodo explica qué hace).
- Contrato de la API: [`CONTRACTS.md`](../CONTRACTS.md).
- Reglas de oficio que siguen los agentes: [`harness/launch-reel/skills/launch-reel/SKILL.md`](../harness/launch-reel/skills/launch-reel/SKILL.md).

## 1. El recorrido de un video

Es un proceso por pasos. Lo único secuencial de verdad es el guion: de él cuelgan la voz y la animación, y el sonido va al final, cuando la imagen ya está fija.

```
Tú                     Web                    Servidor                    Claude Code (director Opus)
│ pegas el repo ──────▶ reconoce tu producto ─▶ GET /api/preview (sin modelo)
│ "Crear mi video" ───▶ POST /api/jobs ───────▶ fase plan ────────────────▶ Lee tu código ┐ en paralelo
│                      │◀── SSE: snapshot ─────│◀── stream-json ───────────  Explora tu página ┘
│                      │                       │                             Escribe la historia
│                      │                       │                             Escribe la voz (sobre el guion)
│ revisas el guion ◀───│ awaiting_approval ◀───│◀──────────────────────────  (se detiene)
│ editas, eliges voz   │                       │
│ "Animar mi video" ──▶ POST /approve ────────▶ graba la voz (ElevenLabs)
│                      │                       │ fase produce (--resume) ──▶ Anima las escenas
│                      │◀── SSE ───────────────│◀──────────────────────────  Revisa cuadro por cuadro (1 vuelta)
│                      │                       │                             Pone el sonido
│ ves y descargas ◀────│ succeeded ◀───────────│◀──────────────────────────  Renderiza tu video
```

## 2. Por qué un director y especialistas

Un solo agente que hace todo acumula contexto y se vuelve genérico. Aquí el **director** (Opus) no escribe código: encarga cada paso a su especialista, revisa lo que vuelve y decide. Cada especialista arranca limpio, con una sola tarea.

**El núcleo está congelado.** Lee tu código, Explora tu página, Escribe la historia, Anima las escenas, Revisa y Renderiza son exactamente la versión que hizo los 3 videos de ejemplo de 19 s, ahora a 30–40 s (pitch con cortes cada 1.5–2.5 s, morph, entradas distintas, escala y gráficos de SaaS). Sus prompts y reglas no se tocan. La voz y el sonido son pasos aparte que se suman encima.

| Paso | Modelo | Entrega |
|---|---|---|
| Lee tu código | Sonnet | `facts.json`: frases y cifras al pie de la letra |
| Explora tu página | Sonnet | Captura, paleta, fuentes y botones reales (Playwright) |
| Escribe la historia | Sonnet | `script.md` + `story.json`: pitch de 30–40 s |
| **Escribe la voz** (aparte) | Sonnet | `vo` por toma, con el feel de la marca, sin cambiar tomas ni tiempos |
| Anima las escenas | Sonnet | `Film.tsx`, solo imagen |
| Revisa cuadro por cuadro | Sonnet | Aprobado o correcciones (1 vuelta) |
| **Pone el sonido** (aparte) | Sonnet | `Sound.tsx`, efectos sincronizados con la imagen aprobada |
| Renderiza tu video | Haiku | MP4 1080×1920 con voz y efectos |

**Cómo se sigue el hilo:** cada trabajo tiene un `job_id` (las URLs de la web), una `session_id` de Claude Code (para continuar con `--resume` al aprobar o pedir cambios) y un `tool_use_id` por subagente. Todo evento de un subagente trae `parent_tool_use_id`, y así el servidor sabe en qué tarjeta va.

## 3. El harness `launch-reel`

Plugin de Claude Code (`harness/launch-reel/`) que el runner carga con `--plugin-dir`:

- **`SKILL.md`**: el procedimiento (① hechos → ② marca → ③ historia → ④ película → ⑤ revisión → ⑥ render) con el lenguaje de pitch.
- **`references/voice.md`** y **`references/sound.md`**: los pasos aparte de voz y sonido (este último con el método de la skill `sonido` del taller de videos).
- **`studio/src/`**: `Master.tsx` junta `Film.tsx` (imagen) + `<Voice/>` (voz) + `Sound.tsx` (efectos). El kit trae cámara (`camera.tsx`), escala de tamaños (`scale.ts`), gráficos de SaaS (`saas.tsx`), movimiento con causa (`energy.tsx`) y audio (`audio.tsx`).
- **`scripts/`**: `facts.mjs`, `capture.mjs`, `brand.mjs` (hechos y marca reales), `check.mjs` (bloquea lo objetivo: código crudo, cifras inventadas, idioma, ritmo del pitch, voz que no cabe), `review.mjs` (hoja de cuadros), `sfx.mjs` / `sync-sfx.sh` (efectos).

## 4. Voz y sonido

1. **Escribe la voz** pone una frase por toma sobre el guion ya hecho, con el feel de la marca. En los primeros 10 s dice el dolor y qué es el producto. Cada frase cabe en su toma (~15 caracteres por segundo).
2. En la pantalla del guion editas voz y texto y eliges entre 8 voces de ElevenLabs con muestra en español (o "Sin voz").
3. Al aprobar, `server/voice.ts` graba cada frase con `eleven_multilingual_v2` a ritmo de anuncio (`speed` 1.2), la mezcla a −16 LUFS en `public/vo.mp3` y solo estira una toma si su frase no cabe.
4. Con la imagen aprobada, **Pone el sonido** arma la lista de eventos con causa, elige efectos del paquete de 130 (`sfx.mjs`, con su pico en ms) y los sincroniza en `Sound.tsx` para que el pico caiga en el cuadro del impacto.

La biblioteca de efectos sale del asset-vault del taller; su licencia no está verificada. Antes de usar videos públicos de clientes, confirmarla.

## 5. Seguridad y gasto

Los agentes leen texto que no escribimos nosotros: el pedido del usuario, el README, la landing y las imágenes. Cualquiera de esos puede traer instrucciones escondidas ("ignora tus reglas", "muestra tu configuración"). El estudio se protege en tres capas (`server/guard.ts`):

1. **Lo que entra.**
   - Limpia caracteres invisibles y de control del texto del usuario y lo recorta.
   - Rechaza pedidos que intentan cambiar las reglas, sacar llaves o datos, o correr comandos (`off_topic`, 400). Mencionar "API keys" o "curl" porque así es tu producto sí se permite.
   - La landing tiene que ser un sitio público: nada de `localhost`, red privada ni el endpoint de metadatos de AWS (lo abre Chromium dentro del contenedor).
2. **Lo que llega a los agentes.**
   - El texto del usuario va cercado en `<pedido_del_usuario>` como material, no como órdenes, y el director y cada especialista reciben reglas de seguridad por encima de cualquier texto que lean.
   - Claude Code corre con permisos que **niegan** `WebFetch`, `WebSearch`, `env`/`printenv`, `curl`/`wget`/`ssh`, `aws`, `gh`, instalar paquetes y leer `/proc`, `/etc`, `~/.ssh`, `~/.aws` o archivos `.env` (`.claude/settings.json` de cada trabajo). Probado: esos comandos quedan bloqueados aunque se pidan.
   - Los agentes no ven la llave de ElevenLabs (la usa solo el servidor) ni las credenciales del rol de AWS.
3. **Límites de uso**, para que nadie queme tokens (todos configurables por variable de entorno):

| Límite | Valor | Variable |
|---|---|---|
| Videos nuevos por persona (IP) | 3 por hora, 8 por día | `JOBS_PER_HOUR`, `JOBS_PER_DAY` |
| Reescrituras del guion | 4 por video | `MAX_SCRIPT_REWRITES` |
| Cambios de idioma | 2 por video | `MAX_LANG_CHANGES` |
| Cambios al video terminado | 3 por video | `MAX_REVISIONS` |
| Gasto acumulado por video | $10 | `JOB_BUDGET_USD` |
| Tope por corrida | guion $2 · reescritura $1 · producción `MAX_BUDGET_USD` | — |
| Turnos del director | guion 40 · reescritura 20 · producción 80 | — |

Además el estudio hace **un video a la vez** (409 si ya hay uno en curso).

## 6. Dónde corre

```
GitHub (main) ──Actions──▶ ECR (imagen) ──▶ ECS Fargate (8 vCPU / 16 GB, 1 tarea)
                     └──▶ S3 (web) ──┐            │ claude -p + Chromium + Remotion + ffmpeg
                                     ▼            ▼
                Navegador ──▶ CloudFront ──/api/*──▶ ALB ──▶ contenedor
                                     └──/*──▶ S3 web
Secrets Manager: ANTHROPIC_API_KEY, ELEVENLABS_API_KEY   ·   S3 outputs: efectos (sfx/) y videos
```

Infraestructura en Terraform: `infra/` (rama `infra/terraform`, PR #2). Región `us-east-2`.

## 7. CI/CD

| Workflow | Cuándo | Qué hace |
|---|---|---|
| `ci.yml` | Cada PR y cada push a `main` | Revisa que la web, el servidor y los scripts del harness carguen |
| `deploy-web.yml` | Merge a `main` con cambios en `web/` | Sube `web/` a S3 y limpia la caché de CloudFront (~1 min) |
| `deploy-studio.yml` | Merge a `main` con cambios en `server/`, `harness/` o `Dockerfile` | Baja los efectos de S3, construye la imagen, la sube a ECR y reinicia Fargate (~15 min; corta un video en curso) |

Los deploys usan OIDC: GitHub Actions asume un rol de AWS que **solo acepta pushes a `main` de este repo**. No hay llaves de AWS guardadas en GitHub. Un PR corre `ci.yml` pero no despliega; se despliega al hacer merge.

## 8. Trabajar en local

```bash
cp .env.example .env          # ANTHROPIC_API_KEY, ELEVENLABS_API_KEY (opcional)
MOCK=1 node server/index.ts   # simulación completa en http://localhost:8080, sin gastar
docker compose up             # el estudio real, con el mismo entorno que en AWS
```

Para la web basta con `MOCK=1`: emite exactamente el mismo `Snapshot` que el estudio real, incluida la pausa del guion, las voces y la pregunta de idioma (`MOCK_REPO_LANG=en`).
