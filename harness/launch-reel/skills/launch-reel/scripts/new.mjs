#!/usr/bin/env node
// Crea un proyecto de video a partir del estudio del plugin (sin reinstalar dependencias).
// Uso: node new.mjs --out <carpeta>
import { cp, symlink, mkdir, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const i = process.argv.indexOf("--out");
if (i < 0) { console.error("Uso: node new.mjs --out <carpeta>"); process.exit(2); }
const out = path.resolve(process.argv[i + 1]);
const studio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../studio");
const exists = (p) => access(p).then(() => true, () => false);

if (!(await exists(path.join(studio, "node_modules")))) {
  console.error(`Falta instalar el estudio: cd ${studio} && npm install && npx remotion browser ensure`);
  process.exit(1);
}
await mkdir(out, { recursive: true });
for (const f of ["src", "public", "remotion.config.ts", "tsconfig.json", "package.json"]) {
  if (await exists(path.join(out, f))) continue; // nunca pisa trabajo existente
  if (!(await exists(path.join(studio, f)))) continue; // public/ está vacía en la plantilla y git no guarda carpetas vacías: se crea abajo
  await cp(path.join(studio, f), path.join(out, f), { recursive: true });
}
if (!(await exists(path.join(out, "node_modules")))) await symlink(path.join(studio, "node_modules"), path.join(out, "node_modules"), "dir");
await mkdir(path.join(out, "public", "captures"), { recursive: true });
await mkdir(path.join(out, "public", "fonts"), { recursive: true });
console.log(`Proyecto listo en ${out}`);
