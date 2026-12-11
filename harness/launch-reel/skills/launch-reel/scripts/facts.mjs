#!/usr/bin/env node
// Verdad de base: copia AL PIE DE LA LETRA lo que el producto dice de sí mismo, para que el video no invente.
// Uso:
//   node facts.mjs --repo <carpeta local | owner/repo> [--landing <captura.json de capture.mjs>] --out <dir>
// Escribe facts.json: { name, description, sources[], lines[{text, source}], numbers[] }.
// check.mjs exige que todo texto en pantalla salga de script.md y que cada número aparezca aquí.
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const repo = opt("repo"), out = path.resolve(opt("out", "."));
if (!repo) { console.error("Uso: node facts.mjs --repo <carpeta|owner/repo> [--landing captura.json] --out <dir>"); process.exit(2); }

const exists = (p) => access(p).then(() => true, () => false);
const docs = [];
let pkg = null, meta = {};

if (await exists(repo)) {
  const root = path.resolve(repo);
  for (const f of ["README.md", "readme.md", "PRODUCT.md", "docs/README.md"]) {
    if (await exists(path.join(root, f))) docs.push({ source: f, text: await readFile(path.join(root, f), "utf8") });
  }
  if (await exists(path.join(root, "package.json"))) pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
  meta = { name: pkg?.productName || pkg?.name || path.basename(root), description: pkg?.description ?? null };
} else if (/^[\w.-]+\/[\w.-]+$/.test(repo)) {
  // API pública de GitHub: con GITHUB_TOKEN/GH_TOKEN si existe; si no, sin autenticar (60 consultas/h bastan).
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const gh = async (route, raw = false) => {
    const res = await fetch(`https://api.github.com/${route}`, { headers: {
      Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "User-Agent": "launch-reel", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
    if (!res.ok) throw new Error(`GitHub ${res.status} en ${route}`);
    return res.text();
  };
  let info;
  try { info = JSON.parse(await gh(`repos/${repo}`)); }
  catch (e) { console.error(`No pude leer el repo ${repo} (¿es público?): ${e.message}`); process.exit(1); }
  meta = { name: info.name, description: info.description, homepage: info.homepage || null, topics: info.topics, stars: info.stargazers_count };
  docs.push({ source: "README (GitHub)", text: await gh(`repos/${repo}/readme`, true).catch(() => "") });
  try { pkg = JSON.parse(await gh(`repos/${repo}/contents/package.json`, true)); } catch {}
} else {
  console.error(`No existe la carpeta ni parece owner/repo: ${repo}`); process.exit(2);
}

// Limpieza mínima: quita HTML, badges, bloques de código y tablas; conserva frases tal cual.
const lines = [];
for (const d of docs) {
  const clean = d.text.replace(/```[\s\S]*?```/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  for (let raw of clean.split("\n")) {
    raw = raw.replace(/^\s*(#+|[-*]|\d+\.)\s*/, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*|__|`/g, "").trim();
    if (raw.length < 3 || raw.startsWith("|")) continue;
    lines.push({ text: raw, source: d.source });
  }
}
if (opt("landing")) {
  const cap = JSON.parse(await readFile(path.resolve(opt("landing")), "utf8"));
  for (const v of Object.values(cap.meta ?? {})) if (typeof v === "string" && v) lines.push({ text: v, source: `landing meta (${cap.url})` });
  for (const a of cap.anchors ?? []) lines.push({ text: a.text, source: `landing ${a.tag} (${cap.url})` });
}
if (pkg?.description) lines.push({ text: pkg.description, source: "package.json" });

const numbers = [...new Set(lines.flatMap((l) => l.text.match(/\d[\d.,]*\s?(%|ms|s|min|h|MB|KB|GB|x)?/g) ?? []).map((s) => s.trim()))];
const facts = { ...meta, stack: pkg ? Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).slice(0, 40) : [], sources: docs.map((d) => d.source), lines, numbers };
await mkdir(out, { recursive: true });
await writeFile(path.join(out, "facts.json"), JSON.stringify(facts, null, 1) + "\n");
console.log(`facts.json: ${lines.length} frases, ${numbers.length} números, fuentes: ${facts.sources.join(", ")}`);
