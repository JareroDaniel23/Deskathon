# En Corto (ya-cayo) — reel vertical 25 s

**Espectador:** una profesional con agenda (consultorio, terapia, estética) en México. Cobra por WhatsApp y transferencia; ya sabe qué es CoDi. Su duda: «¿quién ya me pagó y quién solo me mandó una captura?».

**Idea:** la agenda de 12 citas como 12 casillas. Al inicio son 12 signos de pregunta; al final se llenan de lima una por una cuando el banco confirma («11 de 12»), y se juntan en un solo mensaje que es el logo (la burbuja con flecha). El objeto que regresa: la burbuja «¡Ya cayó!».

**Mundo:** Bricolage Grotesque 600/700 (titulares) y Geist Sans 400/500 (UI), del CSS de la landing (`brand.json` → fonts). Colores `--bg #0b0b0c`, `--card #1a1a1d`, `--ink #f4f4f0`, `--ink-2 #9c9c96`, `--accent #c8f135`, `--accent-ink #0a0a0a`, `--line #26262a`; chat con `--wa-wall #0b141a`, `--wa-bar #1f2c34`, `--wa-in #202c33`, `--wa-out #005c4b`, `--wa-ok #25d366`, `--wa-no #ff6b5b`, `--wa-tick #53bdeb`. Horas en los colores de la línea de tiempo de la landing (9:00 lima, 9:20 verde, 13:40 azul, 19:00 lima). Logo: `favicon.svg`.

## Tomas

| id | beat | segundos | texto en pantalla | qué se ve (evidencia) | movimiento |
|---|---|---|---|---|---|
| s1 | Gancho | 0–2.6 | «12 citas hoy. ¿Quién ya pagó?» | 12 casillas de agenda con «?» gris (landing: «12 citas») | pop escalonado de casillas; los «?» laten |
| s2 | Tensión | 2.6–5.2 | «Pedir capturas. Revisar el banco.» | chat de WhatsApp que se llena de capturas (meta: «Sin pedir capturas ni revisar el banco») | sube; burbujas se apilan y el chat se desplaza |
| s3 | Giro | 5.2–7.9 | «En Corto» / «Cobros CoDi desde WhatsApp» | punto que se vuelve el logo sobre lima (README: «Cobros CoDi a toda tu agenda, desde WhatsApp») | punto → logo; letras que se cierran |
| s4 | Prueba | 7.9–10.9 | «Tú lo pides. Tú dices que sí.» | kicker 9:00; burbuja de En Corto con «12 citas», «12 cobros CoDi», botones «Sí, mándalos» / «Mejor no» (landing) | entra de lado; toque en «Sí, mándalos» → respuesta enviada |
| s5 | Prueba | 10.9–13.7 | «El banco confirma. ¡Ya cayó!» | kicker 9:20; banco → línea punteada → burbuja «¡Ya cayó!» (landing + README: avisa «¡Ya cayó!» solo cuando el banco confirma) | línea que se dibuja; pop de la burbuja |
| s6 | Prueba | 13.7–16.3 | «Una captura no es pago.» | kicker 13:40; una captura entra al chat y se tacha con `--wa-no` (landing: «Una captura no es pago») | sube; tachado |
| s7 | Prueba | 16.3–19.0 | «Sabes cuánto cayó.» | kicker 19:00; las mismas 12 casillas se llenan de lima, contador «11 de 12» (landing) | plato fijo; conteo |
| s8 | Cierre | 19.0–21.6 | «Cobra tu día con un solo mensaje.» | las casillas se juntan en una burbuja = el logo (landing h1) | convergen → match cut al logo |
| s9 | Cierre | 21.6–25.0 | «En Corto» / «Escríbele por WhatsApp» | logo, nombre y botón real de la landing («Escríbele por WhatsApp») | pop del logo; nombre; botón |

## Mapa del mundo (v3)

| isla | lugar de la historia | aparece en |
|---|---|---|
| A · agenda | las 12 citas del día (12 casillas «?») | gancho, 19:00, cierre (se juntan en el logo) |
| B · chat de capturas | su WhatsApp de antes: capturas que llegan y se amontonan | tensión |
| C · chat con En Corto | el día que baja: 9:00 (pedir y aprobar), 9:20 (banco → «¡Ya cayó!»), 13:40 (captura ✕) | pruebas |

Fondos por momento (tokens): `--bg` (problema) → `--accent` (giro) → `--ink` papel (9:00) → `--accent` (9:20) → `--ink` (13:40) → `--bg` (19:00) → `--accent` (cierre).

## Recorrido de cámara (v3)

1. 0–1.2 s: pegada a una casilla «?» (z 2.5) → se aleja y revela 12 (la escala del problema).
2. 2.6 s: latigazo al chat de capturas; deriva hacia adentro mientras se amontonan.
3. 4.8–5.6 s: las capturas se vuelven un punto lima; la cámara entra en él (z 10) → tarjeta lima, punto → logo.
4. 7.6–8.5 s: la tarjeta se cierra sobre el avatar del chat y la cámara sale: el logo era el avatar (match cut).
5. 9.1 s: primer plano del botón «Sí, mándalos» (z 2.4); el cursor presiona; se abre para ver la respuesta.
6. 11.2 s: latigazo al primer plano de la fila CoDi (z 2.1); el círculo se llena cuando el banco confirma.
7. 12.3 s: se abre para ver llegar «¡Ya cayó!» y se acerca a él (único golpe de cámara junto con el sello).
8. 14.1 s: baja a las 13:40; cae el sello ✕ sobre la captura.
9. 16.8 s: latigazo de regreso a la agenda (callback del gancho): las casillas se voltean, el contador rueda a 11.
10. 19.9 s: gran alejamiento (z 0.47): todo era un solo día. Las casillas se juntan en una burbuja = logo.
11. 22 s: la cámara entra en la burbuja; su lima es la tarjeta final (logo, nombre, botón presionado).
