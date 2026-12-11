---
name: motion-kit
description: Catálogo de piezas de motion graphics reutilizables para Remotion (chips que pasan de regados a alineados, conectores punteados que se dibujan, punto que se vuelve logo, botón que se transforma en estado, apagar/volver, campana con contador, listas escalonadas, riel-hilo, texto cinético, escenas con fondo). Úsala al construir escenas de un video de producto, al pedir "motion graphics", "animaciones tipo SaaS", "elementos animados" o al escribir Film.tsx en /launch-reel.
---

# motion-kit

Código: `<launch-reel>/studio/src/kit/motion.tsx`, más `camera.tsx` (texto cinético, cámara) y `backgrounds.tsx`. Todas las piezas usan el **tiempo local** de la escena (`useLocal()` dentro de `<Sequence>`) y son deterministas. Tema por escena: `Theme = {fg, muted, card, edge, accent, font, mono}`.

## Cada pieza es un gesto narrativo

| Pieza | Gesto | Úsala para decir |
|---|---|---|
| `ScatterToList` | ítems regados que flotan (`popAt`) y luego se alinean en lista (`at`) | "estaba regado / ahora en un lugar" (usa las mismas posiciones `scatter` en ambas tomas) |
| `Connectors` | líneas punteadas que se dibujan de N orígenes a un destino | "se conecta / se integra / todo llega aquí" |
| `DotToLogo` | punto de color → logo (match cut), con `lift` para subirlo | giro y cierre |
| `PressToDot` | botón presionado que se encoge hasta ser un punto de estado | "apruebas → sigue solo", "un clic → resultado" |
| `OffOn` | contenido que colapsa a una línea y vuelve idéntico | "reinicias / guardas / no se pierde" |
| `Shimmer` | brillo que barre un texto | estados "trabajando", "pensando" |
| `BellCount` | campana que suena y contador que sube en los tiempos dados | avisos, pendientes |
| `Stagger` | hijos que entran escalonados con pop | filas, actividad, solicitudes |
| `Chip`, `Icon` (`ICONS`) | píldora con ícono; set de íconos coherente | herramientas, fuentes, tareas |
| `Scene` | fondo + entrada (`cut`/`rise`/`left`) + deriva + frase con `kicker` (hora o lugar) | cada toma |
| `Rail` | riel con un nodo por toma y un punto que avanza | el hilo de todo el video |
| `Kinetic`, `Track` (camera.tsx) | palabras que suben con máscara / letras que se cierran | frases / nombres |
| `Cursor` (index.tsx) | llega, se asienta y presiona | demostrar una acción |

## Energía (`kit/energy.tsx`)

Regla: cada movimiento es algo que el producto hace. `Burst`, `Confetti`, `Flash` y `Marquee` son la excepción (máx. 1, o ninguno); si dudas, quítalo. `check.mjs` avisa cuando se abusa.

| Pieza | Qué hace | Úsala para |
|---|---|---|
| `Fly` | viaja en arco, se estira con la velocidad y se aplasta al llegar | mensajes que llegan, cosas que se juntan, respuestas que salen del botón |
| `Squash`, `Jelly` | aplastar y rebotar / gelatina tras un golpe | aterrizajes, botones presionados, logo que aparece |
| `Morph` | una figura se vuelve otra (posición, tamaño, radio, color) | rectángulo → tarjeta → punto |
| `Burst`, `Ring` | rayos / onda que se expande | clic, confirmación, acierto |
| `Stamp` | sello que cae girado y golpea | rechazado, aprobado, nuevo |
| `Confetti` | confeti con semilla y gravedad | la victoria (una vez por video) |
| `Flash`, `shakeAt` | destello / temblor de cámara | impactos fuertes (≤ 2 destellos) |
| `Slam` | palabras que caen con golpe; énfasis en el acento | la frase de cada momento |
| `Marquee`, `Stripes` | cinta de texto gigante / franjas que corren | fondos de tarjetas de color (giro, cierre) |
| `Odometer` | dígitos que ruedan con acarreo | contadores |
| `Orbit` | ítems que orbitan un centro | integraciones, opciones |
| `ShotCam`, `Transit` | cámara por toma / entradas y salidas | solo en la variante de tomas sueltas; la base es `World` |

## Patrón de una toma (variante de tomas sueltas; la base es el plano-secuencia de launch-reel ④)

```tsx
const S5 = () => {
  const t = useLocal();
  return (
    <Scene bg={BG.canvas} th={DARK} text={shot('s5').text[0]} dur={shot('s5').dur}>
      <Connectors from={...} to={[520, 1010]} at={0.95} color={DARK.muted} id="s5c" />
      <ScatterToList items={TOOLS} scatter={SCATTER} th={DARK} at={0.25} />
      {/* el héroe: UI redibujada con tokens */}
    </Scene>
  );
};
```

En `Film` va un `<Sequence>` por toma con 0.45 s de traslape (la anterior se queda debajo mientras entra la nueva), y `<Rail>` encima de todo. Ejemplo completo: `~/Documents/launch-reel-videos/phantom/src/Film.tsx` (v4).

## Reglas

- El gráfico **hace** lo que dice la frase, con al menos un impacto o una deformación sincronizados.
- Repite objetos entre tomas: los mismos chips, la misma ventana o el mismo punto. La repetición es la historia.
- Curvas desde `E` (arrive, pop, exit, whip, drift); nunca `interpolate` sin easing.
- Si falta una pieza, escríbela en el mismo estilo: una función del tiempo y props de tema.
