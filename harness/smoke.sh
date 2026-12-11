#!/usr/bin/env bash
# Prueba de humo del entorno: todo lo que los agentes necesitan está instalado y funciona.
# No llama al modelo: no gasta. Uso: docker compose run --rm studio bash /app/smoke.sh
set -euo pipefail
P="${LAUNCH_REEL_PLUGIN:-/opt/launch-reel}"
S="$P/skills/launch-reel"
W="$(mktemp -d)"
ok() { printf '  ✔ %s\n' "$1"; }

echo "Deskathon Studio · prueba del entorno"
node --version >/dev/null && ok "Node $(node --version)"
claude --version >/dev/null && ok "Claude Code $(claude --version | head -1)"
ffmpeg -version >/dev/null 2>&1 && ok "ffmpeg $(ffmpeg -version | head -1 | cut -d' ' -f3)"
[ -f "$P/.claude-plugin/plugin.json" ] && ok "Skill launch-reel en $P"

# GitHub: lee un repo público sin clonarlo (con o sin token).
node "$S/scripts/facts.mjs" --repo "${SMOKE_REPO:-octocat/Hello-World}" --out "$W/facts" >/dev/null 2>&1
[ -s "$W/facts/facts.json" ] && ok "Lee repos públicos de GitHub (${SMOKE_REPO:-octocat/Hello-World})"

# Playwright: captura real de una página pública.
node "$S/scripts/capture.mjs" "${SMOKE_URL:-https://example.com}" --out "$W/captures" --name smoke >/dev/null
[ -s "$W/captures/smoke.png" ] && ok "Playwright + Chromium capturan ${SMOKE_URL:-https://example.com}"

# Remotion: proyecto nuevo sin npm install y render de un cuadro.
node "$S/scripts/new.mjs" --out "$W/video" >/dev/null
(cd "$W/video" && npx remotion still src/index.ts Film "$W/frame.png" --frame=0 --log=error >/dev/null)
[ -s "$W/frame.png" ] && ok "Remotion renderiza con el Chromium de la imagen"

# Credenciales del modelo (solo se informa; no se llama).
if [ "${CLAUDE_CODE_USE_BEDROCK:-}" = "1" ]; then ok "Modelos vía Bedrock (${AWS_REGION:-sin región})"
elif [ -n "${CLAUDE_CODE_OAUTH_TOKEN:-}" ]; then ok "Modelos vía tu Claude Code (CLAUDE_CODE_OAUTH_TOKEN, solo local)"
elif [ -n "${ANTHROPIC_API_KEY:-}" ]; then ok "Modelos vía ANTHROPIC_API_KEY"
elif [ -f "$HOME/.claude/.credentials.json" ]; then ok "Modelos vía login de Claude montado (solo local)"
else echo "  ! Sin credenciales del modelo: define CLAUDE_CODE_OAUTH_TOKEN, ANTHROPIC_API_KEY o CLAUDE_CODE_USE_BEDROCK=1"; fi

rm -rf "$W"
echo "Entorno listo."
