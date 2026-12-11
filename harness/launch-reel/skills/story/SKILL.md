---
name: story
description: Escribe la historia de un video corto de producto (pitch de 15–20 s) con protagonista, tiempo y un objeto que regresa, en lugar de una lista de funciones. Produce script.md con tomas, kicker (hora o lugar), frase, fondo emocional y gesto de motion. Úsala cuando pidan "storytelling", "guion", "que cuente una historia", "menos plantilla", o en el paso ③ de /launch-reel.
---

# story

Un video de lanzamiento que se siente plantilla es una lista: "hace X, hace Y, hace Z". Uno con historia tiene **a alguien, un momento y un objeto que cambia**.

## Las 4 decisiones (escríbelas arriba de script.md)

1. **Protagonista:** quién es y qué está haciendo, en una frase concreta. Para Phantom: un dev que cierra la laptop a las 11:58 p.m. con todo regado.
2. **Tiempo o lugar:** un reloj o un lugar que avanza y se muestra como `kicker` (11:58 p.m. → 9:00 a.m. → 9:00 a.m. del día siguiente). Le da al espectador una línea de tiempo sin explicarla.
3. **Objeto que regresa:** un elemento que aparece en el problema y vuelve transformado en el cierre. Para Phantom: la ventana del proyecto, primero vacía («¿Dónde ibas?») y luego llena («Mañana, todo sigue ahí»). Ese regreso es el que se siente.
4. **Hilo visual:** algo pequeño que atraviesa todas las tomas y se vuelve el logo (el punto lima → Titi).

## Arco (8–10 tomas, 2–3 s cada una)

| Beat | Qué pasa | Fondo (skill backgrounds) |
|---|---|---|
| Gancho | El protagonista en el problema, con hora | `night` |
| Tensión 1 | Una acción que empeora las cosas (apagar, cerrar, perder) | `night` → negro |
| Tensión 2 | La consecuencia, como pregunta del protagonista | `dawn` |
| Giro | El hilo se vuelve el producto | `brand` |
| Prueba ×3 | Una capacidad por toma, como resultado para el protagonista | `canvas` / `paper` / `brand` |
| Callback | El objeto que regresa, transformado, con la misma hora | `relief` |
| Cierre | Hilo → logo, nombre y llamado | `dawn` o `brand` |

## Frases

- En segunda persona y en presente: «Apagas la laptop.» «¿Dónde ibas?» «Apruebas. Siguen solos.»
- Una idea por toma, ≤ 42 caracteres. Las preguntas funcionan en la tensión; las afirmaciones cortas, en la prueba.
- El callback repite palabras del problema («9:00 a.m.», «ventana») con el resultado contrario.
- Solo afirma lo que está en `facts.json`. Lo narrativo (horas, preguntas del protagonista) va como kicker o como pregunta y se anota en `script.md` como "narrativo".
- Prueba de solo texto: si lees los kickers y las frases en orden, se tiene que entender la historia.

## Salida

`script.md` con secciones **Protagonista / Tiempo / Objeto que regresa / Hilo / Mundo** y una tabla `| id | beat | s | kicker | texto | fondo | gráfico (evidencia) |`. Después, `story.json` con los textos al pie de la letra.
