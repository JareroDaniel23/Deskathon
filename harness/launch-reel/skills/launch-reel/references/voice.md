# Voz en off (paso aparte, subagente "voz")

Se escribe **encima del guion ya hecho**: el guion (núcleo congelado) decide tomas, tiempos y texto en pantalla; la voz no los cambia. El estudio la graba con ElevenLabs a ritmo de anuncio (~16 caracteres por segundo) con la voz que elija el usuario, y solo estira una toma si su frase no cabe.

## El feel
La voz suena como hablaría **este** producto (mira `script.md` → Mundo, y `brand.json`): seca y técnica para una herramienta de devs, cálida para un servicio de personas, juguetona si la marca lo es. Mismo narrador de principio a fin.

## Pitch
- En las tomas de los primeros **10 s** se oye el dolor y el nombre del producto diciendo qué es.
- Después la voz acompaña las pruebas (lo que hace, con un dato de `facts.json`) y cierra con qué hacer.

## Cómo se escribe
- Como habla una persona: presente, tú, frases cortas. Nada de "revoluciona", "potencia", "sin esfuerzo", "el futuro de".
- La voz **no lee la pantalla**: dice lo que la pantalla prueba, con otras palabras o con el porqué.
- Cada `vo` cabe en su toma: **máximo `dur × 15` caracteres**. Si no cabe, quita palabras. No cambies `from`, `dur`, `text` ni el número de tomas.
- Cifras solo de `facts.json`. Nombres, comandos y tecnologías tal cual (Hono, `bun install`, Node.js).
- Una toma puede ir sin voz: un respiro justo antes del momento clave.
