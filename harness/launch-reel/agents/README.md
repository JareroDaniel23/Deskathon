# Agentes del estudio

Un archivo por agente. El servidor (`server/agents.ts`) los lee al arrancar cada video: no hay prompts dentro del código.

- **Frontmatter:** `label` y `stage` (lo que ve el usuario en la web), `model` (`work` = Sonnet, `light` = Haiku, `judge` = Opus), `tools`, `skills` (lo que el agente carga con la herramienta Skill antes de trabajar) y `description` (lo que lee el director para delegar).
- **Cuerpo:** el plan del agente. `{{SKILL}}` es la carpeta de la skill launch-reel y `{{PLUGIN}}` la del plugin.
- **`## Tarjeta`:** lo que el agente verifica al terminar. Responde con un bloque `TARJETA` (✔ o ✖ por línea) que la web muestra en su tarjeta.

El núcleo (repo, landing, guion, animador, revisor, render) es el texto que hizo los videos de 19 s; para cambiarlo, edita aquí y prueba con una corrida.
