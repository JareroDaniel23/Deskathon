// Formatos de video que puede elegir el usuario en el formulario. `id` va al guionista (references/formats.md).
export const FORMATS = {
  auto: {label: 'Automático', direction: 'Formato: auto. Que el guionista elija entre dia, codigo y publico según references/formats.md y lo diga en script.md.'},
  dia: {label: 'Un día con tu producto', direction: 'Formato: dia ("Un día con tu producto").'},
  codigo: {label: 'Del código al producto', direction: 'Formato: codigo ("Del código al producto"): arranca en el código real de facts.code y lo transforma en la interfaz.'},
  publico: {label: 'Hecho en público', direction: 'Formato: publico ("Hecho en público"): la historia de cómo se construyó con facts.history.'},
} as const;
export type FormatId = keyof typeof FORMATS;
export const isFormat = (v: unknown): v is FormatId => typeof v === 'string' && v in FORMATS;
