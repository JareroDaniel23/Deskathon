// Escala del video (1080 × 1920): tamaños, espacios y radios con nombre. Solo medidas: los colores y las
// fuentes salen siempre de la marca (brand.json). Si un valor no está aquí, no va en la película.
// Idea tomada de un sistema de diseño de producto: pocos roles de texto con tamaño/interlineado/peso fijos,
// una escalera de espaciado con ritmo de 8 y radios concéntricos.

/** Roles de texto: [tamaño px, interlineado, peso, tracking em]. */
export const TYPE = {
  number: [560, 0.86, 800, -0.04],  // el número gigante del plano (Odometer)
  hero: [200, 0.92, 800, -0.035],   // una o dos palabras que llenan el plano
  display: [150, 0.96, 800, -0.03], // la frase del plano cuando es corta (≤ 3 palabras)
  title: [120, 1.0, 800, -0.025],   // la frase del plano (la más usada)
  headline: [88, 1.08, 700, -0.02], // segunda línea, subtítulo de la frase
  body: [56, 1.25, 500, -0.01],     // texto dentro de la UI (mensajes, filas, tarjetas)
  support: [44, 1.3, 500, 0],       // metadatos de la UI (hora, estado, etiqueta)
  micro: [40, 1.2, 600, 0.01],      // lo más chico que se lee en un teléfono
  code: [44, 1.35, 500, 0],         // código, con la mono de la marca
} as const;
export type TypeRole = keyof typeof TYPE;

/** Estilo de un rol: fontSize, lineHeight, fontWeight y letterSpacing. */
export const type = (role: TypeRole): React.CSSProperties => {
  const [fontSize, lineHeight, fontWeight, ls] = TYPE[role];
  return {fontSize, lineHeight, fontWeight, letterSpacing: `${ls}em`};
};

/** Escalera de espacios (ritmo de 8). Padding, gap, márgenes y distancias entre bloques salen de aquí. */
export const SPACE = {xs: 16, sm: 24, md: 40, lg: 64, xl: 96, xxl: 144} as const;

/** Radios: el interior de una caja es el exterior menos su padding (concéntricos). */
export const RADIUS = {ctl: 20, card: 36, panel: 56, pill: 999} as const;
export const inner = (outer: number, pad: number) => Math.max(8, outer - pad);

/** Márgenes seguros del formato vertical (la UI de Reels/TikTok tapa abajo y a la derecha). */
export const SAFE = {x: 80, top: 160, bottom: 240} as const;

/** Zonas para la frase del plano: arriba, centro o abajo (y de cada zona, el top en px). */
export const ZONE = {top: 260, center: 760, bottom: 1300} as const;

/** Trazos: línea fina y línea marcada. */
export const STROKE = {hair: 3, rule: 6} as const;

/** Una sola sombra, solo para lo que flota (una tarjeta que cae, un mensaje que llega). */
export const SHADOW = '0 24px 60px rgba(0,0,0,.28)';
