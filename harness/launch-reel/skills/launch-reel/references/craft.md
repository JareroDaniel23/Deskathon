# Oficio: repertorio para un video de producto con voz (30–40 s)

**Es un pitch: en los primeros 10 s la voz dice el dolor y nombra el producto diciendo qué es** (quien lo ve debe poder explicarlo con lo que oyó en esos 10 s). Después, 2 o 3 pruebas en la UI real, y el cierre. Nada de introducciones atmosféricas antes de decir de qué se trata.

Esto no es una plantilla: es el repertorio del que eliges. El video lo decides tú (Opus) a partir del producto: qué hace, para quién, cómo se siente su marca. Si al terminar el video serviría para otra app cambiando el logo, está mal.
La meta no es esconder la IA: es que se note el criterio. Ni circo ni sutilezas. (Base: la gramática de motion del taller de videos de Carlos.)

## La historia la lleva la voz
- El narrador cuenta **qué hace el producto y por qué importa** en 30–40 s. Escribe como habla una persona, no como un anuncio: frases cortas, presente, tú. Una idea por frase.
- La pantalla **no repite la voz**: muestra la prueba (la UI real, el número, el gesto). El texto en pantalla es poco y solo cuando suma (un dato, una palabra clave, el nombre, el llamado).
- Estructura: la que pida este producto. Opciones (elige o mezcla, no las recorras todas): observación y contraste · pregunta y demostración · antes y después · un día con alguien · el proceso de cómo funciona · la historia de cómo se construyó · el código que se vuelve producto.

## Transiciones: las decide la voz
| Si la voz dice | Relación | Qué pasa en pantalla |
|---|---|---|
| "porque", "entonces" | Causa | Un objeto golpea o empuja, y eso crea lo siguiente |
| "pero", "en cambio" | Contraste | Corte seco: lo mismo se voltea o se invierte |
| "y", "además" | Suma | Sin transición: se agrega algo al mismo cuadro |
| "es decir", "por ejemplo" | Detalle | La cámara entra al objeto y seguimos adentro |
| "en resumen" | Cierre | Todo lo anterior se comprime en un solo objeto |
| Tema nuevo | Salto | Un objeto del video sale y arrastra a la escena nueva |

El último punto de atención de una escena es el primero de la siguiente. Las transiciones usan el material del tema (en un video de pagos, el comprobante; en uno de código, la línea).

## Cámara (repertorio)
- **Push-in** lento hacia lo que importa mientras la voz lo nombra; **pull-out** para revelar contexto ("y todo esto…").
- **Latigazo** (whip) para saltar de lugar o de tiempo; **match cut** cuando dos cosas comparten forma.
- **Entrar al objeto** (zoom a través de un botón, una ventana, un punto) para pasar al detalle.
- **Rampa de velocidad**: rápido → lento justo en el momento clave (el clic, el número que cambia), y vuelve a velocidad.
- **Rack de foco / profundidad**: lo de atrás desenfocado cuando el primer plano habla.
- **Plano secuencia** por un mundo del producto (`kit/camera.tsx`, `<World>`) cuando hay lugares que recorrer.
- Presupuesto: un movimiento de cámara a la vez; después de cada llegada, 12–24 cuadros de quietud.

## Cada momento
1. Un protagonista hace la acción grande.
2. Uno o dos vecinos reaccionan (los empuja, tapa, arrastra), después y con menos fuerza.
3. Lo demás se queda quieto. Solo un texto a la vez.

## Énfasis
1. **Normal:** la voz, y la pantalla muestra la prueba.
2. **Palabra clave:** el objeto actúa lo que significa la palabra ("crece" crece, "borra" borra). El gesto empieza unos cuadros antes de la palabra y el impacto cae justo en ella.
3. **Idea central:** pantalla completa, máximo 3 por video, con un respiro antes.

## Principios
Anticipación (avisa antes del golpe), puesta en escena (una sola cosa manda), acción solapada (lo golpeado reacciona unos cuadros después), peso (lo pesado tarda en arrancar y frenar; no todo usa el mismo spring), exageración solo en los golpes de nivel 3.

## Sonido
- La voz manda (-16 LUFS); los efectos acompañan (volumen 0.3–0.5).
- Un efecto por evento con causa visible: whoosh en un latigazo, hit cuando algo se fija, click en el cursor, pop cuando aparece un elemento, glitch en un error, riser antes del momento clave.
- El impacto cae cuando el objeto se fija, no cuando arranca (usa `peak` de `sfx.mjs`).
- Si un golpe se repite, usa otra muestra. Nunca un efecto en cada corte.

## Prohibido por defecto
- La misma estructura de siempre: contador gigante + punto que se vuelve logo + cursor que presiona el botón final. Solo si este producto lo pide.
- Repetir el mismo revelado en varias frases; desenfoque y fundido como salida común; adornos que no cambian nada.
- Redibujar la UI con cajas grises: usa la captura real del producto (recórtala, acércate, recórrela).
