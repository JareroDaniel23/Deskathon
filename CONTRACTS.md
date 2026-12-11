# CONTRACTS — Orquestación, Agentes y API

## 1. Arquitectura de Orquestación
- **Orquestador determinista en Node.js/TypeScript** (sin frameworks pesados de agentes).
- Estado en memoria (`Map<string, JobSnapshot>`). Cola de 1 solo job activo a la vez (`409 Conflict` si ya hay uno corriendo).
- Cada transición de etapa actualiza el `JobSnapshot`, registra tiempos (`performance.now()`) y emite el snapshot completo por SSE.

## 2. Pipeline de los 4 Agentes
1. **Agente 1 — Investigador (`research`):**
   - Entrada: `repo_url`, `landing_url?`.
   - Acción: 3 requests en paralelo sin clonar (`GET /repos/{o}/{r}`, `GET /repos/{o}/{r}/readme` raw, `raw.githubusercontent.com/{o}/{r}/HEAD/package.json`) usando `GITHUB_TOKEN`. Limpia HTML/badges del README (máx. ~6,000 chars). Para la landing: `fetch` + parser HTML (`cheerio`/`linkedom`); si hay <300 chars útiles, fallback a `r.jina.ai/{url}`.
   - Salida (`ResearchBrief`): `{ product_name, one_liner, audience, problem, key_features[3], how_to_use_steps, cta_url, brand: { accent, bg, logo_or_og }, evidence[] }`.
2. **Agente 2 — Guionista (`script`):**
   - Entrada: `ResearchBrief`, `format`.
   - Acción: Decide el formato si es `auto` y redacta el guion por escenas con gancho obligatorio en escena 1 (≤ 3 s).
   - Salida: Guion estructurado por escenas.
3. **Agente 3 — Director de Animación (`animate`):**
   - Entrada: Guion + `brand`.
   - Acción: Genera un `VideoSpec` en JSON validado con **Zod**. Elige plantillas del catálogo fijo (~7 tipos: `hook`, `title_sub`, `steps`, `feature`, `screenshot`, `stat`, `cta`), preset de animación (`pop`, `slide`, `typewriter`, `zoom`), paleta y textos cortos (`headline` ≤ 40 chars, `body` ≤ 90, `caption` ≤ 80).
   - Resiliencia: Si Zod falla → 1 reintento con el mensaje de error → si falla, fallback a `VideoSpec` determinista.
4. **Agente 4 — Renderer (`render`):**
   - Entrada: `VideoSpec`.
   - Acción: **Remotion 4** (bundle una sola vez al iniciar el servidor) ejecuta `renderMedia({ inputProps: spec, onProgress })`. Usa fuente local `.woff2` y zonas seguras para 9:16.
   - Salida: Archivo `.mp4` + registro de métricas en `runs.jsonl` (tiempos, tokens incluidos *thinking*, costo USD, `render_fps`).

## 3. Contrato HTTP y SSE (Backend Luis ↔ Frontend JR)

### `POST /api/jobs`
- **Body:** `{ "repo_url": "string", "landing_url"?: "string", "format"?: "launch_30" | "demo" | "tutorial" | "auto", "duration_s"?: number }`
- **202 Accepted:** `{ "job_id": "j_8f3k", "events_url": "/api/jobs/j_8f3k/events", "status_url": "/api/jobs/j_8f3k" }`
- **400 / 409:** `{ "error": { "code": "string", "field"?: "string", "message": "string" } }`

### `GET /api/jobs/:id/events` (SSE) y `GET /api/jobs/:id` (Polling fallback)
Ambos devuelven exactamente el mismo objeto `JobSnapshot` completo en cada actualización:
{
  "job_id": "j_8f3k",
  "status": "queued | running | succeeded | failed",
  "stage": "research | script | animate | render",
  "progress": 0.42,
  "stages": [
    { "id": "research", "label": "Investigando tu producto", "status": "done", "ms": 4120 },
    { "id": "script",   "label": "Escribiendo el guion",     "status": "running", "ms": null },
    { "id": "animate",  "label": "Animando escenas",         "status": "pending", "ms": null },
    { "id": "render",   "label": "Renderizando tu video",    "status": "pending", "ms": null, "frames": null }
  ],
  "log": [
    { "t": 1.2, "stage": "research", "msg": "Leí tu README y encontré el pitch principal" }
  ],
  "artifacts": {
    "pitch": "string",
    "format_chosen": "launch_30",
    "scenes": [{ "id": "s1", "headline": "string" }]
  },
  "result": {
    "video_url": "/api/jobs/j_8f3k/video",
    "download_url": "/api/jobs/j_8f3k/video?download=1",
    "duration_s": 10,
    "width": 1080,
    "height": 1920
  },
  "error": null,
  "metrics": { "elapsed_ms": 9800, "cost_usd": 0.004, "tokens_in": 9100, "tokens_out": 1300 }
}
- **Eventos SSE:** `onmessage` (snapshot), `event: done`, `event: error`, y `: ping` cada 15 s. Sin compresión gzip en esta ruta.

### `GET /api/jobs/:id/video`
- Entrega `video/mp4` con soporte de `Range` (obligatorio para `<video>`).
- `?download=1` añade `Content-Disposition: attachment`.
