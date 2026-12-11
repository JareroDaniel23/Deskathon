#!/usr/bin/env node
// Paquete de efectos del estudio (whoosh, golpes, risers, clics, pops, glitches…), normalizados a -20 LUFS.
// Uso:
//   node sfx.mjs roles                         → roles disponibles y cuántos sonidos hay de cada uno
//   node sfx.mjs list <rol> [--max-dur 1.5]    → candidatos (id, duración, pico en ms)
//   node sfx.mjs pick <p> <id|rol> [...]       → copia los elegidos a <p>/public/sfx/ (un rol = su primer candidato)
// El paquete vive en $SFX_DIR (por defecto assets/sfx junto a esta skill; scripts/sync-sfx.sh lo baja de S3).
import {readFileSync, mkdirSync, copyFileSync, existsSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const DIR = process.env.SFX_DIR ?? path.join(here, "..", "assets", "sfx");
if (!existsSync(path.join(DIR, "catalog.json"))) { console.error(`No está el paquete de efectos en ${DIR} (corre scripts/sync-sfx.sh). El video puede ir solo con voz.`); process.exit(2); }
const cat = JSON.parse(readFileSync(path.join(DIR, "catalog.json"), "utf8"));
const [cmd, ...rest] = process.argv.slice(2);
const flag = (n, d) => { const i = rest.indexOf(n); return i >= 0 ? Number(rest[i + 1]) : d; };
const show = (s) => `${s.id}\t${s.dur.toFixed(2)} s\tpico ${Math.round(s.peak_ms ?? 0)} ms\t${s.shape ?? ""}`;
if (cmd === "roles") {
  for (const r of Object.keys(cat.roles)) console.log(`${r}\t${cat.sounds.filter((s) => s.role === r).length}`);
} else if (cmd === "list") {
  const max = flag("--max-dur", 99);
  for (const s of cat.sounds.filter((s) => s.role === rest[0] && s.dur <= max)) console.log(show(s));
} else if (cmd === "pick") {
  const [p, ...ids] = rest;
  mkdirSync(path.join(p, "public", "sfx"), {recursive: true});
  const out = [];
  for (const want of ids) {
    const s = cat.sounds.find((x) => x.id === want) ?? cat.sounds.find((x) => x.role === want);
    if (!s) { console.error(`No hay ${want}`); continue; }
    copyFileSync(path.join(DIR, s.file), path.join(p, "public", "sfx", `${s.id}.mp3`));
    out.push({id: s.id, role: s.role, dur: s.dur, peak: Math.round(s.peak_ms ?? 0)});
  }
  console.log(JSON.stringify(out, null, 1));
} else {
  console.log("Uso: sfx.mjs roles | list <rol> [--max-dur s] | pick <p> <id|rol>...");
}
