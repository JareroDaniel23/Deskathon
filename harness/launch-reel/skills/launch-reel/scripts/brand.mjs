#!/usr/bin/env node
// Extrae la identidad visual REAL (tokens CSS, fuentes, botones, radios, curvas) a brand.json.
// Uso:
//   node brand.mjs --url <https://landing> --out <dir>        (CSS computado en un navegador real)
//   node brand.mjs --repo <carpeta local> --out <dir>         (busca :root y @font-face en los .css del repo)
//   node brand.mjs --css a.css b.css --out <dir>              (archivos concretos)
// Nada se inventa: cada valor lleva su fuente. "palette" es una propuesta por nombre de variable que el agente confirma.
import { readFile, writeFile, mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const out = path.resolve(opt("out", "."));
const SKIP = /(^|\/)(node_modules|dist|out|build|\.git|coverage|storybook-static)(\/|$)/;

async function walk(dir, acc = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (SKIP.test(p)) continue;
    if (e.isDirectory()) await walk(p, acc);
    else if (/\.(css|scss)$/.test(e.name)) acc.push(p);
  }
  return acc;
}

function parseCss(text, source) {
  const vars = [], fonts = [], easings = new Set(), radii = new Set();
  for (const block of text.matchAll(/(:root|\[data-[^\]]+\]|html|body)[^{]*\{([^}]*)\}/g)) {
    for (const m of block[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars.push({ name: m[1], value: m[2].trim(), scope: block[1], source });
  }
  for (const f of text.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const fam = f[1].match(/font-family\s*:\s*["']?([^"';]+)/)?.[1];
    const src = f[1].match(/url\(\s*['"]?([^'")]+)/)?.[1];
    if (fam) fonts.push({ family: fam.trim(), src: src ?? null, weight: f[1].match(/font-weight\s*:\s*([^;]+)/)?.[1]?.trim() ?? null, source });
  }
  for (const e of text.matchAll(/cubic-bezier\([^)]+\)/g)) easings.add(e[0].replace(/\s+/g, ""));
  for (const r of text.matchAll(/border-radius\s*:\s*([\d.]+px)/g)) radii.add(r[1]);
  return { vars, fonts, easings: [...easings], radii: [...radii] };
}

const ROLES = [
  ["bg", /^--(bg|background|canvas|page|base)(-0)?$/],
  ["surface", /^--(surface|panel|card|object|elevated)(-1)?$/],
  ["surface2", /^--(surface-2|surface-3|panel-2|raised)$/],
  ["text", /^--(ink|text|fg|foreground|text-primary)$/],
  ["muted", /^--(muted|text-muted|subtle|secondary-text|fg-muted)$/],
  ["accent", /^--(accent|primary|brand|accent-color|color-accent)$/],
  ["border", /^--(border|hairline|divider|line)$/],
  ["success", /^--(success|ok|positive)$/],
  ["warning", /^--(warning|attention|caution)$/],
  ["danger", /^--(danger|error|negative)$/],
];
function guessPalette(vars) {
  const p = {};
  for (const [role, re] of ROLES) {
    const v = vars.find((x) => re.test(x.name) && !/var\(/.test(x.value));
    if (v) p[role] = { value: v.value, from: `${v.name} (${path.basename(v.source)})` };
  }
  return p;
}

async function fromUrl(url) {
  const { chromium } = await import("playwright-core");
  let browser;
  for (const o of [{ channel: "chrome" }, {}]) { try { browser = await chromium.launch({ headless: true, ...o }); break; } catch {} }
  if (!browser) throw new Error("No hay navegador (npx playwright-core install chromium-headless-shell)");
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(url, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
    return await page.evaluate(() => {
      const vars = [], css = [];
      for (const sh of document.styleSheets) {
        let rules; try { rules = sh.cssRules; } catch { continue; }
        for (const r of rules) css.push({ text: r.cssText, source: sh.href || "inline" });
      }
      const rootCs = getComputedStyle(document.documentElement);
      for (const name of [...rootCs].filter((n) => n.startsWith("--"))) vars.push({ name, value: rootCs.getPropertyValue(name).trim(), scope: ":root (computado)", source: location.href });
      const pick = (el) => { const s = getComputedStyle(el); return { text: el.innerText.trim().slice(0, 40), background: s.backgroundColor, color: s.color, radius: s.borderRadius, padding: s.padding, font: `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, border: s.border }; };
      const buttons = [...document.querySelectorAll("button, a[class*=btn], a[class*=button], [role=button]")].filter((b) => b.offsetWidth && b.innerText.trim()).slice(0, 8).map(pick);
      const body = getComputedStyle(document.body);
      return { vars, css, buttons, body: { background: body.backgroundColor, color: body.color, font: body.fontFamily } };
    });
  } finally { await browser.close(); }
}

const result = { vars: [], fonts: [], easings: [], radii: [], buttons: [], body: null, sources: [] };
const merge = (r) => { result.vars.push(...r.vars); result.fonts.push(...r.fonts); result.easings.push(...r.easings); result.radii.push(...r.radii); };

if (opt("url")) {
  const u = await fromUrl(opt("url"));
  result.sources.push(opt("url"));
  result.vars.push(...u.vars);
  for (const c of u.css) merge(parseCss(c.text, c.source));
  result.buttons = u.buttons; result.body = u.body;
}
const files = [];
if (opt("repo")) files.push(...(await walk(path.resolve(opt("repo")))));
const ci = argv.indexOf("--css");
if (ci >= 0) for (let i = ci + 1; i < argv.length && !argv[i].startsWith("--"); i++) files.push(path.resolve(argv[i]));
for (const f of files) {
  if (!(await stat(f)).isFile()) continue;
  const r = parseCss(await readFile(f, "utf8"), f);
  if (r.vars.length || r.fonts.length) { merge(r); result.sources.push(f); }
}
if (!result.sources.length) { console.error("Sin fuentes: usa --url, --repo o --css"); process.exit(2); }

const uniq = (a) => [...new Set(a)];
const byName = new Map();
for (const v of result.vars) if (!byName.has(v.name)) byName.set(v.name, v);
const brand = {
  palette: guessPalette([...byName.values()]),
  fonts: result.fonts.filter((f, i, a) => a.findIndex((g) => g.family === f.family) === i),
  easings: uniq(result.easings).slice(0, 8),
  radii: uniq(result.radii).sort((a, b) => parseFloat(a) - parseFloat(b)),
  buttons: result.buttons,
  body: result.body,
  vars: [...byName.values()].slice(0, 400),
  sources: result.sources,
};
await mkdir(out, { recursive: true });
await writeFile(path.join(out, "brand.json"), JSON.stringify(brand, null, 1) + "\n");
console.log(`brand.json: ${byName.size} variables, ${brand.fonts.length} fuentes, paleta propuesta: ${Object.entries(brand.palette).map(([k, v]) => `${k}=${v.value}`).join(" ")}`);
