# Formatos (30–40 s, vertical 9:16)

Cada formato cambia **qué historia se cuenta** y **con qué material**. Los tres usan el mismo ritmo (abajo) y solo datos reales: frases de `facts.json`, la captura de la landing, `facts.history` y `facts.code`. Si un formato no tiene su material (sin historial, sin código legible), dilo y usa «Un día con tu producto».

## Ritmo para los tres (lo que nos separa de los videos genéricos de IA)
- **30–40 s, plano nuevo cada 1–2.5 s** (14–22 planos). Un plano = un encuadre distinto: otro lugar del mundo, otro zoom o el mismo objeto visto de otra forma. Una toma de `story.json` puede tener 2–3 planos.
- **Transiciones fuertes y con causa, nunca un fundido.** Repertorio:
  - **Latigazo** (whip 0.3 s con desenfoque) entre lugares.
  - **Entrar en un objeto** (zoom > 10 hasta que su color es la pantalla) y **salir** de otro: match cut.
  - **Corte al ritmo** del texto: la palabra clave entra y la cámara golpea (snap + `shakeAt`).
  - **Barrido de color** de marca que cruza la pantalla y deja la escena nueva detrás.
  - **Volteo 3D** de tarjeta o pantalla para un cambio de estado.
  - **Morph**: la forma del plano anterior se convierte en la del siguiente (una línea de código en un botón, un commit en un punto de la línea de tiempo).
  - Dos transiciones seguidas nunca son del mismo tipo.
- **Cambios de cámara constantes**: cada plano tiene su propio movimiento (empuje, paneo, giro de 3–8°, alejamiento); entre golpes, deriva. La cámara nunca está quieta y nunca tiembla sin causa.
- **La idea se entiende en los primeros 5 s** y se repite en el cierre con el mismo objeto.
- Cada movimiento sigue siendo algo que el producto hace o algo que pasa en la historia. Sin confeti, rayos ni partículas decorativas.

## 1. Un día con tu producto (`dia`)
Una protagonista y su problema a lo largo de un día. Un solo mundo (la agenda, el chat, el tablero) recorrido por la cámara; los objetos regresan y se transforman. Es el ejemplo `examples/ya-cayo-*`.
Arco: gancho con el problema → tensión → aparece el producto → 3–5 pruebas en su UI real → cierre con la transformación + logo + llamado.

## 2. Del código al producto (`codigo`)
El video arranca en **el código real** (`facts.code`, archivos guardados en `<p>/../code/` o donde los dejó facts.mjs): un editor con los colores de la marca, líneas que se escriben solas.
- Gancho: 1–2 líneas reales del código, legibles (≤ 40 caracteres por línea en pantalla; recorta con «…», nunca inventes código).
- Cada prueba es un **morph**: una función o una cadena del código se transforma en la pieza de interfaz que produce (un endpoint en el mensaje que llega, un componente en el botón de la captura).
- Cierre: el editor se aleja y resulta ser la pantalla del producto con el logo.
- El texto en pantalla sigue saliendo de `facts.json`; el código mostrado sale tal cual de `facts.code`.

## 3. Hecho en público (`publico`)
La historia de cómo se construyó, con `facts.history`: primer commit (fecha y mensaje), días, número de commits, personas, hitos (`milestones`) y releases.
- Gancho: el primer commit tal cual, con su fecha, como si fuera el primer mensaje de un chat o la primera línea de una terminal.
- Tensión: el contador de commits rueda (`Odometer`) mientras la cámara corre por una línea de tiempo con los hitos reales (máx. 4, sus mensajes recortados).
- Giro: «hoy» — la línea de tiempo desemboca en la captura real del producto.
- Pruebas: 2–3 capacidades en su UI, cada una conectada con el hito que la trajo.
- Cierre: cifras reales (commits, días) + logo + llamado. Solo cifras que estén en `facts.json`.

## Automático (`auto`)
Elige el guionista: `publico` si hay ≥ 30 commits e hitos con mensajes legibles; `codigo` si es una herramienta para desarrolladores (CLI, librería, API) con código legible; si no, `dia`. Escribe en `script.md` qué formato eligió y por qué en una línea.
