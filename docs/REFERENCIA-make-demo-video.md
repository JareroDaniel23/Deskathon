# REFERENCIA — Qué sacamos de `make-demo-video`

**Fuente:** [muchuanhung/make-demo-video](https://github.com/muchuanhung/make-demo-video) v0.3.0 (MIT). Leído el 11 dic 2026 desde la instalación local (`~/.claude/plugins/cache/make-demo-video/make-demo-video/0.3.0`): `docs/architecture.md`, `SKILL.md`, `cuts/fast-tour/cut.md`, `scripts/capture.mjs`, `scripts/render.mjs`, `examples/weather-board/storyboard.json`.

**Para qué es este documento:** sacar las ideas que nos sirven para nuestro pipeline de 4 agentes, no copiar el código. El plan dice que el código empieza de cero; si se copia algo literal, es MIT y hay que poner el aviso de licencia y el crédito.

---

## 1. Qué es, en una línea

Una skill de Claude Code que convierte un repo, una URL o un texto en un video demo (MP4 + GIF). **El video no se graba: se calcula.** Claude escribe un `storyboard.json`, un reproductor HTML dibuja cualquier instante `t`, y un script pide frame por frame `window.seek(t)` → screenshot → ffmpeg.

Es casi el mismo problema que el nuestro y tiene la misma forma de solución que eligieron en `RESEARCH.md` (JSON validado + plantillas hechas a mano), solo que con HTML/Playwright en vez de Remotion.

## 2. Sus 4 pasos = nuestros 4 agentes

| make-demo-video | Qué produce | Nuestro agente | Qué copiar |
|---|---|---|---|
| ① Leer material y elegir **corte** (cut) | `style.json` (colores/fuentes sacados del sitio) + elección de corte, proporción, segundos, escenas | **Agente 1 — Investigador** (+ la decisión de formato del Agente 2) | Sacar la paleta del CSS real del sitio; recomendar formato **con una razón que cite el material** ("sitio de una sola página con 5 funciones → tour rápido") |
| ② Guion | `script.md`: una frase por línea = una escena | **Agente 2 — Guionista** | Las reglas de escritura (sección 5) |
| ③ Storyboard | `storyboard.json` con una **plantilla de toma** por escena + `check.mjs` | **Agente 3 — Director de animación** (`VideoSpec`) | Plantillas de alto nivel + **lint determinista** como filtro (sección 6) |
| ④ Render | `demo.mp4`, `demo.gif`, página de resultado | **Agente 4 — Renderer** | Frame = función pura de `t`; barra de progreso; página de resultado |

## 3. La parte de "scrapear y congelar el HTML": `capture.mjs`

Esto es lo que buscabas. No guarda el HTML: **lo congela como captura de página completa + un archivo de anclas**.

- Abre la URL con Playwright en ancho de teléfono (`--mobile`: 390×693, escala 2x) y toma una **captura de página completa** (`home-full.png`). Las páginas muy largas se cortan en pedazos: Chromium tiene un límite de 16,384 px por captura.
- Al mismo tiempo recorre el DOM y escribe `home-full.json` con las **anclas**: cada texto importante con su posición.
  - Guarda: `h1–h4` y `role=heading`; texto propio ≥ 20 px (frases, nombres); etiquetas en negrita cortas (≥ 13 px y peso ≥ 500); `placeholder` y `aria-label` de inputs y botones; todos los links y botones (los marca `click: true`).
  - Descarta: texto oculto, texto escondido dentro de contenedores con scroll, textos de menos de 2 o más de 60 caracteres, y **números sueltos** (temperaturas, precios, fechas), porque cambian en la siguiente captura.
  - Por cada ancla guarda `{ text, y (0–1 de la altura), box: [x, y, w, h] }`. En textos normales mide el rango del texto y no la caja del bloque, para que el resaltado no se salga.
- `--scheme dark` toma otra captura en modo oscuro para la toma "antes/después", **solo si al comparar las imágenes sí cambió**.
- `--click "Buscar > type:CDMX > Ciudad de México"` hace acciones antes de capturar, empezando cada vez desde la URL para que salga igual siempre.

**Por qué importa:** el storyboard nunca dice "baja 1,240 px". Dice `"to": "Precios"`, y el render busca esa ancla. Si el texto no existe, **falla y muestra las anclas que sí hay**. Así el LLM no inventa posiciones, y cada frase del guion tiene una **prueba visual** en la página real.

**Para nosotros:** el Agente 1 ya hace `fetch` + cheerio de la landing. Hay que agregarle **una captura de página completa en móvil + anclas** con Playwright (ya lo probaron en el benchmark de `RESEARCH.md`). Eso alimenta la escena `screenshot`, y las anclas son las `evidence[]` con coordenadas. Son las mismas "referencias" que el canvas mostraría en vivo.

## 4. Las plantillas de toma (para el formato "Tour rápido", el que usaron)

El LLM no escribe animaciones: elige una toma por frase y llena campos. Las tomas se convierten en escenas de bajo nivel en Node, así que **el mismo storyboard siempre produce el mismo video**.

| Toma | Para qué | Obligatorio | Lo que hace sola |
|---|---|---|---|
| `hook` | Primera frase | `heading` | Fondo de color de acento a pantalla completa; dos líneas que aparecen una por una |
| `intro` | Primera vez que sale el nombre del producto | `heading`, `image` | Fondo oscuro; el teléfono sube desde abajo y baja hasta el ancla `to` |
| `card` | Cada elemento de una lista (función, plan) | `heading` | Zoom hacia la cámara, destello blanco entre tarjetas, colores que se alternan |
| `toggle` | Antes/después (oscuro/claro) | `heading`, `image`, `after` | Corte diagonal de una captura a la otra |
| `feature` | Detalle de una función | `heading`, `image` | La escena anterior se desenfoca, el teléfono entra por la derecha, las etiquetas aparecen una por una |
| `content` | Artículos o listas de contenido | `heading`, `image` | Teléfono a un lado, baja hasta `to` |
| `stat` | Un número real | `heading`, `value` | Cuenta de 0 al valor en 0.9 s, rápido al inicio y lento al final; respeta comas y decimales |
| `cta` | Llamado a la acción | `heading`, `image` | Primer plano del teléfono, baja rápido hasta `to` |
| `outro` | Última frase | `heading` | Se expande en color de acento, nombre + "píldora" con la URL |

Ajustes opcionales por escena: `beats`, `tone` (`base | invert | accent`), `transition` (cut, fade, slide, blur, wipe, push, zoom, flash, iris, pan), `layout` (`right | left | big`), `phoneScale`.

**Encaje con nuestro catálogo** (`hook, title_sub, steps, feature, screenshot, stat, cta`): ya se parecen mucho. Lo que nos falta es el **teléfono que baja por la captura real hasta un ancla** (`intro`, `feature`, `content` y `cta` lo usan). Esa toma es la que hace que el video se sienta "del producto" y no genérico.

## 5. Reglas de guion (del corte `fast-tour`), listas para el prompt del Agente 2

- **De 6 a 10 frases**; cada una es una toma de 1–2 s. **Máximo 12 caracteres por frase** en chino (≈ 4–6 palabras en español; límite duro 16 caracteres en chino ≈ 40 caracteres en español, igual que nuestro `headline ≤ 40`).
- La **frase 1 dice qué gana el que mira**, no el nombre del producto ("Tu repo ya es un video", no "Deskathon").
- **Una frase = una idea.** "Elige plan, reserva y llega: tres pasos" son tres ideas → "Reserva en tres pasos" y el teléfono lo demuestra.
- Listas (funciones, planes): **una frase por elemento**, cada una con su tarjeta.
- **Cada frase necesita una prueba en pantalla** (una captura + un ancla). Si no la tiene, se cambia la frase o se usa `card`.
- Opcionales, solo si el material los tiene:
  - **Preguntas** (2–3 con la misma estructura, cambia solo la última palabra) + respuesta con el nombre del producto.
  - **Números** (0–2) leídos del README o del sitio. **Nunca inventar ni estimar.**
- Orden típico: `hook → intro → (preguntas) → (stat) → card×N → toggle → feature → content → cta → outro`. Lo que no exista en el material se omite.

## 6. El filtro determinista (`check.mjs` / `lintShots`): mejor que solo Zod

Zod revisa la **forma**; ellos además revisan la **calidad** con funciones puras, en menos de 1 s y sin abrir el navegador. Dos niveles:

- **Errores (bloquean el render):** ancla no encontrada (muestra las que sí hay), campos obligatorios faltantes.
- **Avisos (el LLM los corrige y vuelve a correr):**
  - Tiempo en pantalla insuficiente: mínimo 0.5 s, y **0.06 s por carácter** (kicker y etiquetas cuentan la mitad). El aviso dice "agrega N tiempos".
  - Demasiado texto en una escena (> 16 caracteres en chino entre título, kicker y etiquetas).
  - Dos escenas seguidas demasiado parecidas; la misma toma más de 2 veces seguidas.
  - El teléfono no muestra lo que dice la frase.
  - Una escena demasiado larga, demasiadas escenas seguidas con el mismo fondo, o un ritmo promedio muy lento.
- Los mensajes dicen **qué escena, qué campo y cómo arreglarlo**, porque quien los lee es el LLM.

**Para nosotros:** en el Agente 3, después de `zod.safeParse`, correr un `lintSpec(spec)` igual de puro. El reintento del LLM recibe **los avisos**, no solo el error de schema. Esto sube la calidad sin subir mucho el costo y se puede mostrar en el log ("Ajusté la escena 3: el texto no alcanzaba a leerse").

## 7. Ritmo: todo se mide en "tiempos" (beats)

- 1 tiempo = **0.4 s** en tour rápido (0.5 s en los otros cortes). Cada toma tiene tiempos por defecto (`hook` 3, `intro` 5, `card` 3, `stat` 4, `outro` 5).
- Total de tiempos × duración del tiempo ≈ segundos elegidos (diferencia de 3 s como máximo; **mejor corto que largo**).
- Si se pasa: primero se recortan `intro`, `feature` y `content` (mínimo 3 tiempos). Nunca bajar `hook` ni `card` de 3, `stat` de 4 ni `outro` de 4 (la URL se tiene que leer). Si sigue largo, se quita una pregunta o un número.
- **Si falta tiempo de lectura, se borra texto; no se estira la escena.**

Para nuestros 20–30 s: con tiempos de 0.4 s son ~50–75 tiempos, o sea **8–12 escenas**. Es más rápido y más "de redes" que las 4–5 escenas de `SPEC.md`.

## 8. Estilo sacado del material (`style.json`)

```json
{
  "colors": { "bg": "", "surface": "", "text": "", "muted": "", "accent": "color de marca",
              "accentText": "texto legible sobre accent", "accentInk": "accent usado como texto",
              "border": "", "invertBg": "fondo del modo oscuro si existe" },
  "fonts": { "display": "", "body": "", "mono": "" },
  "fontUrl": "Google Fonts si el sitio la usa",
  "radius": 22, "shadow": "0 12px 32px rgb(0 0 0 / 0.10)",
  "motion": { "enter": "rise", "heading": "blur", "duration": 0.4, "transition": "cut" },
  "decor": "halo", "mark": "ink", "align": "left", "progress": false
}
```

- El contraste se comprueba; la página de resultado corrige automáticamente cualquier texto con contraste menor a 4.5.
- Si el sitio no tiene color de marca, el LLM elige una paleta y **explica por qué**.
- Para nosotros: `brand` en `ResearchBrief` hoy es `{accent, bg, logo_or_og}`. Conviene que sea este objeto completo y que el Agente 1 lo saque del CSS computado (Playwright) y no solo de `theme-color`.

## 9. Render: la regla de oro

**Cada frame es una función pura de `t`.** Sin animaciones CSS, `transition`, `setTimeout` ni `requestAnimationFrame` en el render; los números aleatorios usan semilla fija, y `window.ready` se marca cuando cargaron las fuentes. Remotion ya funciona así con `useCurrentFrame()`, así que para nosotros es gratis. Lo útil de su `render.mjs`:

- Las capturas JPEG van directo al `stdin` de ffmpeg (`image2pipe`), sin archivos temporales.
- Motion blur opcional: N subframes por frame + `tmix`, **sin cruzar cortes de escena**.
- GIF a 360 px de ancho en vertical y 12 fps, con `palettegen stats_mode=diff`, para el README.
- Música generada por código a partir de los tiempos (semilla fija). No usa archivos de audio, así que no hay problema de licencia. Responde el R11 de `RESEARCH.md` ("video mudo se siente pobre").
- Página de resultado `demo.html`: video + descarga + QR de la URL.

## 10. El panel: la idea para nuestro canvas

Su panel de Claude Code **no le pide progreso al LLM: lo deduce de los archivos que el LLM escribe** (`script.md` → paso 2, `storyboard.json` → paso 3 + miniaturas por escena, "tardó N segundos" → paso 4).

Y separa así las acciones del usuario:
- **Cambios determinados** (reordenar, borrar, cambiar texto o tiempos): el panel **edita el JSON directo**, sin LLM.
- **Cambios que requieren criterio** ("inserta una frase", "rehaz esta escena"): se mandan al LLM como mensaje con un prefijo fijo.

**Para nuestro canvas en tiempo real:** el mismo patrón con `JobSnapshot`. Cada artefacto que produce un agente (brief, anclas con captura, guion, spec, miniatura por escena) se publica en el snapshot y el canvas lo pinta. Las miniaturas por escena salen de `renderStill` de Remotion con un frame a mitad de cada escena; ellos lo hacen con `frames.mjs`. El canvas muestra a los agentes trabajando sin inventar ningún mensaje.

## 11. Cambios concretos que proponemos a `CONTRACTS.md`

1. **Agente 1:** además del texto, `capture(landing_url)` → `landing_full.png` (móvil) + `anchors[]` `{text, y, box, click?}`. Si falla o hay muro anti-bot → `skipped`, como ya dice el plan.
2. **`ResearchBrief.brand`** → el objeto de estilo de la sección 8.
3. **`VideoSpec.scenes[]`:** agregar `shot` (catálogo de la sección 4), `to` (texto de un ancla), `beats` y `layout`. Validar `to` contra `anchors`.
4. **Agente 3:** `zod.safeParse` → `lintSpec` (sección 6) → 1 reintento con los avisos → spec de respaldo.
5. **`JobSnapshot.artifacts`:** agregar `references[]` (`{stage, kind: "quote"|"anchor"|"screenshot"|"color", value, source}`) y `scene_thumbs[]` para el canvas.
6. **Duración:** 20–30 s, con tiempos de 0.4 s (8–12 escenas).

## 12. Lo que NO tomamos

- **Voz/TTS** (Gemini, Azure, Fish, local): fuera de alcance en `SPEC.md`.
- **Corte "insignia"** (el LLM escribe `reel.html` desde cero): ~10 min y más de 100k tokens por video. Es lo opuesto a "≤ 2 min y ≤ $0.10".
- **Corte "demo de uso"** (cursor con clics): solo 16:9 y experimental.
- **Su renderer HTML:** ya elegimos Remotion; solo tomamos las reglas.

## 13. Datos medidos de esta instalación (Linux, 11 dic)

- Pruebas de la skill: 232/232 OK antes de traducir el panel (230/232 después; las 2 que fallan solo comparan nombres del panel con los de los scripts).
- npm bloquea el script de instalación de `ffmpeg-static`. Se arregló enlazando `/usr/bin/ffmpeg`, que trae libx264.
- Sin Chrome en el sistema: `npx playwright-core install chromium-headless-shell` (126 MB).
- Re-render tras cambiar un subtítulo: ~20 s según su README (no lo medimos).
