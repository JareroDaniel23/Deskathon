---
name: launch-reel
description: Crea un video de lanzamiento vertical (9:16, 30–40 s, con voz en off) de un producto a partir de su repo de GitHub y/o su URL, con Motion Graphics en Remotion escritos por el modelo y una historia propia de cada producto (sin plantilla). Congela la web (captura + anclas), extrae la identidad visual real del CSS (tokens, fuentes, botones), copia los hechos al pie de la letra y revisa el video con checks deterministas y una rúbrica sobre una hoja de contactos. Úsala cuando pidan "video de lanzamiento", "video demo de mi repo/producto", "reel de mi app", "motion graphics de mi proyecto" o /launch-reel.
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

Tú decides la historia de este producto con el repertorio de `references/craft.md` (léelo completo), las skills hermanas **story**, **backgrounds** y **motion-kit**, y los ejemplos de `references/examples/` (solo como nivel de oficio; nunca copies su estructura, texto ni datos). El video dura **30–40 s** y lo lleva una **voz en off**.

**Es un pitch: en los primeros 10 s la voz dice el dolor y nombra el producto diciendo qué es** (quien lo ve debe poder explicarlo con lo que oyó en esos 10 s). Después, 2 o 3 pruebas en la UI real, y el cierre. Nada de introducciones atmosféricas antes de decir de qué se trata.

**Lenguaje de pitch (lo que hizo buenos los videos de 19 s; no se negocia):**
- Arco: `Gancho: el dolor (0–3 s) → Giro: aparece el producto con su nombre y qué es (antes de 10 s) → Prueba ×2–3 (la UI real resolviéndolo, con un morph) → Clímax: algo del gancho regresa transformado → Cierre: logo + qué hacer`. Pon esos nombres en `beat`.
- **Un plano cada 1.5–2.5 s: 14–20 planos** en 30–40 s, texto grande como protagonista, una transición con causa por corte y **al menos un morph**. Ningún plano dura más de 3.5 s sin un cambio interno.
- **La voz no alarga los planos.** Una frase del narrador cruza varios planos: pártela en pedazos de **≤ 35 caracteres por toma** (~2 s a ritmo de anuncio). El estudio ajusta cada toma a lo que dura su pedazo, así que un `vo` largo en una toma la vuelve lenta.
- Escribe en `script.md` el **plan de cortes**: por plano, su fondo, su composición (número gigante, primer plano, UI completa…) y su entrada (`cut`, `whipL`, `iris`, `zoomIn`, `flip`, `wipe`, morph).
Dentro de ese lenguaje, la idea, el feel, la cámara y los materiales son de este producto; nunca copies la estructura concreta de los ejemplos.


Escribe en `script.md`:
- **Espectador:** quién lo ve, qué ya sabe, qué duda tiene.
- **Qué hace el producto**, en una frase que entienda alguien que no programa (de `facts.json`).
- **Feel:** cómo se siente esta marca (de `brand.json` y la captura: tipografía, colores, ritmo, materiales) y cómo se traduce en movimiento y cámara.
- **Idea:** una sola imagen que solo este producto puede mostrar y que viaja por todo el video. Prueba de portabilidad: si cambiando el logo sirve para otra empresa, la idea está mal.
- **Tomas:** tabla `| id | segundos | voz (lo que dice el narrador) | texto en pantalla | qué se ve (evidencia) | cámara y transición | sonido |`. La voz y el texto en pantalla van **entre comillas «»**, exactamente como saldrán. Cada afirmación cita su evidencia (frase de `facts.json` o captura).

`<p>/src/story.json`: `{ "fps": 30, "shots": [{ "id", "beat", "from", "dur", "vo", "text": [...] }] }`. `vo` es la frase del narrador en esa toma (puede ir vacía en un respiro); `text` es lo que se lee en pantalla (puede ir vacío). El estudio genera la voz con ElevenLabs y **reajusta `from`/`dur` para que cada frase quepa**; la película siempre lee los tiempos de `story.json`. Voz: ElevenLabs habla en español ~16 caracteres por segundo (voz a ritmo de anuncio); para 30–40 s escribe 480–620 caracteres en total (frases cortas, nada de relleno).

Idioma: todo el texto en pantalla va en **español** (o en el idioma que pida el usuario), aunque el README esté en inglés. Traduce las frases de `facts.json` con fidelidad (mismo sentido, mismas cifras; nada de exagerar). Se quedan tal cual: el nombre del producto, comandos (`bun install`), código y nombres de tecnologías (Node.js, Postgres). En `script.md`, junto a cada frase traducida, cita la original entre paréntesis como evidencia.

Reglas de texto (sin *AI slop*):
- Frases de ≤ 42 caracteres, una idea por toma, **sustantivos y números concretos** del producto («11:30», «133 commits», «caído hace 12 s») en lugar de promesas.
- Prohibido: palabras de IA («revoluciona», «potencia», «sin esfuerzo», «seamless», «next-level», «increíble», «el futuro»), frases de plantilla que sirven para cualquier app («todo en un solo lugar», «en una sola pantalla», «en segundos», «fácil y rápido», «olvídate de»), y preguntas retóricas.
- Habla como el producto le habla a su usuario (tú, verbos en presente), no como un anuncio.
- **No resaltes una palabra de color en cada frase**: el resaltado (`hot`) va en máximo 2 planos (el giro o el clímax). En los demás, la frase va de un solo color.
- Nunca código crudo en pantalla: nada de `${…}`, `=>`, `30_000` ni nombres de variables. Si muestras una línea de `facts.code`, elige una sin interpolaciones o muestra su **resultado** («api.tuapp.com caído hace 12 s»).
- Sin cifras que no estén en `facts.json`. Muéstrale al usuario el guion como tabla antes de construir.

Paleta (sin *AI slop*):
- Solo colores de `brand.json`: su fondo, su superficie, su texto y **un** acento. Un rojo o verde de estado solo si la historia lo pide (una caída, un pago).
- El acento a pantalla completa va en máximo 2 planos (el giro con el logo y el cierre). En el resto, el acento es un objeto o un botón, no el fondo.
- Nada de lavanda, violeta o degradados que no estén en la marca; nada de fondos casi negros genéricos (#0b0b0b, #111) si la marca tiene su propio oscuro.
- Contraste ≥ 4.5:1 entre texto y fondo en cada plano.

## ④ Película (Remotion, código escrito por ti)

**Es un pitch con cortes de verdad, no una plantilla.** Prohibido el formato "frase arriba + UI abajo" repetido en cada toma, o una cámara que pasea lento sobre tarjetas. El video es una lista de `<Shot id enter bg>` de `src/pitch.tsx` (cada plano es una `Sequence` con su entrada de `Transit`), con `<Say id>` para la frase grande y `<Hit at>` para un golpe con causa; `kit/camera.tsx`, `kit/energy.tsx`, `kit/motion.tsx` y `kit/saas.tsx` dan el resto. Lee los ejemplos `references/examples/*-Film.tsx` antes de escribir (nivel de oficio; no copies texto ni datos).

- `<p>/src/Film.tsx` lee textos y tiempos de `story.json` (vía `src/copy.ts`). Pon `<Voice />` de `kit/audio.tsx` una vez en la raíz.
- **Efectos:** `node <skill>/scripts/sfx.mjs roles`, `list <rol>` y `pick <p> <id>…` copian efectos del paquete del estudio a `public/sfx/`; colócalos con `<Sfx id at peak />` (dentro de un `<Shot>`, `at` es el segundo del plano). Un efecto por evento con causa.
- **La UI real manda**: recorre, recorta y acércate a la captura de la landing (`public/captures/`) en lugar de redibujarla con cajas.

### Escala (`kit/scale.ts`): consistencia de tamaños
Todos los tamaños salen de la escala; los colores y las fuentes siguen saliendo de la marca. Nada de px inventados.
- **Texto por rol**: `type('title')` o `<Say role>`. `hero` 200 (1–2 palabras), `display` 150 (≤ 3 palabras), `title` 120 (la frase del plano, por defecto), `headline` 88 (segunda línea), `body` 56 (texto dentro de la UI), `support` 44 (hora, estado, etiqueta), `micro` 40 (mínimo legible), `code` 44 (mono). Números gigantes: `number` 560 (o 400–800 si el plano lo pide).
- **Jerarquía**: máximo 2 roles de texto por plano (la frase + la UI). La frase siempre en un rol ≥ `headline`; la UI siempre ≤ `body`. Nunca dos frases del mismo tamaño compitiendo en un plano.
- **Espacios**: padding, gap y distancias de `SPACE` (16, 24, 40, 64, 96, 144). Márgenes laterales `SAFE.x` (80) y nada importante debajo de `1920 - SAFE.bottom`.
- **Zonas**: la frase va en `ZONE.top`, `ZONE.center` o `ZONE.bottom` (`<Say top="bottom">`), según la composición del plano.
- **Radios**: `RADIUS.ctl` 20 (botones, chips), `card` 36, `panel` 56, `pill`; una caja dentro de otra usa `inner(exterior, padding)`.
- **Una sola sombra** (`SHADOW`) y solo para lo que flota.

### Cada plano
- **Una composición propia**: número gigante (`Odometer`), objeto en primer plano extremo (el botón que se presiona con `Cursor`), la UI real a pantalla completa, una lista que se llena (`Fly`), una tarjeta que cae (`Stamp`). Dos vecinos nunca se parecen.
- **La frase grande** (`<Say>`) en un lugar distinto según la composición, nunca tapando la UI.
- **Su fondo** de la paleta de `brand.json`; cambiar de fondo es parte del corte.
- **Su entrada** (`enter`): `cut`, `whipL/R/U/D`, `iris`, `zoomIn`, `flip`, `wipe`, decidida por la relación con la frase anterior. Dos vecinos no repiten.

### Gráficos de SaaS (`kit/saas.tsx`)
Lo que hace que se sienta como un lanzamiento de SaaS y no como diapositivas. Usa **2–3 por video**, siempre con los colores de `brand.json` y con causa. Los tiempos van en segundos dentro de la toma.
- `LiquidEther` (fluido de color con shader): fondo del giro o del cierre, con `push` en el momento en que nace el logo o se toca el botón. Máx. 2 planos.
- `GridField` (retícula que se enciende como onda desde un punto): el clic, el deploy, la alerta que llega.
- `Beam` (haz que recorre el borde de una tarjeta): marca la tarjeta o el botón que importa en ese plano.
- `Bento` (tarjetas que vuelan a su cuadrícula): las 3–4 capacidades del producto en un solo plano, cada celda con su UI o su número real.
- `Shine` (barrido de luz, una vez): el nombre del producto o el botón final.
- `Grain` (grano fino): encima de todo el video, opacidad 0.05–0.1.
Nunca como adorno continuo: el fluido no va detrás de cada frase, el haz no gira sin parar, la retícula no parpadea sola.

### Continuidad (lo que lo vuelve historia)
- **Al menos un morph**: el último objeto de un plano es el primero del siguiente y se transforma (`Morph` de `kit/energy.tsx`). Corta con `cut` y que el morph haga el trabajo.
- **Algo del gancho regresa** transformado en el clímax.
- El logo nace de un punto (`DotToLogo`) en el giro o en el cierre.

### Movimiento con causa (`kit/energy.tsx`, todo determinista)
**Cada cosa que se mueve es algo que el producto hace**: llega un mensaje, se presiona un botón, rueda un número, cae un sello, una fila se voltea. Si un efecto no tiene esa causa, es *AI slop* y se quita.
- **Sí**: `Fly`, `Odometer`, `Stamp`, `Morph`, `Squash` leve (≤ 0.18) en la llegada del momento clave, `Jelly` para un aviso, presión de botón con `Cursor`, volteo de filas, `<Hit>` en ≤ 3 impactos reales.
- **Casi nunca** (máx. 1 por video): `Burst`, `Confetti`, `Flash`, `Slam soft={false}`. **Nunca**: `Marquee` decorativo, ondas en cada elemento, cosas que tiemblan sin causa.
- **No sobrecargar**: una acción principal por plano.

### Reglas
- El frame 0 ya muestra al héroe; nunca abre en negro.
- Curvas de `EZ`/`E` (arrive, pop, overshoot, whip, snap, drift); nada de `interpolate` sin easing.
- Estética de la marca: sin glows ni neón, aunque el CSS los tenga. Tipografía de la marca, cargada con `loadFont` desde `public/fonts/`.
- Determinismo: sin `Math.random` (usa `rng` con semilla), timers ni animaciones/transiciones CSS.
- Si el producto tiene lugares que recorrer, un plano secuencia con `<World>` de `kit/camera.tsx` es válido (ejemplo `ya-cayo-Film.tsx`).

## ⑤ Revisión (antes del render final)

1. `node <skill>/scripts/check.mjs <p>`: los errores bloquean (texto fuera del guion, número inventado, huecos, patrones prohibidos). Corrige hasta que no queden errores y explica los avisos que dejes.
2. `node <skill>/scripts/review.mjs <p>` → `review/sheet.png`. **Léelo con Read** y puntúa de 1 a 5 cada línea:
   1. ¿En 10 s ya quedó claro el dolor y qué es el producto (con su nombre)? ¿El gancho se entiende en 2 s?
   2. ¿Se nota una sola idea de principio a fin?
   3. ¿Cada toma se lee en un teléfono (tamaño, contraste, tiempo)?
   4. ¿Se ve como **este** producto (colores, fuente, UI real) y no como una plantilla?
   5. ¿Hay ritmo sin caos (una cosa se mueve a la vez)?
   6. ¿El cierre deja claro qué es y qué hacer?
   7. ¿Ningún frame está vacío, cortado o con texto encimado?
   8. ¿Es un pitch con cortes de verdad (un plano cada 1.5–2.5 s, cada uno con su composición y su entrada, al menos un morph) y propio de este producto? ¿La voz va a ritmo de anuncio y la pantalla prueba lo que dice?
   9. ¿Cada movimiento es algo que el producto hace (sin rayos, confeti ni adornos sin causa), con primeros planos de la UI real?
   10. ¿Texto y paleta sin *AI slop*: frases concretas del producto, resaltado en ≤ 2 planos, acento a pantalla completa en ≤ 2 planos, ningún código crudo (`${…}`), ninguna captura recortada ni cuadro vacío?

   Si alguna línea saca < 4 o el promedio < 4.5, corrige y repite. Máximo 3 pasadas; si no llega, dile al usuario qué falló.

## ⑥ Render

```bash
cd <p> && npx remotion render src/index.ts Film out/<slug>.mp4 --codec=h264 --crf=18
```

Reporta la ruta, la duración, el tiempo de render y los puntajes de la rúbrica. Si se pidió, haz también una versión 16:9 duplicando la composición; nunca antes que la vertical.
