#!/usr/bin/env node
// Reparte la película entre varios animadores que trabajan a la vez: cada uno anima un tramo del guion.
// Uso: node parts.mjs <proyecto> [--n 3]
// Escribe:
//   src/look.ts          paleta y fuentes compartidas (de brand.json y public/fonts); todos los tramos importan de aquí
//   src/parts/PartN.tsx  un archivo por tramo (vacío: lo escribe su animador)
//   src/Film.tsx         junta los tramos en orden (cada <Shot id> se coloca solo con los tiempos de story.json)
// Imprime los tramos: qué tomas y qué segundos le tocan a cada animador.
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";

const dir = path.resolve(process.argv[2] || ".");
const ni = process.argv.indexOf("--n");
const story = JSON.parse(await readFile(path.join(dir, "src/story.json"), "utf8"));
const shots = [...story.shots].sort((a, b) => a.from - b.from);
const n = Math.max(1, Math.min(ni >= 0 ? Number(process.argv[ni + 1]) : 3, Math.floor(shots.length / 3) || 1));

// Tramos seguidos con duración parecida (se corta donde el tiempo acumulado cruza cada tercio).
const total = shots.reduce((a, s) => a + s.dur, 0);
const blocks = Array.from({ length: n }, () => []);
let acc = 0;
for (const s of shots) {
  const k = Math.min(n - 1, Math.floor(((acc + s.dur / 2) / total) * n));
  blocks[k].push(s);
  acc += s.dur;
}
const parts = blocks.filter((b) => b.length);

// Paleta y fuentes compartidas.
const brand = JSON.parse(await readFile(path.join(dir, "brand.json"), "utf8").catch(() => "{}"));
const pal = Object.fromEntries(Object.entries(brand.palette ?? {}).map(([k, v]) => [k, String(v?.value ?? v)]).filter(([, v]) => /^#|^rgb|^hsl|^oklch/.test(v)));
const fontFiles = (await readdir(path.join(dir, "public/fonts")).catch(() => [])).filter((f) => /\.(woff2?|ttf|otf)$/i.test(f));
const family = brand.fonts?.find((f) => f.file)?.family ?? brand.fonts?.[0]?.family ?? null;
const isMono = (f) => /mono|code/i.test(f);
const text = fontFiles.filter((f) => !isMono(f) && !/italic/i.test(f)), mono = fontFiles.filter(isMono);
// Cada archivo se carga con SU peso (el de brand.json o el de su nombre). Si todos se declaran como «100 900»,
// el último pisa a los demás y todo el video sale con la letra delgada.
const NAMED = [[/thin|hairline/i, 100], [/extra-?light|ultra-?light/i, 200], [/light/i, 300], [/semi-?bold|demi/i, 600], [/extra-?bold|ultra-?bold/i, 800], [/bold/i, 700], [/black|heavy/i, 900], [/medium/i, 500], [/regular|normal|book|roman/i, 400]];
const weightOf = (f) => {
  const w = String(brand.fonts?.find((x) => x.file?.endsWith("/" + f))?.weight ?? "").trim();
  if (/^\d{3}\s+\d{3}$/.test(w)) return w;                       // fuente variable: su rango real
  if (/^\d{3}$/.test(w)) return w;
  if (/var(iable)?|wght/i.test(f)) return "100 900";
  if (w === "bold") return "700";
  return String(NAMED.find(([re]) => re.test(f))?.[1] ?? 400);
};
const load = (files, fam) => {
  const seen = new Set();
  return files.map((f) => [f, weightOf(f)]).filter(([, w]) => !seen.has(w) && seen.add(w)).slice(0, 6)
    .map(([f, w]) => `loadFont({family: ${JSON.stringify(fam)}, url: staticFile(${JSON.stringify("fonts/" + f)}), weight: '${w}'});`).join("\n");
};
// Peso de la frase grande: el más grueso que la marca trae (hasta 800); si es variable o no se sabe, 700.
const weights = text.map(weightOf).filter((w) => /^\d{3}$/.test(w)).map(Number);
const sayWeight = weights.length ? Math.max(...weights.filter((w) => w <= 800), Math.min(...weights)) : 700;
const look = `// Aspecto compartido por todos los tramos de la película: paleta y fuentes. Los tramos importan de aquí
// (import {C, FONT, MONO} from '../look') y no definen colores ni fuentes propios.
// El director completa o corrige los colores con la sección «Mundo» de script.md antes de lanzar a los animadores.
import {staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';

${text.length && family ? load(text, family) : "// (sin fuente propia en public/fonts: se usa la de respaldo)"}
${mono.length ? load(mono, "Marca Mono") : ""}

export const C = {
  bg: ${JSON.stringify(pal.bg ?? pal.background ?? "#0e0e12")},
  surface: ${JSON.stringify(pal.surface ?? "#1a1a22")},
  text: ${JSON.stringify(pal.text ?? pal.fg ?? "#f2f2f5")},
  muted: ${JSON.stringify(pal.muted ?? pal.textMuted ?? "#9a9aa8")},
  accent: ${JSON.stringify(pal.accent ?? "#7c8cff")},
  border: ${JSON.stringify(pal.border ?? "#2a2a36")},
  onAccent: '#ffffff', // texto encima del acento
  paper: '#f6f5f1',    // fondo claro, si la historia lo pide
  alarm: '#ff5a6e',    // rojo de estado, solo si la historia lo pide
  ok: '#3ddc97',       // verde de estado, solo si la historia lo pide
};
export const FONT = ${JSON.stringify(text.length && family ? `"${family}", "Inter Tight", system-ui, sans-serif` : `"Inter Tight", system-ui, sans-serif`)};
// La frase grande de cada toma se ve igual en todos los tramos: <Say {...SAY} id=… color={C.text} />
export const SAY = {font: FONT, weight: ${sayWeight}} as const;
export const MONO = ${JSON.stringify(mono.length ? `"Marca Mono", ui-monospace, monospace` : `ui-monospace, "SF Mono", Menlo, monospace`)};
`;
await mkdir(path.join(dir, "src/parts"), { recursive: true });
await writeFile(path.join(dir, "src/look.ts"), look);
for (let i = 0; i < parts.length; i++) {
  await writeFile(path.join(dir, `src/parts/Part${i + 1}.tsx`), `// Tramo ${i + 1} de ${parts.length}: tomas ${parts[i].map((s) => s.id).join(", ")}. Lo escribe su animador.
import React from 'react';
export const Part${i + 1}: React.FC = () => null;
`);
}
await writeFile(path.join(dir, "src/Film.tsx"), `// La película: ${parts.length} tramos animados en paralelo, juntos en orden. Cada <Shot id> se coloca solo
// con los tiempos de story.json, así que aquí no hay tiempos ni contenido: eso vive en src/parts/.
import React from 'react';
import './look';
${parts.map((_, i) => `import {Part${i + 1}} from './parts/Part${i + 1}';`).join("\n")}

export const Film: React.FC = () => (
  <>
${parts.map((_, i) => `    <Part${i + 1} />`).join("\n")}
  </>
);
`);
console.log(`${parts.length} tramos (aspecto compartido en src/look.ts):`);
parts.forEach((b, i) => {
  const from = b[0].from, to = b[b.length - 1].from + b[b.length - 1].dur;
  const prev = parts[i - 1]?.at(-1)?.id, next = parts[i + 1]?.[0]?.id;
  console.log(`PARTE ${i + 1} → src/parts/Part${i + 1}.tsx · ${from.toFixed(1)}–${to.toFixed(1)} s · tomas: ${b.map((s) => s.id).join(", ")}${prev ? ` · viene de «${prev}»` : ""}${next ? ` · sigue «${next}»` : ""}${i === parts.length - 1 ? " · la última toma lleva last" : ""}`);
});
