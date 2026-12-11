# Deskathon Deska — Plan mínimo v2: video de lanzamiento para builders

**Equipo:** Luis + JR (Daniel Jarero)
**Tema:** Agentes para todos
**Cierre de entregas:** sábado 12 dic 2026, 12:00 hora de México (UTC−6).
**Tiempo restante al escribir esto (jue 10 dic, ~15:30 hora de México):** ~44 horas.
**Regla que no se negocia:** el código empieza de cero en el Deskathon. Nada de reutilizar En Corto ni el canvas.
**Pivot (jue 10, 15:28):** se abandona la idea de clips de YouTube para streamers. El MVP nuevo es video de lanzamiento para productos de builders. El plan v1 (plan-clips-templates.md) queda como referencia, no como plan vigente.

## La idea en una línea

Pegas tu repo de GitHub y tu página web, eliges un formato, y recibes el video de lanzamiento de tu producto, hecho con Motion Graphics.

El giro: el agente **investiga el producto** (lee el README y la landing, saca el pitch), **escribe el guion** y **genera el video** — no corta nada, lo construye.

## Los 3 formatos (solo estos, no más)

| # | Formato | Para qué producto | Receta fija |
|---|----------|-------------------|-------------|
| 1 | **Launch 30 s** | Producto nuevo, hay que entenderlo rápido | Gancho en 3 s + qué es + para quién + CTA, 4–5 escenas |
| 2 | **Demo del producto** | Ya existe, hay que verlo funcionar | 3 momentos del producto en pantalla + qué resuelve cada uno |
| 3 | **Tutorial rápido** | Hay que enseñar a usarlo | "Cómo + resultado" + 3 pasos numerados en pantalla |

Todos: 30–45 s, vertical 9:16 (y horizontal si da tiempo, nunca antes que el vertical), subtítulos quemados, gancho en pantalla en los primeros 3 s.
El usuario elige el formato o el agente lo elige por él. Lo que NO se hace: dejar que el usuario describa un estilo libre. Estilo libre = alcance infinito.

## Qué es el producto mínimo (y qué NO es)

**Sí, para ganar:**
- Dos inputs (URL del repo público + URL de la página), un botón, un video descargable.
- El video se genera con Motion Graphics: el LLM escribe el código de animación, ffmpeg lo renderiza. Nada de generar metraje con IA de video.
- Un solo producto de origen para la demo (idealmente un repo propio de Luis o de JR, para no pelearse con repos ajenos).

**No, en este sprint:**
- No voz en off en la v1 (los subtítulos cargan el video; la voz es latencia + costo + un punto de falla más). Solo si el viernes en la noche todo funciona y sobra tiempo.
- No editor en el navegador, no biblioteca, no login, no pagos, no varios videos a la vez.
- No panel de Deska en la v1. Es +10 puntos opcionales; solo si el viernes en la noche todo lo demás ya funciona. No es el camino al podio, el resultado punta a punta sí lo es.

## Pipeline de agentes (reparto Luis / JR)

- **Luis — pipeline:** Agente 1 investiga (README + package.json + texto de la landing, nunca clonar el repo entero). Agente 2 escribe el guion por escenas según el formato. Agente 3 genera el código de Motion Graphics por escena. Agente 4 renderiza.
- **JR — web:** una página, dos inputs, un botón, y el video listo para descargar/ver. Nada más.
- **Coordinación visible para el jurado (25 pts):** que en el video se vea el reparto — investigar → guion → animar → renderizar — no cuatro agentes haciendo lo mismo.

## Cómo califica el jurado, traducido a tareas

- **30 pts — resultado punta a punta:** un builder pega dos URLs y recibe su video terminado. Si esto no funciona en la demo, nada más importa.
- **25 pts — los agentes hacen el trabajo:** el agente investiga y decide el guion, no el usuario.
- **20 pts — para el consumidor:** que lo entienda alguien que no programa: "pega tu repo y tu página, te doy tu video". La UI no puede verse como herramienta de dev.
- **15 pts — originalidad:** el giro es generar el video desde el repo, no cortar. Nadie te entrega el lanzamiento.
- **10 pts — video y descripción:** 2 min, se entiende qué es, para quién es y cómo funciona por dentro.

## Los dos riesgos que nombró Luis, con su antídoto

1. **Procesos lentos de los LLM.** El pipeline encadena 3–4 llamadas y la latencia se suma. Antídoto: modelos chicos/rápidos para todo menos el guion; escenas en paralelo; video corto (30–45 s, 4–6 escenas). Y lo importante: el jurado ve el video de 2 min, no un render en vivo. La demo puede ser pregrabada; lo que tiene que ser rápido es el flujo, no el render.
2. **Costo por video ($20–30 estimados).** Ese número solo cuadra si se genera metraje con IA de video (Veo/Runway/Sora cobran por segundo). Con Motion Graphics el costo es el LLM que escribe texto y código: centavos por video con un modelo chico. El riesgo real no es el costo, es no medirlo: el viernes en la mañana, primer video de punta a punta y se anota tiempo real + costo real. Si el número sale alto, se cambia el modelo, no el producto.

## Riesgos que hay que cerrar el viernes, no el sábado

1. **El render pesa y tarda:** probar el render con UN clip de 10 segundos antes de prometer un video de 45 s.
2. **Leer un repo es infinito:** solo README + package.json + texto de la landing. Repo público. Nada de clonar entero ni repos privados.
3. **Alcance:** si algo no cabe, se corta la voz en off, el panel de Deska y el tercer formato, nunca el flujo punta a punta.
4. **Choque con el Hackatón México:** la entrega de En Corto es el 15 dic. Este sprint se acaba el sábado a las 12:00; no robarle horas al domingo/lunes de En Corto.

## Horario realista (Luis está quemado hoy)

- **Jue 10, tarde/noche:** descansar. Solo una decisión: confirmar la idea y el repo de origen para la demo. Nada de codear de madrugada.
- **Vie 11, mañana:** primera prueba de punta a punta — un repo → un clip de 10 s — midiendo tiempo y costo real.
- **Vie 11, tarde:** los 3 formatos + la web de JR. Noche: grabar el video de 2 min con el flujo real.
- **Sáb 12, 09:00–11:00:** pulir descripción + README, subir repo público y video, entregar con colchón. **No entregar a las 12:00 en punto.**

## Guion del video de 2 min (beats)

1. (0:00–0:15) El problema en una frase: un builder tiene su producto y cero videos para lanzarlo.
2. (0:15–0:45) Pega su repo y su página, elige formato. Se ve el pipeline: investigar → guion → animar → renderizar.
3. (0:45–1:30) El video generado, escena por escena, con su gancho en pantalla en los primeros 3 s.
4. (1:30–2:00) Cierre: "no es un cortador, es tu lanzamiento" + qué hace cada agente por dentro.

## Descripción para la entrega (borrador, copiar/pegar y ajustar)

> **Problema:** un builder tiene su producto en GitHub y su página, pero ningún video para lanzarlo: hacer uno exige ver el producto entero, escribir el guion y animarlo.
> **Qué hace:** pegas la URL de tu repo y de tu página, eliges un formato (launch, demo o tutorial), y cuatro agentes hacen el trabajo: uno investiga el producto, otro escribe el guion por escenas, otro genera las animaciones con Motion Graphics y otro renderiza el video final en vertical con subtítulos quemados.
> **Cómo se usa:** pega las dos URLs, elige el formato, descarga el video listo.
> **Agentes:** investigación del repo, guion por escenas, generación de Motion Graphics, renderizado. Se coordinan en ese orden; el usuario no escribe el guion, el agente lo decide.

## La única decisión que falta

Confirmar: ¿vamos con esta idea y estos 3 formatos? Si sí, el siguiente paso es crear el repo público nuevo (vacío, desde cero) y elegir el repo de origen para la demo.
