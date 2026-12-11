---
name: backgrounds
description: Genera el set de fondos de un video (degradados lineales animados, malla de luz, grano y retículas) a partir de la paleta de una marca, con un nombre narrativo por fondo (night, dawn, brand, canvas, paper, relief, accent) y una hoja PNG para elegirlos. Úsala cuando pidan "fondos", "backgrounds", "gradients", "degradados" para un video o reel, o antes de escribir las escenas de /launch-reel.
---

# backgrounds

El código vive en `<launch-reel>/studio/src/kit/backgrounds.tsx`, donde `<launch-reel>` es la carpeta `../launch-reel` junto a esta skill. Allí están `Background`, `presets(palette)`, `Grain`, `mixHex` y `alpha`.

1. Consigue la paleta: `bg`, `surface`, `ink` (texto), `accent`, `brand` (color de marca para fondos) y `brand2` (su versión clara, opcional). Sácala de `brand.json` (paso ② de launch-reel) o del CSS del producto. No la inventes.
2. Genera y mira la hoja:
   ```bash
   node <launch-reel>/scripts/bg-sheet.mjs <proyecto> --palette '{"bg":"#0a0a0a","surface":"#141414","ink":"#ededed","accent":"#c6f135","brand":"#1a1830","brand2":"#e4e2f7"}'
   ```
   Lee `<proyecto>/review/backgrounds.png` con Read.
3. Asigna un fondo a cada beat según la emoción, no al azar:

| Fondo | Emoción / beat | Notas |
|---|---|---|
| `night` | Tensión, el problema, de noche | Malla oscura con luz de marca arriba |
| `dawn` | Pregunta, espera, "¿y ahora?" | Luz que sube desde abajo |
| `brand` | Giro: aparece el producto o el logo | Lineal de marca que gira despacio |
| `canvas` | El producto funcionando | Oscuro con retícula de puntos |
| `paper` | Claridad, datos, prueba | Claro y casi plano |
| `relief` | Alivio, "todo sigue ahí", resultado | Claro con luz blanca |
| `accent` | Un golpe (una sola vez) | Solo si la marca permite el acento de fondo |

4. Úsalos en la escena: `<Scene bg={presets(P).night} ...>`, o ajusta uno: `{...presets(P).canvas, grid: null}`.

Reglas: cambia de fondo en cada corte (sube o baja la polaridad); el grano va entre 0.05 y 0.10; el texto tiene que tener contraste ≥ 4.5 sobre el punto más claro del fondo. Si la marca reserva el acento para estados (como Phantom), no uses `accent` de fondo.
