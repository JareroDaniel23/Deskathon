# RESEARCH — Video de lanzamiento para builders (MVP)

**Para:** Luis (pipeline) + JR (web) · **Escrito:** jue 10 dic 2026, ~18:30 CDMX · **Entrega:** sáb 12 dic, 12:00 (objetivo real: 11:00)
**Alcance:** decisiones técnicas para la prueba punta a punta del **viernes en la mañana** (un repo → un clip de 10 s). Aquí no hay código de producción. Los dos benchmarks de abajo son desechables y viven fuera del repo.

---

## TL;DR — las decisiones

| # | Tema | Decisión |
|---|------|----------|
| 1 | Motor de Motion Graphics | **Remotion 4** (React → MP4). Se descarta Manim. Playwright+HTML queda como plan B probado. |
| 1b | Qué genera el LLM (Agente 3) | **Primero plantillas.** El agente genera un **JSON de escenas** validado con schema, y un catálogo de ~7 componentes Remotion hechos a mano lo renderiza. Con eso no hay errores de sintaxis. El modo "el LLM escribe TSX por escena" es *stretch*, va con validación y fallback a plantilla. |
| 2 | Lectura del repo | 3 requests en paralelo y sin clonar: `GET /repos/{o}/{r}` + `GET /repos/{o}/{r}/readme` (raw) + `raw.githubusercontent.com/{o}/{r}/HEAD/package.json`. **Siempre con `GITHUB_TOKEN`.** |
| 2b | Landing | `fetch` + parser HTML (meta/og + h1–h3 + CTAs). Si salen menos de 300 caracteres útiles (SPA), fallback a `r.jina.ai/{url}`. **No usar Readability**: está hecho para artículos, no para landings. |
| 3 | Contrato API | `POST /api/jobs` → `job_id`. Progreso por **SSE** (`/api/jobs/:id/events`), donde **cada evento es el snapshot completo** del job. Fallback de polling a `GET /api/jobs/:id` con la misma forma. MP4 en `GET /api/jobs/:id/video` con soporte de Range. |
| 4 | Métrica | Cada corrida agrega una línea a `runs.jsonl` con ms por etapa, tokens por llamada (incluidos los de *thinking*), costo en USD y fps de render. Go/no-go del viernes: **≤ 2 min y ≤ US$0.10 por clip de 10 s, 3 de 3 corridas OK.** |

---

## 1. Stack de Motion Graphics (Agentes 3 y 4)

### 1.1 Benchmark real en esta máquina (laptop de JR, Windows, Node 24)

Clip idéntico en ambos stacks: 1080×1920, 30 fps, 10 s (300 frames), 4 escenas con animación de entrada, gradientes y subtítulos quemados palabra por palabra. Los frames salieron visualmente idénticos.

| Stack | Instalación (1ª vez) | Render 10 s, frío | Render 10 s, caliente | MP4 |
|---|---|---|---|---|
| **Remotion 4.0.549** (CLI, concurrencia por defecto) | `npm i` 36 s + Chrome Headless Shell 131 MB, 39 s | **29.8 s** (incluye bundle) | **25.9 s** | 655 KB |
| **Playwright + HTML/CSS + ffmpeg-static**, 1 pestaña | `npm i` + `playwright install chromium` 95 s | — | 28.5 s (23.5 captura + 5.0 encode) | 378 KB |
| **Playwright + HTML/CSS + ffmpeg-static**, 4 pestañas | ídem | — | **20.2 s** (15.6 + 4.6) | 378 KB |
| **Manim CE** | No medido: en esta máquina no hay Python ni ffmpeg (ver 1.3) | — | — | — |

Código del benchmark (desechable): [Clip.tsx](file:///C:/Users/djare/.gemini/antigravity/brain/fb892d42-7106-4dba-874d-6796592e40e9/scratch/bench-remotion/src/Clip.tsx), [clip.html](file:///C:/Users/djare/.gemini/antigravity/brain/fb892d42-7106-4dba-874d-6796592e40e9/scratch/bench-html/clip.html), [render.mjs](file:///C:/Users/djare/.gemini/antigravity/brain/fb892d42-7106-4dba-874d-6796592e40e9/scratch/bench-html/render.mjs).

**Lectura:** en velocidad empatan (~2–3× tiempo real). Si el render escala lineal, un video de 45 s debería tardar **~1.5–2 min** con cualquiera de los dos. La velocidad no decide; deciden la robustez del código generado y lo que trae cada stack sin trabajo extra.

### 1.2 Comparativa con las prioridades del equipo

| Criterio | Remotion | Playwright + HTML/Tailwind + FFmpeg | Manim |
|---|---|---|---|
| **(a) LLM sin errores** | Medio si el LLM escribe TSX libre. Los fallos son *duros* (pantalla de error): imports faltantes, `interpolate` con `inputRange` no creciente (el error clásico de los LLM), hooks fuera de componente. Mitigación: skills/system prompt oficiales de Remotion y el template oficial *prompt-to-motion-graphics*, que es casi el mismo problema que el nuestro. **Con JSON + plantillas: ~0 errores.** | **El mejor para código libre.** Los LLM dominan HTML/CSS y los fallos son *suaves*: texto desbordado en vez de crash. Problema: solo es determinista si las animaciones son CSS/WAAPI (las pausamos y buscamos con `document.getAnimations()`). Si el LLM usa `setTimeout`, rAF o GSAP, el video sale mal. Tailwind por CDN genera estilos con JS en runtime y es riesgo de frames sin estilo. | **El peor.** Confunde ManimGL con ManimCE (`AttributeError`), es imperativo y con estado, y LaTeX/Pango dan problemas en Windows. |
| **(b) Velocidad 10 s** | 26–30 s (medido) | 20–28 s (medido) | Cairo es lento a 1080×1920; sin medir |
| **(c) Costo** | US$0 (licencia gratis para equipos de ≤3 personas, uso comercial incluido) | US$0 | US$0 |
| Subtítulos quemados | Componente React por frame; vienen "gratis" | Un div en el DOM; también gratis | Hay que hacerlo en Manim o con el filtro `subtitles` de ffmpeg (requiere libass) |
| Lo que trae sin trabajo extra | **ffmpeg embebido** (aquí no hay ffmpeg instalado), Chrome auto-descargado, `renderMedia({onProgress})` para la barra de progreso, `<Sequence>` por escena, `inputProps` para bundlear una sola vez, **`@remotion/player`** para que JR muestre preview en la web | Nada: hay que escribir y mantener el renderer (~50 líneas, ya probado) | Nada |
| Aspecto "lanzamiento de producto" | ✅ | ✅ | ❌ se ve a "explicador de matemáticas" |

### 1.3 Por qué se descarta Manim
No hay Python ni ffmpeg en la máquina de JR. Tiene dependencias nativas (Cairo, Pango, LaTeX opcional) que en Windows cuestan horas. Los LLM mezclan dos APIs incompatibles (ManimGL/ManimCE). Y su estética no es la de un video de lanzamiento. Las 44 h no alcanzan para eso.

### 1.4 Decisión: Remotion + plantillas primero

```mermaid
flowchart LR
  A2["Agente 2: guion por escenas"] --> A3["Agente 3: director de animación"]
  A3 -->|"VideoSpec JSON (validado con zod)"| V{"¿válido?"}
  V -->|"no: 1 reintento con el error"| A3
  V -->|"sí"| A4["Agente 4: renderMedia(inputProps)"]
  A4 --> MP4["MP4 9:16 + subtítulos"]
  subgraph Catálogo fijo hecho a mano
    C1[hook] --- C2[title_sub] --- C3[steps] --- C4[feature] --- C5[screenshot] --- C6[stat] --- C7[cta]
  end
  A4 -.usa.-> C1
```

**Qué decide el Agente 3** (así el jurado ve que los agentes hacen el trabajo y no es una plantilla tonta): el tipo de escena del catálogo, el preset de animación (`pop`, `slide`, `typewriter`, `zoom`), la paleta a partir del `theme-color` y el `og:image` de la landing, la duración por escena, cómo se parten los subtítulos y qué imagen usar (og:image o capturas del README). Todo dentro de los límites del schema.

**Forma propuesta del `VideoSpec`** (ilustrativa, no es código final):

```json
{
  "format": "launch_30",
  "fps": 30, "width": 1080, "height": 1920,
  "theme": { "bg": "#0B1020", "accent": "#7C5CFF", "text": "#FFFFFF", "font": "Inter" },
  "scenes": [
    { "id": "s1", "type": "hook",  "duration_s": 3, "headline": "Tu repo ya es un video", "animation": "pop",
      "caption": "¿Tienes producto pero cero videos?" },
    { "id": "s2", "type": "feature", "duration_s": 6, "headline": "Pega tu GitHub y tu web", "body": "El agente lee tu README", "icon": "🔎",
      "caption": "Pega tu repo y tu página." },
    { "id": "s5", "type": "cta",   "duration_s": 4, "headline": "Pruébalo hoy", "url": "miapp.dev",
      "caption": "Lanza hoy en miapp.dev" }
  ]
}
```

Reglas del schema que evitan los fallos visuales: `headline` ≤ 40 caracteres, `body` ≤ 90, `caption` ≤ 80. La suma de `duration_s` tiene que caer en el rango del formato (10 s en la prueba; 30–45 s en los finales). La escena 1 siempre es `hook` y dura ≤ 3 s. El tamaño del texto se ajusta con `fitText` de `@remotion/layout-utils`. El tiempo de cada palabra del subtítulo se calcula lineal sobre la duración de la escena (sin voz no hace falta alinear audio).

**Por qué Remotion y no HTML con plantillas:** con plantillas, la ventaja de HTML (que el LLM se equivoca menos) desaparece, porque el LLM ya no escribe código. Remotion queda con ffmpeg embebido, `onProgress` para la UI, `@remotion/player` para la web de JR y **bundle una sola vez** al arrancar el servidor: después cada job es `selectComposition` + `renderMedia({ inputProps: spec })` sin re-bundlear.

**Stretch (solo si el viernes en la tarde sobra tiempo): "modo código".** Escena `type: "custom"` con `tsx` escrito por el LLM, usando el system prompt de las Remotion skills. Pasa por tres filtros: (1) `esbuild.transform` para validar sintaxis, (2) `renderStill` de un frame intermedio para atrapar errores de runtime, (3) un reintento con el error y, si vuelve a fallar, **fallback a la escena de plantilla equivalente**. Así el video nunca truena. Cuesta re-bundlear por job (+5–10 s, a medir).

**Plan B (si Remotion se atora en la máquina de Luis):** el renderer HTML del benchmark. Ya está probado en 20 s con 4 pestañas. Hay que usar `ffmpeg-static` (no depende de ffmpeg del sistema) y CSS local, no Tailwind por CDN.

---

## 2. Lectura rápida del repo y la landing (Agente 1)

### 2.1 Repo: 3 requests en paralelo y sin clonar (probado en vivo)

| Request | Para qué | Notas verificadas |
|---|---|---|
| `GET https://api.github.com/repos/{o}/{r}` | `description`, `topics`, `homepage`, `stargazers_count`, `language`, `default_branch`, `license` | ~0.5 s. **`homepage` sirve de landing si el usuario no la pega.** |
| `GET https://api.github.com/repos/{o}/{r}/readme` con `Accept: application/vnd.github.raw+json` | README crudo, sin importar el nombre (`README.md`, `readme.rst`…) ni la rama | ~0.17 s. Muchos README **empiezan con HTML** (`<p align=center><picture>…`), hay que limpiarlos. |
| `GET https://raw.githubusercontent.com/{o}/{r}/HEAD/package.json` | `name`, `description`, `keywords`, nombres de `dependencies` (para inferir el stack) | `HEAD` resuelve la rama por defecto (sirvió con `main` y con `canary`). No consume cuota de la API. **En monorepos sirve de poco** (Remotion → `remotion-monorepo`, sin descripción; Next.js → 0 deps). Es opcional y un 404 no es error. |

> [!WARNING]
> **Sin token la cuota es de 60 requests por hora por IP** (confirmado con el header `x-ratelimit-limit: 60`). En el WiFi del evento o con una IP compartida se acaba rápido. Hay que crear hoy un *fine-grained PAT* de solo lectura para repos públicos y mandarlo como `Authorization: Bearer $GITHUB_TOKEN` (5,000/h). Cada corrida gasta 2 requests de API.

Limpieza del README antes del LLM: quitar HTML y badges (`![…](shields.io…)`), colapsar bloques de código largos (≤ 8 líneas), conservar encabezados y primeros párrafos, cortar a **~6,000 caracteres**. Guardar las URLs de imágenes del README resueltas a `raw.githubusercontent.com/{o}/{r}/HEAD/<ruta>` como candidatas para la escena `screenshot`.

### 2.2 Landing: texto limpio + datos de marca

1. **`fetch` directo** (User-Agent de navegador, timeout de 8 s, máximo ~2 MB) y parsear con un parser HTML real (cheerio o linkedom), **no con regex**. En la prueba, una regex de `<title>` sacó "ChatGPT" de remotion.dev, porque había un `<title>` anidado.
   - Se extrae: `og:title`, `meta description` / `og:description`, `og:image`, `theme-color`, h1–h3, texto de botones/CTAs y `p`/`li` del `main`.
   - Se quitan `nav`, `header`, `footer`, `script`, `style` y `svg`. Sin esto el texto sale lleno de "Skip to content / Docs / Products…" (visto en vivo).
2. **Si quedan menos de ~300 caracteres útiles** (SPA con `<div id="root">`), usar el fallback `GET https://r.jina.ai/{landing_url}`: renderiza JS y devuelve markdown limpio. Medido: **0.4–0.5 s**. El nivel gratis sin key da 20 req/min; con una key gratuita, 500 req/min.
3. **Si la landing tiene un muro anti-bot o falla:** no se intenta saltarlo. Se sigue solo con el repo y se marca `landing_status: "skipped"` en el progreso.

**Salida del Agente 1 → Agente 2** (`ResearchBrief`, ≤ ~2k tokens): `product_name`, `one_liner`, `audience`, `problem`, `3 key_features`, `how_to_use_steps` (para Tutorial), `cta_url`, `brand {accent, bg, logo/og_image}`, `evidence` (frases citadas del README y la landing, para que el guion no invente).

---

## 3. Contrato API Backend (Luis) ↔ Frontend (JR)

**Principio:** una sola forma de datos, el `JobSnapshot`. La devuelven el `GET`, cada evento SSE y el polling. JR arma la UI contra un mock desde el viernes temprano, sin esperar el pipeline.

### 3.1 Crear job

```http
POST /api/jobs
Content-Type: application/json

{ "repo_url": "https://github.com/luis/miapp",
  "landing_url": "https://miapp.dev",
  "format": "launch_30",
  "duration_s": 10 }
```

- `format`: `"launch_30" | "demo" | "tutorial" | "auto"`. Con `auto`, el Agente 2 elige y lo reporta en `artifacts.format_chosen`.
- `landing_url`: opcional; si falta se usa `homepage` del repo.
- `duration_s`: opcional, **solo para la prueba de 10 s**; en producción lo fija el formato.
- Respuestas:
  - `202 { "job_id": "j_8f3k", "events_url": "/api/jobs/j_8f3k/events", "status_url": "/api/jobs/j_8f3k" }`
  - `400 { "error": { "code": "INVALID_REPO_URL", "field": "repo_url", "message": "Pega un enlace de GitHub público" } }`
  - `409` si ya hay un job corriendo (el plan dice un video a la vez; la cola es de 1).

### 3.2 `JobSnapshot` (la forma única)

```json
{
  "job_id": "j_8f3k",
  "status": "running",
  "stage": "script",
  "progress": 0.42,
  "stages": [
    { "id": "research", "label": "Investigando tu producto", "status": "done",    "ms": 4120 },
    { "id": "script",   "label": "Escribiendo el guion",     "status": "running", "ms": null },
    { "id": "animate",  "label": "Animando escenas",         "status": "pending", "ms": null },
    { "id": "render",   "label": "Renderizando tu video",    "status": "pending", "ms": null, "frames": null }
  ],
  "log": [
    { "t": 1.2, "stage": "research", "msg": "Leí tu README: \"MiApp convierte notas en tareas\"" },
    { "t": 3.9, "stage": "research", "msg": "Tu página dice que es para freelancers" }
  ],
  "artifacts": {
    "pitch": "MiApp convierte tus notas en tareas en 1 clic",
    "format_chosen": "launch_30",
    "scenes": [ { "id": "s1", "headline": "Tus notas ya son tareas" } ]
  },
  "result": null,
  "error": null,
  "metrics": { "elapsed_ms": 9800, "cost_usd": 0.004, "tokens_in": 9100, "tokens_out": 1300 }
}
```

- `status`: `queued | running | succeeded | failed`. El `status` de cada etapa: `pending | running | done | failed | skipped`.
- `progress` global con pesos fijos: research 0.15, script 0.20, animate 0.15, render 0.50 (este último se llena con `onProgress` de Remotion).
- `log` guarda las últimas ~20 líneas **en lenguaje de consumidor**. Esto es lo que hace visible el reparto de agentes para el jurado (25 pts) y para el video de 2 min.
- Cuando termina: `"result": { "video_url": "/api/jobs/j_8f3k/video", "download_url": "/api/jobs/j_8f3k/video?download=1", "duration_s": 10, "width": 1080, "height": 1920 }`.
- Cuando falla: `"error": { "stage": "research", "code": "REPO_NOT_FOUND", "message": "No encontramos ese repo. ¿Es público?" }`.

### 3.3 Progreso en tiempo real: SSE, con polling de respaldo

`GET /api/jobs/:id/events` → `Content-Type: text/event-stream`.

- Al conectar se envía el snapshot actual. Después se envía **el snapshot completo en cada cambio**, con `id:` incremental. Pesa menos de 2 KB, así que no conviene mandar deltas: así el cliente es `es.onmessage = e => setJob(JSON.parse(e.data))`, sin bugs de orden ni de reconexión.
- Eventos con nombre: `event: done` y `event: error` para que el cliente cierre `EventSource`. Mandar `: ping` cada 15 s.
- Headers: `Cache-Control: no-cache`, `Connection: keep-alive`, `X-Accel-Buffering: no`, y llamar `flushHeaders()`. **Sin compresión en esa ruta**: el middleware de gzip bufferiza el SSE y la UI se "congela".
- **Por qué SSE y no WebSocket:** el flujo es de un solo sentido (servidor → cliente), `EventSource` es nativo y se reconecta solo, y no necesita librería.
- **Fallback:** si algo raro pasa con SSE (proxy, túnel, deploy), JR cambia a polling cada 1.5 s contra `GET /api/jobs/:id`. Misma forma, se cambia en 5 minutos.
- **Mismo origen:** el front debe pedir por proxy (Vite `server.proxy` o rewrites de Next) para evitar CORS. `EventSource` no permite headers custom, cosa que no importa porque no hay login.

### 3.4 Entrega del MP4

`GET /api/jobs/:id/video` → `video/mp4` con **soporte de `Range`** (`res.sendFile` / `express.static` ya lo traen). Sin esto, el `<video>` no hace seek y Safari no lo reproduce. `?download=1` agrega `Content-Disposition: attachment; filename="lanzamiento-miapp.mp4"`. Render con `-movflags +faststart` (Remotion lo hace por defecto para MP4) para que empiece a reproducir antes de descargarse completo.

### 3.5 Lo que JR muestra (20 pts "para el consumidor")
Dos inputs, tres botones de formato con ejemplo visual (no un dropdown), y un botón **"Crear mi video"**. Abajo, 4 tarjetas de etapa que se encienden en orden, con las líneas de `log` apareciendo y la barra de render. Al final, `<video>` vertical y el botón **"Descargar"**. Nada de jerga: ni "job", ni "pipeline", ni "SSE".

### 3.6 Dónde corre
**En la laptop de Luis (localhost) para grabar la demo**, que puede ser pregrabada según el plan. **No usar serverless (Vercel/Netlify Functions) para el render**, porque Chrome + ffmpeg rebasan los límites de tamaño y tiempo. Si hace falta una URL pública: una VM o Railway/Fly con Docker y `npx remotion browser ensure` en el build.

---

## 4. Riesgos críticos para la prueba del viernes (clip de 10 s punta a punta)

| # | Riesgo | Probabilidad / impacto | Antídoto concreto |
|---|---|---|---|
| R1 | **El repo vive en OneDrive** (`OneDrive\Documentos\Deskathon`). `node_modules` sincronizado: instalaciones lentas, `EPERM` por bloqueos de archivos, watchers locos. | Alta / Alto | Crear el repo nuevo en `C:\dev\deskathon` (ruta ASCII, sin espacios ni acentos) y no dentro de OneDrive. |
| R2 | **Render dentro de un sandbox o de un agente de código:** en el sandbox de este agente, el ffmpeg embebido de Remotion falló (sin permiso de escritura en `%TEMP%` y luego crash `0xC0000005`). En una terminal normal funcionó a la primera. | Media / Alto | Correr el backend desde una terminal normal. Si algo truena con `EPIPE`/`FFmpeg quit`, revisar permisos de `%TEMP%` y el antivirus antes de culpar a Remotion. |
| R3 | **Descargas de la primera vez en el WiFi del evento:** Chrome Headless Shell (131 MB) y paquetes npm. | Media / Alto | Correr `npm i` + `npx remotion browser ensure` **hoy en la noche** en la máquina que va a renderizar. |
| R4 | **El LLM devuelve un JSON roto o fuera de schema.** | Alta / Medio | Salida estructurada (JSON schema del proveedor) + `zod.safeParse` + 1 reintento con el error. Si falla dos veces, usar un **spec de respaldo fijo** armado con el `ResearchBrief`. El video nunca se cae. |
| R5 | **Latencia del LLM por *thinking*:** los modelos *flash* actuales traen el razonamiento encendido por defecto (p. ej. `gemini-3.8-flash` en nivel *medium*). Eso suma segundos y los tokens de *thinking* se cobran como salida. | Alta / Medio | Bajar el nivel de *thinking* en los Agentes 1 y 3; dejar más solo en el 2 (guion). Medirlo (ver 4.1). |
| R6 | **Cuota de GitHub (60/h)** en IP compartida. | Media / Alto | `GITHUB_TOKEN` (2.1). |
| R7 | **Landing SPA vacía o con anti-bot.** | Media / Bajo | Fallback a Jina; si no, solo repo (2.2). Para la demo, usar el repo y la landing propios. |
| R8 | **Texto que se sale del cuadro 1080×1920** (títulos largos, idiomas). | Alta / Medio | Límites de caracteres en el schema + `fitText` + zonas seguras (márgenes de ~120 px arriba y ~260 px abajo, donde va la UI de TikTok/Reels). |
| R9 | **Fuentes distintas entre máquinas** (Arial en Windows ≠ servidor Linux). | Media / Bajo | Fuente local (`.woff2` en `public/`) cargada con `@remotion/fonts` / `staticFile`, nada de Google Fonts por red durante el render. |
| R10 | **El render escala con la duración:** 10 s = 26 s, así que 45 s ≈ 1.5–2 min (estimado). | Segura / Medio | Bundle una sola vez al arrancar. Si hace falta, `--concurrency` ajustado (`npx remotion benchmark`) o render de prueba a 720×1280. |
| R11 | **Video mudo = se siente pobre.** | — / Bajo | Opcional y barato: una pista de música libre de derechos fija (`<Audio>`), con licencia verificada. No es voz en off, no rompe el plan. |

### 4.1 Cómo medir tiempo y costo por corrida

**Instrumentación mínima** (vale la pena hacerla desde la primera corrida, no después):

1. **Tiempo por etapa:** `performance.now()` al entrar y salir de cada agente → `stages[].ms` en el snapshot.
2. **Por cada llamada al LLM** se registra: `agent`, `model`, `latency_ms`, `tokens_in`, `tokens_out`, `tokens_thinking`, `retries`. Todos los proveedores lo devuelven en la respuesta. En Gemini `generateContent`: `usage_metadata.prompt_token_count / candidates_token_count / thoughts_token_count`; en la Interactions API: `usage.total_input_tokens / total_output_tokens / total_thought_tokens`.
3. **Costo:**
   $$\text{costo} = \frac{\text{in} \cdot P_{in} + (\text{out} + \text{thinking}) \cdot P_{out}}{10^6}$$
   con una tabla de precios en config. **Ejemplo verificado en la documentación oficial:** `gemini-3.8-flash` cuesta US\$0.75 por 1M de entrada y US\$3.75 por 1M de salida (precio introductorio hasta el 31 dic 2026; en 2027 se duplica).
4. **Render:** `renderMedia({ onProgress })` → frames y tiempo de render, de donde sale `render_fps = frames / segundos`.
5. **Una línea por corrida en `runs.jsonl`:**
   ```json
   {"run_id":"r07","ts":"2026-12-11T09:40:00-06:00","repo":"luis/miapp","format":"launch_30","video_s":10,
    "ms":{"research":4100,"script":7800,"animate":5200,"render":26000,"total":43100},
    "llm":[{"agent":"research","model":"gemini-3.8-flash","in":8200,"out":900,"think":1200,"ms":3900}],
    "cost_usd":0.031,"render_fps":11.5,"retries":0,"ok":true}
   ```

**Estimación previa** (hay que confirmarla con `runs.jsonl`). Entrada ≈ 8k (A1) + 3k (A2) + 4k (A3) + **5k** de reintentos/catálogo ≈ 20k tokens. Salida + thinking ≈ 10–20k. Con los precios de arriba: **≈ US\$0.05–0.09 por video**. Es entre 200 y 600 veces menos que los US\$20–30 que se habían estimado. El riesgo no es el costo, es no medirlo.

### 4.2 Go / no-go del viernes en la mañana

| Criterio | Meta |
|---|---|
| Punta a punta (repo propio → MP4 de 10 s, 9:16, con subtítulos) | **3 de 3 corridas OK** |
| Tiempo total por corrida (10 s de video) | **≤ 2 min** (estimado: ~45–60 s) |
| Costo por corrida | **≤ US\$0.10** |
| Repo ajeno (uno público cualquiera) | 1 corrida OK, aunque la landing salga `skipped` |
| UI de JR mostrando las 4 etapas con mock → con backend real | ✅ antes del mediodía |

Si se cumple, en la tarde se escala a 30–45 s y a los 3 formatos. Si el tiempo sale alto, se cambia el modelo o se baja el *thinking*, no el producto.

### 4.3 Checklist para hoy en la noche (15 min, sin codear)
- [ ] Crear el repo público nuevo en `C:\dev\deskathon` (fuera de OneDrive).
- [ ] Crear el `GITHUB_TOKEN` (fine-grained, solo lectura de repos públicos) y la API key del LLM; guardarlos en `.env` y agregar `.env` a `.gitignore`.
- [ ] Elegir el repo y la landing de origen para la demo (propios).
- [ ] En la máquina de render: `npm i remotion @remotion/cli @remotion/renderer @remotion/bundler` + `npx remotion browser ensure`.
- [ ] JR: arrancar la UI contra el `JobSnapshot` mock de la sección 3.2.
