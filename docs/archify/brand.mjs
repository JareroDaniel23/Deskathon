#!/usr/bin/env node
// Aplica la marca Deskathon Studio (paleta y fuentes de YaCayo) a un HTML de Archify.
// Uso: node docs/archify/brand.mjs docs/archify/studio.html
// Correr después de cada `archify finalize`: incrusta las fuentes y la hoja yacayo.css,
// marca <html data-brand="yacayo"> y fija el preset signal-flow. Es idempotente.
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const target = process.argv[2];
if (!target) { console.error('Uso: node brand.mjs <archivo.html>'); process.exit(1); }

const font = (family, file, weight) => {
  const b64 = readFileSync(path.join(here, 'brand/fonts', file)).toString('base64');
  return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
};
const fonts = [
  font('Bricolage Grotesque', 'bricolage-grotesque-latin-700-normal.woff2', 700),
  font('Bricolage Grotesque', 'bricolage-grotesque-latin-800-normal.woff2', 800),
  font('Geist Sans', 'geist-sans-latin-400-normal.woff2', 400),
  font('Geist Sans', 'geist-sans-latin-500-normal.woff2', 500),
  font('Geist Sans', 'geist-sans-latin-600-normal.woff2', 600),
  font('Geist Mono', 'geist-mono-latin-500-normal.woff2', '400 600'),
].join('\n');
const css = readFileSync(path.join(here, 'brand/yacayo.css'), 'utf8');
const block = `<style id="deskathon-brand">\n${fonts}\n${css}\n</style>`;

let html = readFileSync(target, 'utf8');
html = html.replace(/<style id="deskathon-brand">[\s\S]*?<\/style>\n?/, '');
html = html.replace('</head>', `${block}\n</head>`);
html = html.replace(/<html([^>]*?)\sdata-brand="[^"]*"/, '<html$1');
html = html.replace(/<html([^>]*)>/, (m, attrs) => `<html${attrs.replace(/data-preset="[^"]*"/, 'data-preset="signal-flow"')} data-brand="yacayo">`);
writeFileSync(target, html);
console.log(`Marca aplicada a ${target} (${Math.round(html.length / 1024)} KB)`);
