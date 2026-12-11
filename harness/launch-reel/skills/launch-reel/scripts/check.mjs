#!/usr/bin/env node
// Revisión determinista, sin navegador (< 1 s). Errores bloquean el render; avisos los corrige el agente.
// Uso: node check.mjs <proyecto>   (carpeta creada con new.mjs: script.md, facts.json, src/story.json, src/*.tsx)
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const dir = path.resolve(process.argv[2] || ".");
const errors = [], warns = [];
const read = (p) => readFile(path.join(dir, p), "utf8");
const norm = (s) => s.normalize("NFC").toLowerCase().replace(/[\s ]+/g, " ").replace(/[«»"“”'’.,:;!?¡¿()—–-]/g, "").trim();

const story = JSON.parse(await read("src/story.json"));
const script = await read("script.md").catch(() => "");
const facts = JSON.parse(await read("facts.json").catch(() => "{}"));
const hist = facts.history ? [facts.history.commits, facts.history.days, facts.history.first_commit, facts.history.first_message, ...(facts.history.milestones ?? []).flatMap((m) => [m.date, m.message])].map(String) : [];
const corpus = norm([...(facts.lines ?? []).map((l) => l.text), facts.name ?? "", facts.description ?? "", ...hist, ...hist.flatMap((h) => h.split("-"))].join(" \n "));

// 1. Estructura y ritmo (30–40 s con voz; el frame 0 ya muestra algo).
const shots = [...story.shots].sort((a, b) => a.from - b.from);
const total = Math.max(...shots.map((s) => s.from + s.dur));
if (shots[0]?.from !== 0) errors.push("La primera toma debe empezar en 0 s (el frame 0 ya muestra al héroe).");
if (total < 27 || total > 44) warns.push(`Duración total ${total.toFixed(1)} s; objetivo: 30–40 s.`);
if (shots.length < 12) warns.push(`Solo ${shots.length} planos: el pitch pide 14–20 (uno cada 1.5–2.5 s). Parte la voz en pedazos de ≤ 35 caracteres por toma.`);
const beats = new Set(shots.map((s) => s.beat));
for (const need of ["Gancho", "Giro", "Cierre"]) if (![...beats].some((b) => norm(String(b ?? "")).startsWith(norm(need)))) warns.push(`Falta el beat «${need}» (arco: Gancho → Giro → Prueba×N → Clímax → Cierre).`);
for (const s of shots) if (String(s.vo ?? "").length > 45) warns.push(`«${s.id}»: la voz de esta toma tiene ${String(s.vo).length} caracteres; parte la frase en varias tomas (≤ 35) para que el plano no se alargue.`);
for (const s of shots) s.text = Array.isArray(s.text) ? s.text : s.text ? [String(s.text)] : [];
const vo = shots.map((s) => String(s.vo ?? "")).join(" ").trim();
if (!vo) warns.push("Ninguna toma trae `vo`: el video va con voz en off (la frase del narrador en cada toma).");
else if (vo.length < 420 || vo.length > 680) warns.push(`La voz suma ${vo.length} caracteres; para 30–40 s apunta a 480–620 (ElevenLabs habla ~16 por segundo).`);
if (vo) {
  const name = String(facts.name || facts.meta?.name || "").trim();
  const head = vo.slice(0, 170).toLowerCase();
  if (name && !head.includes(name.toLowerCase())) errors.push(`Es un pitch: la voz debe nombrar «${name}» y decir qué es en los primeros ~10 s (primeros 170 caracteres). Hoy no aparece.`);
}
for (const s of shots) for (const n of String(s.vo ?? "").match(/\d[\d.,]*/g) ?? []) if (!corpus.includes(norm(n))) errors.push(`«${s.id}» (voz): el número «${n}» no aparece en facts.json. No se inventan cifras.`);
for (let i = 1; i < shots.length; i++) {
  const gap = shots[i].from - (shots[i - 1].from + shots[i - 1].dur);
  if (gap > 0.05) errors.push(`Hueco de ${gap.toFixed(2)} s entre «${shots[i - 1].id}» y «${shots[i].id}» (pantalla vacía).`);
}

for (const s of shots) {
  if (s.dur > 3.6) warns.push(`«${s.id}» dura ${s.dur} s: más de 3.5 s necesita un cambio interno cada ≤ 2.5 s o partirse.`);
  const chars = s.text.join(" ").length;
  const need = Math.max(0.5, 0.06 * chars) + 0.5; // entrada + lectura
  if (s.dur < need) warns.push(`«${s.id}»: ${chars} caracteres necesitan ≥ ${need.toFixed(1)} s en pantalla (tiene ${s.dur}). Quita palabras antes que estirar.`);
  for (const t of s.text) {
    if (t.length > 42) warns.push(`«${s.id}»: línea de ${t.length} caracteres (máx. 42): «${t}».`);
    // 2. Verdad: el texto en pantalla sale del guion; los números salen de facts.json.
    if (script && !norm(script).includes(norm(t))) errors.push(`«${s.id}»: «${t}» no está en script.md. El texto en pantalla se copia del guion, no se improvisa.`);
    for (const n of t.match(/\d[\d.,]*/g) ?? []) if (!corpus.includes(norm(n))) errors.push(`«${s.id}»: el número «${n}» no aparece en facts.json. No se inventan cifras.`);
  }
}

// 3. Estética y motor: patrones prohibidos en el código de la película.
const src = [];
for (const f of await readdir(path.join(dir, "src"), { recursive: true })) if (/\.(tsx?|css)$/.test(f) && !f.startsWith("kit")) src.push([f, await read(path.join("src", f))]);
const BAN = [
  [/box-shadow\s*:\s*['"`]?0\s+0\s+\d/i, "glow/halo con box-shadow (banned: neon-glow-halos)"],
  [/drop-shadow\(/i, "drop-shadow (glow)"],
  [/backdropFilter|backdrop-filter/i, "vidrio oscuro con backdrop-filter (banned: dark-glass)"],
  [/radial-gradient/i, "mancha radial de luz (banned: gradient-border-emphasis)"],
  [/clipPath\s*:\s*[`'"]inset\(/i, "barrido con clip-path inset que corta texto (banned: clip-inset-reveal)"],
  [/Math\.random|Date\.now|setTimeout|requestAnimationFrame/, "no determinista: todo debe depender del frame"],
  [/\banimation\s*:|\btransition\s*:/, "animación CSS: no se ve en el render, usa el frame"],
];
for (const [f, code] of src) {
  for (const [re, why] of BAN) if (re.test(code)) errors.push(`${f}: ${why}.`);
  for (const m of code.matchAll(/fontSize\s*:\s*(\d+)/g)) if (Number(m[1]) < 40) warns.push(`${f}: fontSize ${m[1]} < 40 px (no se lee en un teléfono).`);
  if (/Film\.tsx$/.test(f)) {
    const SCALE = [560, 200, 150, 120, 88, 56, 44, 40];
    const off = [...new Set([...code.matchAll(/(?:fontSize\s*:\s*|size=\{)(\d+)/g)].map((m) => Number(m[1])).filter((n) => n < 300 && !SCALE.includes(n)))];
    if (off.length) warns.push(`${f}: tamaños de texto fuera de la escala (${off.slice(0, 8).join(", ")}): usa los roles de kit/scale.ts (type('title'), <Say role>).`);
    const SP = [0, 8, 16, 24, 40, 64, 80, 96, 144];
    const offs = [...new Set([...code.matchAll(/\b(?:padding|gap|margin(?:Top|Bottom|Left|Right)?)\s*:\s*(\d+)\b/g)].map((m) => Number(m[1])).filter((n) => !SP.includes(n)))];
    if (offs.length > 2) warns.push(`${f}: espacios fuera de la escala (${offs.slice(0, 8).join(", ")}): usa SPACE de kit/scale.ts (16, 24, 40, 64, 96, 144).`);
  }
  for (const m of code.matchAll(/interpolate\(([^;]*?)\)/gs)) if (!/easing|EASE|clamp/.test(m[1])) warns.push(`${f}: interpolate sin easing es lineal; usa EASE.* o useP.`);
}

const film = src.find(([f]) => /Film\.tsx$/.test(f))?.[1] ?? "";
if (film) {
  const shotsInFilm = [...film.matchAll(/<Shot\b([^>]*)>/g)].map((m) => (m[1].match(/enter="(\w+)"/) ?? [, "cut"])[1]);
  if (!shotsInFilm.length && !/<World\b/.test(film)) warns.push("Film.tsx no usa <Shot> (src/pitch.tsx) ni <World>: parece una plantilla de láminas. Ver SKILL.md ④.");
  for (let i = 1; i < shotsInFilm.length; i++) if (shotsInFilm[i] !== "cut" && shotsInFilm[i] === shotsInFilm[i - 1]) warns.push(`Dos planos seguidos entran igual («${shotsInFilm[i]}», planos ${i} y ${i + 1}): cambia una entrada.`);
  const kinds = new Set(shotsInFilm);
  if (shotsInFilm.length && kinds.size < 4) warns.push(`Solo ${kinds.size} tipo(s) de entrada (${[...kinds].join(", ")}): usa al menos 4 entre cut, whip*, iris, zoomIn, flip, wipe.`);
  if (!/<Morph\b/.test(film) && !shotsInFilm.includes("flip")) warns.push("Falta una transformación: un Morph (el último objeto de un plano se vuelve el primero del siguiente) o un flip cuyo reverso sea el producto.");
}
if (film && vo && !/<Voice\b/.test(film)) errors.push("Film.tsx no tiene <Voice /> (kit/audio.tsx): la voz en off no sonaría.");
const saas = ["LiquidEther", "GridField", "Beam", "Bento", "Shine"].filter((n) => new RegExp(`<${n}\\b`).test(film));
if (film && saas.length < 2) warns.push(`Solo ${saas.length} gráfico(s) de SaaS de kit/saas.tsx (${saas.join(", ") || "ninguno"}): usa 2–3 con causa (LiquidEther en el giro o el cierre, GridField en el clic, Beam en la tarjeta que importa, Bento para capacidades, Shine en el nombre).`);
if ((film.match(/<LiquidEther\b/g) ?? []).length > 2) warns.push("LiquidEther en más de 2 planos: se vuelve adorno. Déjalo en el giro o el cierre.");
const energy = ["Fly", "Squash", "Morph", "Stamp", "Odometer", "Slam", "shakeAt"].filter((n) => new RegExp(`\\b${n}\\b`).test(film));
if (film && energy.length < 3) warns.push(`Poco movimiento con causa: solo ${energy.length} pieza(s) de kit/energy.tsx (${energy.join(", ") || "ninguna"}). Los mensajes llegan (Fly), los botones se presionan, lo pagado se voltea.`);
// Adornos que se vuelven "AI slop" cuando no tienen causa en el producto.
const count = (re) => (film.match(re) ?? []).length;
const slop = [[/<Burst\b/g, 1, "Burst (rayos)"], [/<Confetti\b/g, 1, "Confetti"], [/<Flash\b/g, 1, "Flash"], [/<Marquee\b/g, 0, "Marquee (cinta de texto decorativa)"], [/<Ring\b/g, 2, "Ring"], [/soft=\{false\}/g, 1, "Slam de golpe"]];
for (const [re, max, name] of slop) { const n = count(re); if (n > max) warns.push(`${name} ×${n} (máx. ${max}): adorno sin causa. Cada movimiento debe ser algo que el producto hace.`); }

// 4b. Idioma: el texto en pantalla va en español (salvo nombres, comandos y código).
const EN = /\b(the|you|your|only|need|for|and|with|is|are|of|to|in|it|this|that|one|tools?|single|called|all|faster|fast|replacement|built|get started|free|install(?:ing)?|app)\b/i;
const english = shots.flatMap((s) => [...s.text, ...(s.vo ? [String(s.vo)] : [])].filter((t) => !/[`$<>/@]/.test(t) && (t.match(new RegExp(EN.source, "gi")) ?? []).length >= 1 && !/[áéíóúñ¿¡]/i.test(t)).map((t) => `«${s.id}»: ${t}`));
// Frases escritas directo en la película (fuera de story.json): también cuentan.
const filmText = film ? [...film.matchAll(/>\s*([^<>{}\n]{6,}?)\s*</g), ...film.matchAll(/\{['"]([^'"\n]{6,})['"]\}/g)].map((m) => m[1].trim()).filter((t) => /[a-z]{3,}\s+[a-z]{2,}/i.test(t) && !/[`$=;]/.test(t)) : [];
for (const t of filmText) if ((t.match(new RegExp(EN.source, "gi")) ?? []).length >= 2 && !/[áéíóúñ¿¡]/i.test(t)) english.push(`Film.tsx: ${t}`);
if (english.length) errors.push(`Texto en inglés en pantalla (tradúcelo; solo nombres, comandos y código se quedan): ${english.slice(0, 4).join(" · ")}`);

// 5. Sin AI slop en texto y paleta.
const SLOP = /\b(revoluciona\w*|potencia\w*|sin esfuerzo|seamless|next[- ]level|increíble|el futuro|todo en un (solo )?lugar|en una sola pantalla|en segundos|fácil y rápido|olvídate de)\b/i;
for (const s of shots) for (const t of s.text) if (SLOP.test(t)) errors.push(`«${s.id}»: «${t}» suena a plantilla de IA (${t.match(SLOP)[0]}). Di algo concreto del producto.`);
if (film) {
  const raw = film.match(/(['"])[^'"`\n]*\$\{[^'"`\n]*\1|>[^<{}`\n=]*\$\{[^<`\n]*</);
  if (raw) errors.push(`Film.tsx muestra código crudo en pantalla (${raw[0].slice(0, 40)}…): enseña el resultado, no la plantilla.`);
  if (/(['"])[^'"`\n]*\d_\d{3}[^'"`\n]*\1/.test(film)) warns.push("Film.tsx muestra un número con guion bajo (30_000): en pantalla va como lo lee una persona («30 s»).");
  const hot = (film.match(/\bhot=\{/g) ?? []).length;
  if (hot > 2) warns.push(`Resaltas palabras de color en ${hot} frases (máx. 2): el resto va de un solo color.`);
}

const out = [];
if (errors.length) out.push(`✖ ${errors.length} error(es):\n- ${errors.join("\n- ")}`);
if (warns.length) out.push(`⚠ ${warns.length} aviso(s):\n- ${warns.join("\n- ")}`);
console.log(out.length ? out.join("\n") : `✔ Revisión sin avisos: ${shots.length} tomas, ${total.toFixed(1)} s.`);
process.exit(errors.length ? 1 : 0);
