# CONTRACTS — Orquestación, agentes y API

> Versión 2 (11 dic). Reemplaza el plan original de 4 agentes fijos con plantillas y `VideoSpec` en Zod.
> Lo que corre hoy es un **director Opus que delega en 8 especialistas** sobre el harness `launch-reel`,
> con una pausa para que el usuario apruebe el guion y elija la voz. Detalle en `docs/COMO-FUNCIONA.md`.

## 1. Orquestación

- **Servidor Node 22 / TypeScript** (`server/`), sin frameworks: HTTP + SSE + un runner que lanza `claude -p` (Claude Code) por trabajo.
- **Un video a la vez.** Estado en memoria (`Map<string, Job>`); un segundo `POST /api/jobs` mientras hay uno activo responde `409`.
- **Dos fases por trabajo**, cada una es una corrida de Claude Code en la carpeta del trabajo (`jobs/<id>/`):
  1. `plan`: investigar + escribir la historia. Termina en `awaiting_approval`.
  2. `produce`: (voz) + animar + juzgar + renderizar. Termina en `succeeded` o `failed`.
  La fase 2 continúa la sesión de la fase 1 con `--resume <session_id>`, así el director no pierde contexto.
- El runner lee el `stream-json` de Claude Code, arma el `Snapshot` (etapas, agentes, log, artefactos, métricas) y lo emite completo por SSE en cada cambio.

## 2. Agentes

| Agente | Etiqueta en la web | Modelo (env) | Qué entrega |
|---|---|---|---|
| Director | — | `ORCHESTRATOR_MODEL` = opus | Decide formato, delega, pide correcciones, aprueba el render |
| `repo` | Lee tu código | `WORK_MODEL` = sonnet | `facts.json`: frases y cifras copiadas al pie de la letra del repo |
| `landing` | Explora tu página | sonnet | Captura con Playwright, paleta y fuentes reales del CSS (`brand.json`) |
| `guion` | Escribe la historia | sonnet | `script.md` + `story.json`: pitch de 30–40 s con tomas y texto en pantalla |
| `voz` | Escribe la voz | sonnet | `vo` por toma sobre el guion, con el feel de la marca (no cambia tomas ni tiempos) |
| `animador` | Anima las escenas | sonnet | `src/Film.tsx` (Remotion), solo la imagen |
| `revisor` | Revisa cuadro por cuadro | sonnet | Veredicto sobre la hoja de cuadros; 1 vuelta de corrección |
| `sonido` | Pone el sonido | sonnet | `src/Sound.tsx`: efectos sincronizados con la imagen ya aprobada |
| `render` | Renderiza tu video | `LIGHT_MODEL` = haiku | MP4 1080×1920 con audio, verificado con `ffprobe` |

`repo` y `landing` corren en paralelo. El núcleo (`repo`, `landing`, `guion`, `animador`, `revisor`, `render`) está congelado en la versión de los videos de ejemplo de 19 s; `voz` y `sonido` son pasos aparte que se suman encima. Todo lo que hace un subagente llega con `parent_tool_use_id` = el id de su llamada `Agent`; así cada acción cae en su tarjeta.

## 3. Voz y sonido

- **Voz en off (ElevenLabs).** Al aprobar el guion con `voice_id`, el servidor graba una frase por escena (`server/voice.ts`), las mezcla en `public/vo.mp3`, solo estira una escena si su frase no cabe, y escribe `src/vo.json`.
- **Efectos de sonido.** 130 efectos curados del taller (whoosh, golpes, risers, clics, pops, glitch, obturador, teléfono) normalizados a −20 LUFS, en `s3://…-outputs-…/sfx/`. Viajan dentro de la imagen; el subagente `sonido` los elige con `sfx.mjs` y los sincroniza en `src/Sound.tsx` cuando la imagen ya está aprobada.
- **Idioma.** Español por defecto. Si el repo está en inglés (`repo_lang`), la web pregunta en qué idioma va el video.

## 4. HTTP y SSE (servidor ↔ web)

Errores siempre como `{ "error": { "code": "string", "field"?: "string", "message": "string" } }`.
Códigos de protección: `off_topic` (400, el texto intenta cambiar las reglas o pedir algo que no es el video), `invalid_landing` (400, la página no es un sitio público), `rate_limited` (429, demasiados videos por hora o por día), `limit_reached` (429, el video llegó a su límite de cambios o de gasto). Detalle en `docs/COMO-FUNCIONA.md` § Seguridad y gasto.

### `GET /api/health`
`{ "ok": true, "mock": false, "busy": false }`

### `GET /api/preview?repo=owner/name[&landing=url]`
Reconoce el producto al pegar el repo, sin gastar en modelos: `{ name, description, avatar, homepage, image, theme_color, commits, first_commit, … }`.

### `GET /api/voices`
`{ "enabled": true, "voices": [{ "voice_id", "name", "description", "preview_url" }] }`. Si la llave de ElevenLabs no puede listar voces, usa el catálogo de `server/voices-catalog.ts` con muestras en `web/voices/`.

### `POST /api/jobs`
- **Body** (JSON o multipart): `{ repo_url, landing_url?, prompt?, format?: "auto" | "dia" | "codigo" | "publico", lang?: "es" | "en", images?: File[] (≤6, ≤25 MB) }`
- **202:** `{ job_id, events_url, status_url }` · **400** campo inválido · **409** ya hay un video en curso · **413** imágenes muy pesadas.

### `GET /api/jobs/:id` y `GET /api/jobs/:id/events` (SSE)
Los dos devuelven el mismo `Snapshot` completo:

```jsonc
{
  "job_id": "j_8f3k2a",
  "status": "queued | running | awaiting_approval | succeeded | failed",
  "phase": "plan | produce",
  "format": "auto", "format_resolved": "dia",
  "stage": "research | script | animate | render",
  "progress": 0.42,
  "stages": [{ "id": "research", "label": "Investigando tu producto", "status": "done", "ms": 4120 }],
  "brief": { "repo": "owner/name", "landing_url": null, "prompt": null, "images": 0 },
  "agents": [{
    "id": "toolu_…", "type": "landing", "label": "Explora tu página", "stage": "research",
    "task": "…", "status": "running", "started_ms": 1200, "ms": null,
    "msg": "Fotografía tu página", "tools": [{ "id": "…", "name": "Bash", "title": "Toma tus colores", "status": "done" }],
    "summary": null
  }],
  "log": [{ "t": 1.2, "stage": "research", "agent": "landing", "msg": "…" }],
  "artifacts": {
    "lang": "es", "repo_lang": "en", "idea": "…",
    "scenes": [{ "id": "s1", "headline": "7 llamadas perdidas", "vo": "Estás a medio corte…", "beat": "gancho", "from": 0, "dur": 5.2 }],
    "capture_url": "/api/jobs/j_8f3k2a/files/…", "sheet_url": "…", "palette": [{ "name": "accent", "value": "#c8f135" }]
  },
  "result": { "video_url": "/api/jobs/j_8f3k2a/video", "download_url": "…?download=1", "duration_s": 34.2, "width": 1080, "height": 1920 },
  "error": null,
  "metrics": { "elapsed_ms": 412000, "cost_usd": 2.31, "tokens_in": 314000, "tokens_out": 6300 }
}
```
SSE: `onmessage` con el snapshot, `event: done`, `event: error`, `: ping` cada 15 s. Sin compresión en esta ruta.

### `POST /api/jobs/:id/script` · solo en `awaiting_approval`
`{ "message": "Que el gancho sea más directo" }` → el guionista reescribe la historia. **202.**

### `POST /api/jobs/:id/lang` · solo en `awaiting_approval`
`{ "lang": "es" | "en" }` → reescribe voz y textos en ese idioma. **202.**

### `POST /api/jobs/:id/approve` · solo en `awaiting_approval`
`{ "scenes": [{ "id", "headline", "vo" }], "voice_id"?: "string" | null }` → aplica las ediciones, graba la voz (si hay `voice_id`) y arranca la fase `produce`. **202.** Errores: `no_voice` (400, voz pedida sin ElevenLabs configurado); si la grabación falla vuelve a `awaiting_approval` con `error.code = "voice_failed"`.

### `POST /api/jobs/:id/revise` · después de `succeeded`
`{ "message": "Más energía en el final" }` → nueva vuelta sobre el mismo proyecto. **202.**

### `GET /api/jobs/:id/video` · `GET /api/jobs/:id/files/<ruta>`
MP4 con `Range` (`?download=1` lo baja como archivo). `files/` sirve capturas, hoja de cuadros y eventos crudos de la carpeta del trabajo (sin salir de ella).

## 5. Variables de entorno

| Variable | Para qué |
|---|---|
| `ANTHROPIC_API_KEY` | Modelos de Claude (o `CLAUDE_CODE_USE_BEDROCK=1` con el rol de la tarea) |
| `ELEVENLABS_API_KEY` | Voz en off. Sin ella el estudio funciona sin voz |
| `GITHUB_TOKEN` | Opcional: leer repos públicos sin topar 60 consultas/hora |
| `ORCHESTRATOR_MODEL` / `WORK_MODEL` / `LIGHT_MODEL` / `JUDGE_MODEL` | opus / sonnet / haiku / opus |
| `MAX_BUDGET_USD` | Tope por corrida de Claude Code |
| `JOBS_PER_HOUR` / `JOBS_PER_DAY` / `MAX_SCRIPT_REWRITES` / `MAX_LANG_CHANGES` / `MAX_REVISIONS` / `JOB_BUDGET_USD` | Límites de uso (3 / 8 / 4 / 2 / 3 / $10) |
| `MOCK=1` | Simulación completa sin gastar (para trabajar la web) |
| `PORT`, `JOBS_DIR`, `OUTPUTS_BUCKET` | Servidor y almacenamiento |

## Agregados (v2.1)
- **Agentes en archivos:** `harness/launch-reel/agents/<id>.md` (frontmatter: modelo, herramientas, skills; cuerpo: plan y `## Tarjeta`). Cada agente termina con `TARJETA` y el servidor la guarda en `agents[].card = [{ok, text}]`.
- **Videos de la app:** `images[]` acepta también `data:video/(mp4|webm|quicktime)` (máx. 2, 30 MB cada uno). El servidor los normaliza a `inputs/clip-N.mp4` (H.264, sin audio, ≤30 s) y saca cuadros `clip-N-K.jpg`; el animador los usa como primeros planos.
- **YouTube:** al terminar, `result.youtube_url` (16:9 1920×1080 con subtítulos quemados) y `result.srt_url` (subtítulos). Llegan unos segundos después de `succeeded`; mientras tanto valen `null`.
- **Retomar:** la web guarda el último `job_id` en `localStorage` (`dk-job`) y ofrece continuarlo al volver.
