# Sonido (paso aparte, subagente "sonido")

Va **después de que la imagen está aprobada**: el sonido se ajusta a la imagen, nunca al revés. Vive en `src/Sound.tsx`; `Master.tsx` junta `Film` (imagen) + `Voice` (voz) + `Sound` (efectos). Método del taller de videos (skill `sonido`, `MOTION.md#Sonido`).

## Flujo
1. **Lista de eventos.** Recorre `src/Film.tsx` y `src/story.json`: cada corte con latigazo, golpe (`<Hit>`), algo que aterriza o se fija (`Stamp`, `Morph`), un clic (`Cursor`), un número que rueda, un error. Anota su **segundo absoluto de impacto** (`toma.from` + segundo dentro de la toma). Sin causa visible no hay efecto.
2. **Buscar** por rol: `node <skill>/scripts/sfx.mjs roles`, luego `list <rol> --max-dur 2` (da id, duración, **pico en ms** y forma). Haz varias consultas si un evento pide capas (whoosh + hit).
3. **Copiar** solo los elegidos: `node <skill>/scripts/sfx.mjs pick <p> <id> <id>…`. Si un golpe se repite, elige otra muestra.
4. **Sincronía.** `<Sfx id at={impacto} peak={pico_ms} />`: `peak` adelanta el arranque para que el pico caiga en el cuadro del impacto, no al inicio del sonido.
5. **Mezcla.** La voz manda. Efectos con `volume` 0.25–0.45; 0.2–0.3 si suenan encima de la voz (`src/vo.json` dice cuándo habla). Nada fuerte sobre una palabra clave.
6. **Cuántos.** Uno por evento con causa, nunca uno en cada corte: 10–16 en un pitch de 30–40 s.

```tsx
import React from 'react';
import {Sfx} from './kit/audio';
export const Sound: React.FC = () => (
  <>
    <Sfx id="whoosh-012" at={2.1} peak={180} />
    <Sfx id="hit-044" at={6.4} peak={35} volume={0.4} />
  </>
);
```

## No hagas
- Sintetizar o descargar efectos: todo sale del paquete del estudio.
- Copiar una categoría entera "por si acaso".
- Editar `Film.tsx`.
- Licencia: el paquete viene de packs del taller; estar en la biblioteca no demuestra licencia (anótalo como "no verificada" si se publica).
