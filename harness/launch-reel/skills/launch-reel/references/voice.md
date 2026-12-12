# Voz en off (paso aparte, subagente "voz")

Se escribe **encima del guion ya hecho**: el guion (núcleo congelado) decide tomas, tiempos y texto en pantalla; la voz no los cambia. El estudio la graba con ElevenLabs a ritmo de anuncio (~16 caracteres por segundo) con la voz que elija el usuario, y solo estira una toma si su frase no cabe.

## El feel (lo que hace que no suene a robot leyendo)
- **Un narrador con carácter, el de esta marca** (mira `script.md` → Mundo, y `brand.json`): seco y preciso para una herramienta de devs, cálido y cercano para un servicio de personas, juguetón si la marca lo es. Escribe en `script.md` una línea "Narrador: …" (quién es, cómo habla) y sostenlo de principio a fin.
- **Ritmo con contraste**: frases cortas que golpean ("Tres veces el mismo código.") alternadas con una más larga que explica. Nunca tres frases seguidas del mismo largo.
- **La puntuación es la actuación**: ElevenLabs entona con ella. Pregunta en el gancho ("¿Otra vez…?"), dos puntos antes de la revelación ("Hono: un solo código."), puntos suspensivos para la pausa antes del momento clave, punto seco para afirmar. Sin signos de exclamación en cada frase.
- **Habla al espectador** (tú) y en presente; palabras que se dicen, no que se escriben ("corre en cualquier lado", no "ofrece portabilidad multiplataforma").
- **Sube hacia el clímax**: el gancho intriga, las pruebas avanzan, el clímax es la frase más corta y firme, el cierre invita.

## Pitch
- En las tomas de los primeros **10 s** se oye el dolor y el nombre del producto diciendo qué es.
- Después la voz acompaña 3–5 pruebas (lo que hace, con un dato de `facts.json`) y cierra con qué hacer.
- En 30–40 s: ~450–600 caracteres en total.

## Cómo se escribe
- Como habla una persona: presente, tú, frases cortas. Nada de "revoluciona", "potencia", "sin esfuerzo", "el futuro de".
- La voz **no lee la pantalla**: dice lo que la pantalla prueba, con otras palabras o con el porqué.
- Cada `vo` cabe en su toma: **máximo `dur × 15` caracteres**. Si no cabe, quita palabras. No cambies `from`, `dur`, `text` ni el número de tomas.
- Cifras solo de `facts.json`. Nombres, comandos y tecnologías tal cual (Hono, `bun install`, Node.js).
- Una toma puede ir sin voz: un respiro justo antes del momento clave.
