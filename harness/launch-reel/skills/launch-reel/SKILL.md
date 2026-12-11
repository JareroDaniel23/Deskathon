---
name: launch-reel
description: Crea un video de lanzamiento vertical (9:16, 30–40 s) de un producto a partir de su repo de GitHub y/o su URL, con Motion Graphics en Remotion escritos por el modelo y una historia (gancho → tensión → giro → prueba → cierre). Congela la web (captura + anclas), extrae la identidad visual real del CSS (tokens, fuentes, botones), copia los hechos al pie de la letra y revisa el video con checks deterministas y una rúbrica sobre una hoja de contactos. Úsala cuando pidan "video de lanzamiento", "video demo de mi repo/producto", "reel de mi app", "motion graphics de mi proyecto" o /launch-reel.
---

# launch-reel

Híbrido de tres fuentes (créditos en el README del plugin):
- **make-demo-video**: congelar la página como captura + **anclas** (el video señala textos reales, no píxeles inventados); flujo por pasos con salidas en archivos; revisión sin navegador.
- **Flujo 2 del README de Deskathon**: identidad real desde el CSS (`:root`, `@font-face`, botones, radios, curvas), con cadena de respaldo tokens → `theme-color` → paleta neutra.
- **launch-video-skills**: hechos **verbatim** antes de escribir, **una sola idea visual**, curvas exactas, presupuesto de cámara, estética plana (sin neón), autocrítica con rúbrica.

`<skill>` = esta carpeta. `<p>` = carpeta del proyecto de video (por defecto `./launch-reel/<slug>/` en el directorio actual). Habla con el usuario en su idioma. Escribe solo dentro de `<p>`; no modifiques la skill.

## Antes de empezar

```bash
cd <skill> && { [ -d node_modules ] || npm install --no-audit --no-fund --ignore-scripts; }
cd <skill>/studio && { [ -d node_modules ] || { npm install --no-audit --no-fund && npx remotion browser ensure; }; }
npx playwright-core install chromium-headless-shell   # solo si capture/brand dicen que no hay navegador
node <skill>/scripts/new.mjs --out <p>
```

Muestra progreso en una línea por paso: `① Hechos | …`, `② Marca | …`, `③ Historia | …`, `④ Película | …`, `⑤ Revisión | …`, `⑥ Render | …`.

## ① Hechos y material (nunca de memoria)

1. `node <skill>/scripts/facts.mjs --repo <carpeta|owner/repo> --out <p>` → `facts.json`. Repo local: README, PRODUCT.md, package.json. GitHub: `gh api`, sin clonar.
2. Si hay URL pública: `node <skill>/scripts/capture.mjs <url> --out <p>/public/captures --name home --mobile --full`, y vuelve a correr `facts.mjs` con `--landing <p>/public/captures/home.json`.
3. Si no hay URL (app de escritorio, CLI), busca evidencia visual **real** dentro del repo: capturas de QA/review, mocks HTML (`capture.mjs <archivo.html>` los congela igual), `assets/` (logo, mascota, SVG). Cópialas a `<p>/public/captures/`. No levantes la app de nadie.
4. Lee las capturas con Read antes de decidir qué mostrar. Si una captura tiene datos falsos o de prueba (por ejemplo "SYNTHETIC", "lorem", rutas `/tmp`), **no la muestres grande** o recórtala con `ScreenCamera` a una zona limpia.

## ② Marca real

`node <skill>/scripts/brand.mjs --url <url> --out <p>` o `--repo <carpeta>` → `brand.json` (variables con su archivo de origen, fuentes, botones, radios y curvas). Confirma la paleta: fondo, superficie, texto, texto apagado, acento y borde. Respeta las reglas del propio sistema (si dice "el acento solo en puntos o estados", así va en el video). Copia las fuentes `.woff2` del producto a `<p>/public/fonts/` y cárgalas con `@remotion/fonts`. Si no hay fuente propia, usa Inter Tight 500 con tracking −0.025em. Máximo dos familias.

## ③ Historia (`<p>/script.md`)

Usa las skills hermanas del plugin: **story** (protagonista, tiempo, objeto que regresa), **backgrounds** (fondos por emoción desde la paleta, `scripts/bg-sheet.mjs`) y **motion-kit** (catálogo de gestos de `kit/motion.tsx` y `kit/energy.tsx`).

Además de la tabla, escribe en `script.md` el **mapa del mundo** (islas y qué lugar de la historia es cada una) y el **recorrido de cámara** (una línea por movimiento: de dónde a dónde y por qué).

Lee `references/story.md` y escribe `script.md` con estas secciones:

- **Espectador:** quién lo ve, qué ya sabe, qué duda tiene.
- **Idea:** una sola imagen que solo este producto puede mostrar y que viaja por todo el video. Prueba de portabilidad: si cambiando el logo sirve para otra empresa, la idea está mal.
- **Mundo:** tipografía, colores y materiales reales (con su fuente en `brand.json`).
- **Tomas:** una tabla `| id | beat | segundos | texto en pantalla | qué se ve (evidencia) | movimiento |`. El texto en pantalla va **entre comillas «»** y es exactamente lo que saldrá. Cada afirmación cita su evidencia (frase de `facts.json` o captura).

Formato: lee `references/formats.md` y sigue el formato pedido (`dia`, `codigo`, `publico` o `auto`). Ritmo para todos: **30–40 s, plano nuevo cada 1–2.5 s, transiciones fuertes** (ver formats.md).
Arco base (formato `dia`; los otros lo adaptan):
`Gancho (0–3 s) → Tensión (1–2 tomas) → Giro: aparece el producto (1 toma) → Prueba ×2–4 (una capacidad por toma, mostrada en su UI real) → Cierre: transformación + logo + llamado`.

Reglas de texto: frases de ≤ 42 caracteres, una idea por toma, verbos concretos, sin palabras de IA ("revoluciona", "potencia", "sin esfuerzo", "seamless", "next-level"). Sin cifras que no estén en `facts.json`. Muéstrale al usuario el guion como tabla antes de construir.

## ④ Película (Remotion, código escrito por ti)

**Es una historia, no una plantilla.** Prohibido el formato "N láminas" (cada toma con su fondo, frase arriba y gráfico abajo, cortando a la siguiente): se ve igual para cualquier producto. El video es **un solo mundo recorrido por una sola cámara** a lo largo del tiempo de la protagonista. Las tomas de `story.json` son momentos de esa caminata, no escenas separadas.

- `<p>/src/story.json`: `{ "fps": 30, "shots": [{ "id", "beat", "from", "dur", "text": [...] }] }`. Los textos son los de `script.md`, al pie de la letra. Es la única fuente del texto en pantalla.
- `<p>/src/Film.tsx`: **plano-secuencia** con `<World keys>` de `src/kit/camera.tsx` + la energía de `src/kit/energy.tsx`. Ejemplo completo: `<skill>/references/examples/ya-cayo-Film.tsx` (con su `ya-cayo-story.json`); léelo antes de escribir el tuyo.

### Construye el mundo
- Islas con coordenadas en px dentro de un canvas compacto (≈ 2200 × 3800 para 9:16): una isla por **lugar** de la historia (la agenda, el chat, el tablero…), no por toma. Ejemplo: agenda (gancho y 19:00), chat de capturas (tensión), chat del producto que baja con las horas del día (pruebas).
- La UI se redibuja con los tokens reales de `brand.json`. Los objetos **persisten y regresan**: lo del gancho es lo mismo que se transforma en el cierre (12 casillas «?» → 12 casillas lima → un solo mensaje = el logo).
- El tiempo de la historia vive **dentro** del mundo (chips de hora del chat, una línea de tiempo, un reloj), no como etiqueta encima de cada lámina.

### La cámara cuenta la historia (`CamKey {t, x, y, z, r, tilt, ease}`)
Cada movimiento tiene causa narrativa. Repertorio:
- **Revelación**: empieza pegada a un detalle (z 2–3) y se aleja para mostrar la escala (gancho).
- **Latigazo** (`whip`, 0.3–0.45 s, desenfoque automático) para saltar de lugar; **seguimiento** (`cam`) que baja por un chat o una lista con el paso del tiempo.
- **Empuje al detalle** (`snap`) en el momento de acción: el clic, la confirmación. **Golpe de cámara** (temblor de `shakeAt`) en cada impacto.
- **Entrar en un objeto** (z → 10+) y que su color se vuelva la pantalla siguiente (`clipPath: circle()` desde el centro); **salir de un objeto** que resulta ser otro (el logo era el avatar del chat): match cut.
- **Gran alejamiento** (z ≈ 0.45) que muestra que todo era un solo mundo, antes del cierre.
- Deriva lenta (`drift`) entre golpes: la cámara nunca está muerta, pero los contadores se leen (deriva ≤ 5 %).

### Movimiento con causa (`kit/energy.tsx`, todo determinista)
**Cada cosa que se mueve es algo que el producto hace**: llega un mensaje, se presiona un botón, el banco confirma, una casilla se paga, un número sube. Si un efecto no tiene esa causa, es *AI slop* y se quita.
- **Sí**: `Fly` (un mensaje que llega, cosas que se juntan), volteo 3D de tarjetas (`rotateY` + `backfaceVisibility`) para un cambio de estado, presión de botón (escala 0.94 → 1 con el cursor), `Odometer` (los números ruedan), `Stamp` (un rechazo o una aprobación), `Morph` (una figura se vuelve otra), `Squash` leve (≤ 0.15) en la llegada del momento clave, `shakeAt` en ≤ 2 impactos reales.
- **Casi nunca** (máx. 1 por video, y solo si el producto celebra así): `Burst`, `Confetti`, `Flash`, `Slam soft={false}`. **Nunca**: `Marquee` decorativo, ondas en cada elemento, cosas que tiemblan "de ansiedad".
- **Texto**: `Slam` (por defecto sube palabra por palabra desde una máscara, con énfasis en el acento) y `Track` para nombres.
- **Acercamientos**: al menos 2 primeros planos (z ≈ 2–2.5) de la UI real en el momento de acción (el botón que se presiona, la confirmación), y uno de alejamiento que muestre el contexto.
- **Fondos por momento**: el color del fondo cambia con el momento de la historia (oscuro, papel, color de marca), siempre de `brand.json`, y cambia durante un latigazo para que el desenfoque lo esconda. La frase cambia de color para seguir legible (oscura sobre claro).
- **No sobrecargar**: una acción principal a la vez; el resto quieto o en deriva.

### Reglas
- El frame 0 ya muestra al héroe; nunca abre en negro.
- Texto siempre en capa de pantalla (HUD) arriba, ≥ 110 px, con un velo del color de fondo del momento (corte limpio, sin degradado largo) para que el mundo nunca lo tape. Mueve la cámara para que el contenido anterior quede **debajo del velo**; si una frase se encima con algo, es error.
- Curvas de `EZ`/`E` (arrive, pop, overshoot, whip, snap, drift); nada de `interpolate` sin easing.
- Estética de la marca: sin glows ni neón, aunque el CSS los tenga. La profundidad sale del movimiento, no de brillos.
- Determinismo: sin `Math.random` (usa `rng` con semilla), timers ni animaciones/transiciones CSS.
- Variante (solo si no hay lugares que recorrer, p. ej. un CLI): tomas sueltas con `Transit` de `energy.tsx` (entradas `whip*`, `zoomIn`, `iris`, `flip`, `wipe`, `squash`, `spin` + salidas `push`, `shrink`, `tilt`, `fall`; dos tomas vecinas nunca repiten) y `ShotCam` por toma. Aun así, objetos que regresan entre tomas.

## ⑤ Revisión (antes del render final)

1. `node <skill>/scripts/check.mjs <p>`: los errores bloquean (texto fuera del guion, número inventado, huecos, patrones prohibidos). Corrige hasta que no queden errores y explica los avisos que dejes.
2. `node <skill>/scripts/review.mjs <p>` → `review/sheet.png`. **Léelo con Read** y puntúa de 1 a 5 cada línea:
   1. ¿El gancho se entiende sin sonido en 2 s?
   2. ¿Se nota una sola idea de principio a fin?
   3. ¿Cada toma se lee en un teléfono (tamaño, contraste, tiempo)?
   4. ¿Se ve como **este** producto (colores, fuente, UI real) y no como una plantilla?
   5. ¿Hay ritmo sin caos (una cosa se mueve a la vez)?
   6. ¿El cierre deja claro qué es y qué hacer?
   7. ¿Ningún frame está vacío, cortado o con texto encimado?
   8. ¿Es una historia en un mundo (la cámara viaja, los objetos regresan) y no N láminas?
   9. ¿Cada movimiento es algo que el producto hace (sin rayos, confeti ni adornos sin causa), con primeros planos de la UI real?

   Si alguna línea saca < 4 o el promedio < 4.5, corrige y repite. Máximo 3 pasadas; si no llega, dile al usuario qué falló.

## ⑥ Render

```bash
cd <p> && npx remotion render src/index.ts Film out/<slug>.mp4 --codec=h264 --crf=18
```

Reporta la ruta, la duración, el tiempo de render y los puntajes de la rúbrica. Si se pidió, haz también una versión 16:9 duplicando la composición; nunca antes que la vertical.
