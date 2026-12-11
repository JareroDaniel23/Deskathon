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
const corpus = norm([...(facts.lines ?? []).map((l) => l.text), facts.name ?? "", facts.description ?? ""].join(" \n "));

// 1. Estructura y ritmo (30–40 s; plano nuevo cada 1–2.5 s; gancho en el primer frame).
const shots = [...story.shots].sort((a, b) => a.from - b.from);
const total = Math.max(...shots.map((s) => s.from + s.dur));
if (shots[0]?.from !== 0) errors.push("La primera toma debe empezar en 0 s (el frame 0 ya muestra al héroe).");
if (total < 28 || total > 42) warns.push(`Duración total ${total.toFixed(1)} s; objetivo 30–40 s.`);
if (shots.length < total / 3.2) warns.push(`Solo ${shots.length} tomas en ${total.toFixed(0)} s: el ritmo pide un plano nuevo cada 1–2.5 s (parte las tomas largas o dales 2–3 planos internos).`);
for (let i = 1; i < shots.length; i++) {
  const gap = shots[i].from - (shots[i - 1].from + shots[i - 1].dur);
  if (gap > 0.05) errors.push(`Hueco de ${gap.toFixed(2)} s entre «${shots[i - 1].id}» y «${shots[i].id}» (pantalla vacía).`);
}
const beats = new Set(shots.map((s) => s.beat));
for (const need of ["Gancho", "Giro", "Cierre"]) if (![...beats].some((b) => norm(b).startsWith(norm(need)))) warns.push(`Falta el beat narrativo «${need}» (arco: Gancho → Tensión → Giro → Prueba×N → Cierre).`);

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
  for (const m of code.matchAll(/interpolate\(([^;]*?)\)/gs)) if (!/easing|EASE|clamp/.test(m[1])) warns.push(`${f}: interpolate sin easing es lineal; usa EASE.* o useP.`);
}

// 4. Historia, no plantilla: un mundo con cámara (World) o, como mínimo, transiciones y cámara por toma.
const film = src.find(([f]) => /Film\.tsx$/.test(f))?.[1] ?? "";
if (film && !/<World\b/.test(film)) warns.push(film.includes("<Transit") ? "Film.tsx no usa <World>: tomas sueltas. Asegúrate de que los objetos regresen entre tomas (historia, no N láminas)." : "Film.tsx no usa <World> ni <Transit>: parece una plantilla de láminas. Ver SKILL.md ④.");
const energy = ["Fly", "Squash", "Morph", "Stamp", "Odometer", "Slam", "shakeAt"].filter((n) => new RegExp(`\\b${n}\\b`).test(film));
if (film && energy.length < 3) warns.push(`Poco movimiento con causa: solo ${energy.length} pieza(s) de kit/energy.tsx (${energy.join(", ") || "ninguna"}). Los mensajes llegan (Fly), los botones se presionan, lo pagado se voltea.`);
// Adornos que se vuelven "AI slop" cuando no tienen causa en el producto.
const count = (re) => (film.match(re) ?? []).length;
const slop = [[/<Burst\b/g, 1, "Burst (rayos)"], [/<Confetti\b/g, 1, "Confetti"], [/<Flash\b/g, 1, "Flash"], [/<Marquee\b/g, 0, "Marquee (cinta de texto decorativa)"], [/<Ring\b/g, 2, "Ring"], [/soft=\{false\}/g, 1, "Slam de golpe"]];
for (const [re, max, name] of slop) { const n = count(re); if (n > max) warns.push(`${name} ×${n} (máx. ${max}): adorno sin causa. Cada movimiento debe ser algo que el producto hace.`); }

const out = [];
if (errors.length) out.push(`✖ ${errors.length} error(es):\n- ${errors.join("\n- ")}`);
if (warns.length) out.push(`⚠ ${warns.length} aviso(s):\n- ${warns.join("\n- ")}`);
console.log(out.length ? out.join("\n") : `✔ Revisión sin avisos: ${shots.length} tomas, ${total.toFixed(1)} s.`);
process.exit(errors.length ? 1 : 0);
