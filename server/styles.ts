// Los tres estilos que puede elegir el usuario antes de animar. `direction` va tal cual al animador.
export const STYLES = {
  plano: {
    label: 'Plano secuencia',
    direction: 'Estilo "Plano secuencia": un solo mundo continuo; la cámara viaja entre lugares con latigazos y acercamientos, sin cortes duros. Fondos que cambian con el momento de la historia. Es el estilo del ejemplo ya-cayo.',
  },
  producto: {
    label: 'Producto de cerca',
    direction: 'Estilo "Producto de cerca": la interfaz real es la protagonista. Primeros planos de la captura de la página y de las imágenes del usuario (pantallas, botones, números), cortes rápidos entre detalles, fondo plano del color de la marca y textos cortos encima. Poca ilustración inventada.',
  },
  tipografia: {
    label: 'Tipografía',
    direction: 'Estilo "Tipografía": las frases son la imagen. Palabras grandes con las fuentes de la marca que llenan la pantalla, entran al ritmo y cambian de tamaño y color con el beat; cortes secos; casi sin interfaz, solo el logo y un detalle de producto en el clímax.',
  },
} as const;
export type StyleId = keyof typeof STYLES;
export const isStyle = (v: unknown): v is StyleId => typeof v === 'string' && v in STYLES;
