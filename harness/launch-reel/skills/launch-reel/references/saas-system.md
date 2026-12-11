# El sistema de los videos de lanzamiento SaaS

Sacado de ver cuadro por cuadro las películas de referencia de launch-video-skills (Joinee, Nebius, Plata, DoorDash, Community Sprints; 20 s cada una) y de sus desgloses (`launch-motion-library/originals/`). > **Ya no es el lenguaje por defecto.** Usado solo, produce "N láminas" que parecen plantilla. La base es el plano-secuencia de `SKILL.md` ④ (un mundo, una cámara, `kit/energy.tsx`). Toma de aquí los gestos de figuras (disperso → ordenado, mosaicos que se llenan, botón → resultado) y úsalos **dentro** del mundo.

## Las 6 reglas que siempre cumplen

1. **Un escenario de color plano por toma.** Cambia en cada corte (polaridad: oscuro ↔ claro ↔ color de marca). Sin fotos de fondo, sin degradados, sin blur. Ese cambio de color es el ritmo.
2. **Una frase arriba a la izquierda** (≈ 100 px a 1080 de ancho, sentence case) y **un solo gráfico héroe** abajo, que ocupa ≥ 60 % del ancho.
3. **La UI se redibuja simplificada con figuras.** Tarjetas, chips (píldoras con ícono), filas, barras, mosaicos, anillos y números grandes, hechos con los tokens reales. Las capturas casi nunca aparecen; si aparecen, van dentro de un marco limpio.
4. **Las figuras cuentan la historia.** Cada gráfico hace *un* gesto que dice la frase:
   - Disperso → ordenado: los chips regados se alinean en lista y unas líneas punteadas se dibujan hacia "un lugar" (Joinee).
   - Mosaicos que se llenan en secuencia (Plata: meses sin intereses).
   - Un rectángulo de color que se transforma en tarjeta (Nebius).
   - Una línea que se dibuja sola con `strokeDashoffset` (gráficas, rutas).
   - Un contador sobre un plato fijo; un anillo que se llena.
   - El cursor llega, se asienta y presiona; el botón se transforma en el resultado.
5. **Un hilo que atraviesa todas las tomas:** la barra de progreso "Week 1 of 4" de Community Sprints o el riel con íconos de DoorDash. Avanza en cada corte y al final **se vuelve el logo**.
6. **Cierre:** el logo hace pop (pequeño → grande con rebote), se acomoda y entra la marca (tracking o letras), luego la frase y la URL. Siempre centrado, en el color de la marca.

## Ritmo y movimiento

- Una toma cada 2–3 s. Los elementos llegan escalonados (0.05–0.3 s entre uno y otro) y **el escenario se llena en ≤ 0.6 s**.
- Curvas: llegar `bezier(.16,1,.3,1)`, pop `back(1.5)`, salir `bezier(.5,0,.75,0)`, latigazo `bezier(.75,0,.15,1)`.
- Entradas de toma: corte duro (la mayoría), subir desde abajo o entrar de lado (0.4 s). La toma anterior se queda debajo mientras entra la nueva.
- Cámara: una deriva mínima (1.0 → 1.035) en las tomas tranquilas. Plato fijo durante conteos, barras o cursor.
- Lo que se mueve siempre tiene una causa visible: una presión, una llegada o un conteo.

## Lista de revisión de cada toma

- [ ] ¿El color de fondo es distinto al de la toma anterior?
- [ ] ¿Hay una sola frase y un solo gráfico héroe?
- [ ] ¿El gráfico *hace* lo que dice la frase, y no solo la ilustra?
- [ ] ¿El hilo (riel o punto) avanzó?
- [ ] ¿El escenario se llenó en ≤ 0.6 s y no quedó medio vacío?
