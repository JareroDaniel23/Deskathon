#!/usr/bin/env node
// Congela una página: captura (pantalla o página completa) + anclas + meta.
// Uso: node capture.mjs <url | archivo.html> --out <dir> [--name home] [--mobile] [--width 1440 --height 900] [--full] [--scheme dark|light]
// Escribe <name>.png y <name>.json con { url, width, height, scale, meta, anchors:[{text,y,box,click?,tag}] }.
// Las anclas son los textos que el video puede citar o señalar: títulos, texto grande, etiquetas en negrita,
// placeholders y todo lo que se puede clicar. Se descartan números sueltos (cambian entre capturas).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const argv = process.argv.slice(2);
const flag = (k) => argv.includes(`--${k}`);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const target = argv.find((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--") && !["--mobile", "--full"].includes(argv[i - 1])));
if (!target) { console.error("Uso: node capture.mjs <url|archivo.html> --out <dir> [--name n] [--mobile] [--full]"); process.exit(2); }
const url = /^https?:\/\//.test(target) ? target : pathToFileURL(path.resolve(target)).href;
const out = path.resolve(opt("out", "."));
const name = opt("name", "shot");
const mobile = flag("mobile");
const viewport = mobile ? { width: 390, height: 844 } : { width: Number(opt("width", 1440)), height: Number(opt("height", 900)) };

async function launch() {
  for (const o of [{ channel: "chrome" }, {}]) {
    try { return await chromium.launch({ headless: true, ...o }); } catch {}
  }
  throw new Error("No hay navegador. Ejecuta: npx playwright-core install chromium-headless-shell");
}

await mkdir(out, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2, colorScheme: opt("scheme", "dark"), isMobile: mobile, hasTouch: mobile });
  await page.goto(url, { waitUntil: "networkidle", timeout: 30000 }).catch(() => page.waitForLoadState("load"));
  await page.evaluate(() => document.fonts?.ready);
  // Congela animaciones para que la captura sea estable.
  await page.addStyleTag({ content: "*,*::before,*::after{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important}" });
  await page.waitForTimeout(400);
  const png = path.join(out, `${name}.png`);
  await page.screenshot({ path: png, fullPage: flag("full") });
  const data = await page.evaluate(() => {
    const H = document.documentElement.scrollHeight;
    const meta = {
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content ?? null,
      ogTitle: document.querySelector('meta[property="og:title"]')?.content ?? null,
      ogImage: document.querySelector('meta[property="og:image"]')?.content ?? null,
      themeColor: document.querySelector('meta[name="theme-color"]')?.content ?? null,
    };
    const seen = new Set(), anchors = [];
    for (const n of document.querySelectorAll("body *")) {
      if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG|PATH)$/i.test(n.tagName)) continue;
      const cs = getComputedStyle(n);
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) continue;
      const own = [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      const size = parseFloat(cs.fontSize), weight = Number(cs.fontWeight) || 400;
      const heading = /^H[1-4]$/.test(n.tagName) || n.getAttribute("role") === "heading";
      const field = /^(INPUT|TEXTAREA)$/.test(n.tagName);
      const click = /^(A|BUTTON|SELECT|SUMMARY)$/.test(n.tagName) || field || /^(button|link|tab|menuitem|option)$/.test(n.getAttribute("role") || "");
      const big = own && size >= 20, label = own && size >= 13 && weight >= 500;
      if (!heading && !click && !big && !label) continue;
      const text = ((field ? n.getAttribute("placeholder") : "") || n.innerText || n.getAttribute("aria-label") || "").replace(/\s+/g, " ").replace(/[.…]+$/, "").trim();
      if (text.length < 2 || text.length > 80) continue;
      if (/^[\d\s°%.,:\/+\-−$€£]+$/.test(text)) continue;
      const r = n.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      let b = r;
      if (!click && !field) { const rg = document.createRange(); rg.selectNodeContents(n); const t = rg.getBoundingClientRect(); if (t.width && t.height) b = t; }
      const y = Math.round(((r.top + scrollY) / H) * 10000) / 10000;
      const key = `${text}@${Math.round(y * 200)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      anchors.push({ text, tag: n.tagName.toLowerCase(), y, box: [b.left + scrollX, b.top + scrollY, b.width, b.height].map(Math.round), ...(click ? { click: true } : {}) });
    }
    return { width: document.documentElement.scrollWidth, height: H, scale: devicePixelRatio, meta, anchors: anchors.sort((a, b) => a.y - b.y) };
  });
  const json = path.join(out, `${name}.json`);
  await writeFile(json, JSON.stringify({ url, viewport, full: flag("full"), ...data }, null, 1) + "\n");
  console.log(`${png}\n${json}\n${data.anchors.length} anclas`);
} finally {
  await browser.close();
}
