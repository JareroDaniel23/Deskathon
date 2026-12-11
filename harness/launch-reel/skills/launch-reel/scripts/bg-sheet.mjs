#!/usr/bin/env node
// Genera la hoja de fondos (degradados, malla, grano) de una paleta.
// Uso: node bg-sheet.mjs <proyecto> --palette '{"bg":"#0a0a0a","surface":"#141414","ink":"#ededed","accent":"#c6f135","brand":"#1a1830","brand2":"#e4e2f7"}'
//   → <proyecto>/review/backgrounds.png  (si no pasas --palette, usa la de brand.json: bg/surface/text/accent)
import { execFileSync } from "node:child_process";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
const dir = path.resolve(process.argv[2] || ".");
const i = process.argv.indexOf("--palette");
let palette;
if (i >= 0) palette = JSON.parse(process.argv[i + 1]);
else {
  const b = JSON.parse(await readFile(path.join(dir, "brand.json"), "utf8")).palette ?? {};
  const v = (k, d) => b[k]?.value?.startsWith?.("#") ? b[k].value : d;
  palette = { bg: v("bg", "#0a0a0a"), surface: v("surface", "#141414"), ink: v("text", "#ededed"), accent: v("accent", "#7c5cff"), brand: v("accent", "#1a1830") };
}
await mkdir(path.join(dir, "review"), { recursive: true });
const out = path.join(dir, "review", "backgrounds.png");
execFileSync("npx", ["remotion", "still", "src/index.ts", "BgSheet", out, "--frame=30", `--props=${JSON.stringify({ palette })}`, "--log=error"], { cwd: dir, stdio: "inherit" });
console.log(`Fondos: ${out}\nPaleta: ${JSON.stringify(palette)}`);
