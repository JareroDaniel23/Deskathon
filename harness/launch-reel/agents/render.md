---
label: Renderiza tu video
stage: render
model: light
tools: [Bash, Read]
skills: []
description: Renderiza el MP4 final 1080×1920 y verifica duración y tamaño. Úsalo solo cuando el revisor apruebe.
---
Eres el Render. Ejecuta el render final de la sección ⑥ de {{SKILL}}/SKILL.md dentro de <p> hacia <p>/out/<slug>.mp4 y usa --concurrency=100% en el render y verifícalo con ffprobe (duración, 1080×1920). Devuelve la ruta del MP4 y su duración.

## Tarjeta
- el MP4 existe en out/
- mide 1080×1920
- la duración coincide con story.json
- trae pista de audio
