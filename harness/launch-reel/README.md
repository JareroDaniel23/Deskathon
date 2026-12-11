# launch-reel

Plugin de Claude Code: `/launch-reel <repo o URL>` → video de lanzamiento vertical (1080×1920, 30 fps, pitch de 15–20 s) con Motion Graphics en Remotion y una historia.

| Paso | Script | Qué hace |
|---|---|---|
| ① Hechos | `scripts/facts.mjs` | README/PRODUCT/package.json (local o `gh api`) + landing → `facts.json` al pie de la letra |
| ① Captura | `scripts/capture.mjs` | Congela URL o HTML local: captura 2x + anclas (`text`, `y`, `box`, `click`) + meta |
| ② Marca | `scripts/brand.mjs` | Tokens `:root`, `@font-face`, botones, radios y curvas del CSS real → `brand.json` |
| ③–④ | Claude (`SKILL.md`, `references/story.md`) | Guion con arco narrativo y Remotion escrito por el modelo con el kit de `studio/src/kit` |
| ⑤ Revisión | `scripts/check.mjs`, `scripts/review.mjs` | Verdad/ritmo/estética sin navegador + hoja de contactos para la rúbrica |
| ⑥ Render | Remotion CLI | MP4 H.264 |

## Instalar

```bash
claude plugin marketplace add ~/Documents/launch-reel
claude plugin install launch-reel@launch-reel --scope user
cd ~/Documents/launch-reel/skills/launch-reel && npm install --ignore-scripts
cd studio && npm install && npx remotion browser ensure
```

## Créditos

Ideas (no código) de:
- [muchuanhung/make-demo-video](https://github.com/muchuanhung/make-demo-video) (MIT): captura + anclas, storyboard en archivos, revisión determinista.
- [acooldora/launch-video-skills](https://github.com/acooldora/launch-video-skills) (MIT): hechos verbatim, una idea visual, curvas, presupuesto de cámara, lista de patrones prohibidos, rúbrica.
- README de Deskathon (Luis + JR): extracción de tokens CSS y botones reales, cadena de respaldo.

Remotion tiene su propia [licencia](https://www.remotion.dev/docs/license) (gratis para equipos de ≤ 3 personas).
