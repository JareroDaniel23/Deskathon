# Formatos (pitch de 30–40 s, vertical 9:16)

Cada formato cambia **qué historia se cuenta** y **con qué material**. En todos, el video vende el producto: qué problema resuelve, cómo y qué ofrece (`product.md` y `landing.md`). Las estrellas, los commits y los PRs son respaldo (una toma como mucho), salvo en `publico`. Los tres usan el mismo lenguaje (abajo) y solo datos reales: frases de `facts.json`, la captura de la landing, `facts.history` y `facts.code`. Si un formato no tiene su material (sin historial, sin código legible), dilo y usa «Un día con tu producto».

Ejemplos completos en `references/examples/` (`*-Film.tsx`, `*-story.json`, `*-script.md`): `turno` = `dia`, `pulso` = `codigo`, `lote` = `publico`. Lee el de tu formato antes de escribir; **nunca copies su texto ni sus datos**, solo el lenguaje.

## El lenguaje del pitch (lo que nos separa de los videos genéricos de IA)
- **30–40 s, 14–20 planos** de 1.5–2.5 s. Estructura de pitch: **problema → aparece el producto → lo que ofrece (las pruebas) → el después del problema → llamado**. Una idea por pantalla.
- **El texto es el protagonista**: una frase corta por plano (≤ 5 palabras cuando se pueda), **grande (110–190 px), centrada o en bloque**, nunca una etiqueta arriba a la izquierda sobre un fondo que se repite. La UI real aparece solo cuando **prueba** algo (el chat que contesta, el botón que se presiona, la alerta que llega).
- **Composición distinta en cada plano**: un número gigante (`Odometer` de 400–800 px), un objeto en primer plano extremo, la UI a pantalla completa, una lista que se llena, una tarjeta que cae. Dos planos seguidos nunca se ven iguales.
- **Fondos por plano** con los colores de la marca (oscuro, papel, acento, un rojo de alarma si la historia lo pide). Cambiar de fondo es parte del corte.
- **Transiciones con causa, nunca un fundido.** Cada plano entra con `<Shot enter=…>` (ver `src/pitch.tsx`), y dos vecinos no repiten entrada:
  - `cut` seco al ritmo de la palabra clave, con golpe (`<Hit>`) si algo cae o se rompe.
  - `whipL/R/U/D` (latigazo) para saltar de lugar o de tiempo.
  - `iris` desde el objeto que importa (el número, el punto) hacia el plano de la marca.
  - `zoomIn` para entrar a la UI; `flip` para un cambio de estado (la hoja que se voltea y del otro lado está la app); `wipe` con el color de marca.
  - **Al menos una transformación por video**: un `Morph` de `kit/energy.tsx` (la forma del plano anterior se vuelve la del siguiente: la hora tocada → la fila de la agenda; la línea de código → la tarjeta del monitor) o un `flip` donde el reverso es el producto.
- **Gráficos de SaaS** (`kit/saas.tsx`, ver SKILL.md ④): 2–3 por video con causa: `LiquidEther` en el giro o el cierre, `GridField` en el clic, `Beam` en la tarjeta que importa, `Bento` para las capacidades, `Shine` en el nombre, `Grain` encima de todo.
- **Un objeto regresa**: lo del gancho vuelve en el clímax transformado (7 llamadas perdidas → 0).
- Cada movimiento es algo que el producto hace o algo que pasa en la historia: llega un mensaje, se presiona un botón, rueda un número, cae un sello. Sin confeti, rayos ni partículas decorativas.

## 1. Un día con tu producto (`dia`)
Una persona y su problema concreto. Gancho con el problema en un objeto (las tijeras, el teléfono que suena) → la tensión en un número (llamadas perdidas) → **iris** a la marca → la UI real resolviéndolo (el chat contesta, un toque) → **morph** al resultado (la cita en la agenda) → el número del gancho transformado → cierre con logo y botón presionado. Ejemplo: `turno`.

## 2. Del código al producto (`codigo`)
Arranca en el problema técnico (la hora, el error) → el producto → **el código real** (`facts.code`): una línea legible (≤ 32 caracteres en pantalla, recortada con «…», nunca inventada) que se escribe sola en un editor con los colores de la marca → **morph**: esa línea se transforma en la interfaz que produce → la prueba (regiones, alerta, recuperación) → cierre. Ejemplo: `pulso`.

## 3. Hecho en público (`publico`)
La historia de cómo se construyó, con `facts.history`: el primer commit tal cual (fecha y mensaje) → el contador de commits rueda (`Odometer`) → los días como cuadritos que se llenan → máx. 3 hitos reales con fecha → **flip**: del otro lado está el producto funcionando → 1–2 pruebas → «hoy lo lanzamos» con sello → cierre. Solo cifras que estén en `facts.json`. Ejemplo: `lote`.

## Automático (`auto`)
Elige el guionista entre `dia` y `codigo`: `codigo` si es una herramienta para desarrolladores (CLI, librería, API) con código legible; si no, `dia`. En los dos la historia es la del **producto** (`product.md`): el problema, cómo lo resuelve y qué ofrece. `publico` solo se usa cuando el usuario lo elige: tener muchos commits o estrellas no es razón para contar el repositorio en lugar del producto. Escribe en `script.md` qué formato eligió y por qué en una línea.
