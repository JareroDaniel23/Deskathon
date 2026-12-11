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
  try {
    const log = execFileSync("git", ["-C", root, "log", "--format=%ad\t%s", "--date=short"], { encoding: "utf8" }).trim().split("\n").map((l) => l.split("\t"));
    const first = log[log.length - 1];
    const days = Math.max(1, Math.round((Date.now() - Date.parse(first[0])) / 864e5));
    meta.history = { commits: log.length, first_commit: first[0], first_message: first[1], days, milestones: log.filter(([, m]) => /^(feat|add|launch|release|v\d|first|init|mvp|ship)/i.test(m)).slice(0, 14).map(([date, message]) => ({ date, message })) };
    docs.push({ source: "historia del repo", text: [`${log.length} commits`, `${days} días desde el primer commit`, `Primer commit: ${first[1]}`, ...meta.history.milestones.map((m) => m.message)].join("\n") });
  } catch { /* no es repo git */ }
  try {
    const files = execFileSync("git", ["-C", root, "ls-files"], { encoding: "utf8" }).split("\n").filter((f) => /^(src|lib|app)\/.+\.(ts|js|mjs|py|go|rs)$/.test(f) && !/test|spec|\.d\.ts/.test(f));
    const picks = files.sort((a, b) => a.split("/").length - b.split("/").length).slice(0, 2);
    if (picks.length) meta.code = await Promise.all(picks.map(async (p) => ({ path: p, text: (await readFile(path.join(root, p), "utf8")).split("\n").slice(0, 60).join("\n") })));
  } catch { /* sin código legible */ }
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
  const ghRes = (route) => fetch(`https://api.github.com/${route}`, { headers: { Accept: "application/vnd.github+json", "User-Agent": "launch-reel", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const lastPage = (res) => Number(/[?&]page=(\d+)>; rel="last"/.exec(res.headers.get("link") ?? "")?.[1] ?? 0);
  let info;
  try { info = JSON.parse(await gh(`repos/${repo}`)); }
  catch (e) { console.error(`No pude leer el repo ${repo} (¿es público?): ${e.message}`); process.exit(1); }
  meta = { name: info.name, description: info.description, homepage: info.homepage || null, topics: info.topics, stars: info.stargazers_count };
  docs.push({ source: "README (GitHub)", text: await gh(`repos/${repo}/readme`, true).catch(() => "") });
  try { pkg = JSON.parse(await gh(`repos/${repo}/contents/package.json`, true)); } catch {}
  // Historia del repo (formato «Hecho en público»): commits, primer commit, hitos, releases.
  try {
    const r1 = await ghRes(`repos/${repo}/commits?per_page=1`);
    const total = lastPage(r1) || (await r1.json()).length;
    const recent = JSON.parse(await gh(`repos/${repo}/commits?per_page=100`));
    const firstPage = total > 100 ? JSON.parse(await gh(`repos/${repo}/commits?per_page=1&page=${total}`)) : recent.slice(-1);
    const first = firstPage[firstPage.length - 1];
    const rc = await ghRes(`repos/${repo}/contributors?per_page=1&anon=1`);
    const contributors = lastPage(rc) || (await rc.json().catch(() => [])).length;
    const releases = JSON.parse(await gh(`repos/${repo}/releases?per_page=5`).catch(() => "[]")).map((x) => ({ tag: x.tag_name, name: x.name, date: x.published_at?.slice(0, 10) }));
    const msg = (c) => c.commit.message.split("\n")[0].trim();
    const all = [...recent, ...(first && !recent.some((c) => c.sha === first.sha) ? [first] : [])];
    const milestones = all.filter((c) => /^(feat|add|launch|release|v\d|first|init|initial|mvp|ship|deploy)/i.test(msg(c)) || c === first)
      .slice(0, 14).map((c) => ({ date: c.commit.author.date.slice(0, 10), message: msg(c) }));
    const firstDate = first?.commit.author.date.slice(0, 10) ?? info.created_at?.slice(0, 10);
    const days = firstDate ? Math.max(1, Math.round((Date.now() - Date.parse(firstDate)) / 864e5)) : null;
    meta.history = { commits: total, first_commit: firstDate, first_message: first ? msg(first) : null, days, contributors, stars: info.stargazers_count, releases, milestones };
    docs.push({ source: "historia del repo", text: [
      `${total} commits`, days ? `${days} días desde el primer commit` : "", `${contributors} ${contributors === 1 ? "persona" : "personas"}`,
      `${info.stargazers_count} estrellas`, first ? `Primer commit: ${msg(first)}` : "",
      ...milestones.map((m) => m.message), ...releases.map((r) => r.name || r.tag),
    ].filter(Boolean).join("\n") });
  } catch (e) { console.error(`(sin historia del repo: ${e.message})`); }
  // Código real (formato «Del código al producto»): 2 archivos centrales, primeras 60 líneas.
  try {
    const tree = JSON.parse(await gh(`repos/${repo}/git/trees/${info.default_branch}?recursive=1`)).tree ?? [];
    const score = (f) => {
      if (f.type !== "blob" || !/\.(tsx?|jsx?|mjs|py|go|rs|rb|swift|kt|php|cs)$/.test(f.path)) return -1;
      if (/(^|\/)(node_modules|dist|build|vendor|\.next|coverage)\/|test|spec|\.d\.ts$|config|\.min\./i.test(f.path)) return -1;
      let s = 0;
      if (/(^|\/)(src|app|lib|server|api|core|pages)\//.test(f.path)) s += 3;
      if (/(index|main|app|server|handler|api|route|bot|webhook|agent|service)\.[a-z]+$/i.test(f.path)) s += 3;
      if (f.size > 800 && f.size < 25000) s += 2;
      return s - f.path.split("/").length * 0.3;
    };
    const picks = tree.map((f) => ({ f, s: score(f) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 2).map((x) => x.f.path);
    meta.code = [];
    for (const p of picks) meta.code.push({ path: p, text: (await gh(`repos/${repo}/contents/${p}`, true)).split("\n").slice(0, 60).join("\n") });
  } catch (e) { console.error(`(sin código: ${e.message})`); }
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
if (facts.code?.length) {
  await mkdir(path.join(out, "code"), { recursive: true });
  for (const c of facts.code) await writeFile(path.join(out, "code", c.path.replace(/\//g, "__")), c.text);
}
console.log(`facts.json: ${lines.length} frases, ${numbers.length} números, fuentes: ${facts.sources.join(", ")}${facts.history ? ` · ${facts.history.commits} commits` : ""}${facts.code?.length ? ` · código: ${facts.code.map((c) => c.path).join(", ")}` : ""}`);
