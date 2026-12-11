#!/usr/bin/env node
// Autocrítica visual: render rápido a 1/3 de escala y hoja de contactos (un frame cada --every s).
// Uso: node review.mjs <proyecto> [--every 0.5]   → <proyecto>/review/sheet.png
// Después el agente LEE sheet.png y puntúa la rúbrica de SKILL.md antes del render final.
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const dir = path.resolve(process.argv[2] || ".");
const i = process.argv.indexOf("--every");
const every = i >= 0 ? Number(process.argv[i + 1]) : 0.5;
const rev = path.join(dir, "review");
await mkdir(rev, { recursive: true });
const preview = path.join(rev, "preview.mp4");
const t0 = Date.now();
execFileSync("npx", ["remotion", "render", "src/index.ts", "Film", preview, "--scale=0.3333333333333333", "--concurrency=100%", "--log=error"], { cwd: dir, stdio: "inherit" });
const ff = path.join(dir, "node_modules/@remotion/compositor-linux-x64-gnu/ffmpeg");
// El ffmpeg de Remotion viene sin filtros fps/tile: primero el del sistema.
const bin = (() => { try { execFileSync("ffmpeg", ["-hide_banner", "-filters"], { stdio: "pipe" }).toString().includes(" tile ") || (() => { throw 0; })(); return "ffmpeg"; } catch { return ff; } })();
const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", preview]).toString());
const rows = Math.ceil(dur / every / 10);
execFileSync(bin, ["-y", "-loglevel", "error", "-i", preview, "-vf", `fps=${1 / every},scale=240:-1,tile=10x${rows}:padding=6:color=0x222222`, "-frames:v", "1", path.join(rev, "sheet.png")]);
console.log(`Hoja de contactos: ${path.join(rev, "sheet.png")} (1 frame cada ${every} s, filas de 10) · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
