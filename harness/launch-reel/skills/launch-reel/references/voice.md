# Voz en off (paso aparte, subagente "voz")

Se escribe **encima del guion ya hecho**: el guion (núcleo congelado) decide tomas, tiempos y texto en pantalla; la voz no los cambia. El estudio la graba con ElevenLabs (modelo v4) **en una sola toma** para que la entonación fluya, con los números convertidos a palabras en español, y la corta en las pausas entre tomas. Solo estira una toma si su frase no cabe.

## El feel (lo que hace que no suene a robot leyendo)
- **Un narrador con carácter, el de esta marca** (mira `script.md` → Mundo, y `brand.json`): seco y preciso para una herramienta de devs, cálido y cercano para un servicio de personas, juguetón si la marca lo es. Escribe en `script.md` una línea "Narrador: …" (quién es, cómo habla) y sostenlo de principio a fin.
- **Ritmo con contraste**: frases cortas que golpean ("Tres veces el mismo código.") alternadas con una más larga que explica. Nunca tres frases seguidas del mismo largo.
- **La puntuación es la actuación**: ElevenLabs entona con ella. Pregunta en el gancho ("¿Otra vez…?"), dos puntos antes de la revelación ("Hono: un solo código."), puntos suspensivos para la pausa antes del momento clave, punto seco para afirmar. Sin signos de exclamación en cada frase.
- **Habla al espectador** (tú) y en presente; palabras que se dicen, no que se escriben ("corre en cualquier lado", no "ofrece portabilidad multiplataforma").
- **Sube hacia el clímax**: el gancho intriga, las pruebas avanzan, el clímax es la frase más corta y firme, el cierre invita.

## El dolor (el gancho que hace quedarse)
- **Abre con el dolor, no con el producto ni con datos.** Una situación concreta que el espectador ya vivió, en segunda persona y presente, con algo que se ve o se siente:
  - Débil: «¿Pizarra virtual o juguete?» (pregunta abstracta), «4203 commits.» (dato sin dolor), «La colaboración es difícil.» (genérico).
  - Fuerte: «Explicas tu arquitectura por videollamada… y nadie ve lo mismo que tú.» · «Escribes la misma API tres veces: una para Node, otra para Bun, otra para Cloudflare.» · «Tu instalación tarda más que tu café.»
- **El problema se explica en 10–15 s con oraciones enteras**, en tres pasos: la situación (quién eres, qué haces) → lo que sale mal → lo que te cuesta (tiempo, dinero, vergüenza, clientes). Luego la salida: «Llega <nombre>, para <quién>: <qué es y cómo lo resuelve>», **antes de 15 s**.
  - Telegrama (mal): «Cambias de nube y truena. Toca reescribirlo todo. Y encima, dependencias. Hono: el servidor de tu API.»
  - Explicado (bien): «Montas tu API en una nube… y el día que quieres mudarte a otra, descubres que tu servidor solo funciona ahí. Toca reescribirlo desde cero. Llega Hono, para quien construye APIs: escribes tu servidor una vez y corre igual en cualquier nube.»
- **Una oración puede cruzar varias tomas.** La voz se graba en una sola toma continua: reparte la oración entre tomas vecinas, cortando en las comas, en lugar de escribir una frase suelta por toma.
- **La voz no lee la pantalla.** La pantalla pone la palabra clave («Cero dependencias»); la voz dice qué ganas («No arrastra nada más: lo instalas y pesa menos que una foto»).
- El dolor sale de `facts.json` (lo que el producto dice resolver) y de quién lo usa; nunca inventes cifras para dramatizar.
- El cuerpo de la voz es lo que el producto **resuelve y ofrece** (`product.md`): cada prueba dice un resultado para quien lo usa. Los datos del repo (commits, estrellas, personas) no venden: como mucho **una** frase de respaldo, después de las pruebas, dicha como hecho («Lo usan 381 personas que lo construyen contigo.»). Nunca en el gancho ni en el clímax.
- En 30–40 s: ~450–600 caracteres en total; 3–5 pruebas y un cierre que invita.

## Cómo se escribe
- Como habla una persona: presente, tú, frases cortas. Nada de "revoluciona", "potencia", "sin esfuerzo", "el futuro de".
- La voz **no lee la pantalla**: dice lo que la pantalla prueba, con otras palabras o con el porqué.
- Cada `vo` cabe en su toma: **máximo `dur × 13` caracteres** (la voz habla ~13 por segundo a ritmo natural, con aire entre frases; una cifra cuenta como se dice: «2536» son 38 caracteres hablados). Si no cabe, quita palabras. No cambies `from`, `dur`, `text` ni el número de tomas.
- Cifras solo de `facts.json`. Nombres, comandos y tecnologías tal cual (Hono, `bun install`, Node.js).
- Una toma puede ir sin voz: un respiro justo antes del momento clave.

## Etiquetas de emoción (opcionales, máximo 3)
El modelo v4 entiende indicaciones entre corchetes, en inglés, que actúa pero no lee: `[frustrated]` en el dolor, `[sighs]` antes de rematarlo, `[confident]` al presentar el producto, `[excited]` en el clímax. Úsalas solo donde cambia la emoción; describen cómo se dice, nunca un sonido.

## Cifras y continuidad
- Si usas una cifra, va con lo que cuenta: «381 personas lo construyen», «137 mil estrellas en GitHub». Nunca «Cuatro mil doscientos tres. Y trescientas ochenta y una.»: sin el sustantivo no significa nada al oído.
- Es una historia contada en voz alta, no titulares sueltos: cada frase se conecta con la anterior (pero, así que, y entonces, hoy). Prueba: si solo escuchas la voz, sin imagen, ¿entiendes el antes, el giro y el después?
