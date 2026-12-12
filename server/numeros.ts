// Números en palabras (español) para la voz: ElevenLabs a veces lee "4203" en inglés si le llegan dígitos.
// El guion conserva los dígitos (así los revisa check.mjs contra facts.json); solo el texto hablado se convierte.
const U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
  'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis',
  'veintisiete', 'veintiocho', 'veintinueve'];
const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

function below1000(n: number, fem: boolean): string {
  if (n === 100) return 'cien';
  const c = Math.floor(n / 100), r = n % 100;
  let out = c ? C[c] : '';
  if (fem && c > 1) out = out.replace(/ientos$/, 'ientas');
  if (r) {
    let w = r < 30 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' y ' + U[r % 10] : '');
    if (fem) w = w.replace(/(^|\s|veinti)uno$/, '$1una');
    else w = w.replace(/(^|\s)uno$/, '$1un').replace(/veintiuno$/, 'veintiún');
    out = (out ? out + ' ' : '') + w;
  }
  return out;
}

export function enPalabras(n: number, fem = false, antesDeNombre = false): string {
  if (!Number.isFinite(n)) return String(n);
  if (n < 0) return 'menos ' + enPalabras(-n, fem, antesDeNombre);
  n = Math.floor(n);
  if (n === 0) return 'cero';
  const parts: string[] = [];
  const mill = Math.floor(n / 1e6), miles = Math.floor((n % 1e6) / 1000), rest = n % 1000;
  if (mill) parts.push(mill === 1 ? 'un millón' : below1000(mill, false).replace(/uno$/, 'un') + ' millones');
  if (miles) parts.push(miles === 1 ? 'mil' : below1000(miles, fem) + ' mil');
  if (rest) parts.push(below1000(rest, fem));
  let s = parts.join(' ');
  if (!fem && !antesDeNombre && rest % 10 === 1 && rest % 100 !== 11) s = s.replace(/\bun$/, 'uno').replace(/veintiún$/, 'veintiuno');
  return s;
}

const FEM_NEXT = /^(personas?|estrellas?|líneas?|horas?|veces|versiones?|semanas?|empresas?|tiendas?|citas?|llamadas?|apps?|páginas?|pruebas?|dependencias?|descargas?|funciones?|ciudades?)\b/i;

/** Convierte cifras de un texto a palabras: 4203 → cuatro mil doscientos tres; 0,21 s → cero coma veintiuno segundos; 99 % → noventa y nueve por ciento. */
export function hablar(texto: string): string {
  return texto
    .replace(/\bv(\d+(?:\.\d+)+)\b/gi, (_, v: string) => 'versión ' + v.split('.').map((x) => enPalabras(Number(x))).join(' punto '))
    .replace(/(\d+)\s?%/g, (_, n) => enPalabras(Number(n)) + ' por ciento')
    .replace(/(\d+),(\d+)(\s?s\b)?/g, (_, a, b, s) => enPalabras(Number(a)) + ' coma ' + enPalabras(Number(b)) + (s ? ' segundos' : ''))
    .replace(/\b(\d{1,3}(?:\.\d{3})+|\d+)\b(\s+)?(\S+)?/g, (m, num: string, sp = '', next = '') => {
      const n = Number(num.replace(/\./g, ''));
      return enPalabras(n, FEM_NEXT.test(next), /^[a-záéíóúñ]/i.test(next)) + (next ? sp + next : sp);
    });
}
