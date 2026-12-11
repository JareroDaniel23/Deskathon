#!/usr/bin/env bash
# Corre launch-reel de cero en una sesión aislada de Claude Code y mide su costo real.
# Uso: ./run-isolated.sh <repo owner/name> [landing_url] [tope_usd]
# Ej.: ./run-isolated.sh JustCarlos30/ya-cayo https://d2etpf7qe6whnq.cloudfront.net/ 5
set -euo pipefail
REPO="${1:?Falta el repo (owner/name)}"; URL="${2:-}"; BUDGET="${3:-5}"
PLUGIN="$(cd "$(dirname "$0")" && pwd)"
RUN="$(mktemp -d "${TMPDIR:-/tmp}/launch-reel-run.XXXXXX")"
cd "$RUN"
PROMPT="Usa la skill launch-reel:launch-reel para hacer un video vertical de 20–30 s del repo https://github.com/${REPO}${URL:+ con landing ${URL}}. Proyecto en ./video. No pidas confirmación: muestra el guion y sigue hasta el render final."
START=$(date +%s)
# Sin --bare: usa tu sesión de /login (ojo: también carga tus plugins, hooks y CLAUDE.md).
claude -p "$PROMPT" \
  --plugin-dir "$PLUGIN" \
  --model claude-opus-5-5 \
  --max-budget-usd "$BUDGET" \
  --allowedTools "Bash Read Write Edit Glob Grep Skill" \
  --output-format json > result.json
END=$(date +%s)
python3 -I - result.json "$((END-START))" <<'EOF'
import json, sys
r = json.load(open(sys.argv[1]))
print(f"Carpeta: {__import__('os').getcwd()}")
print(f"Tiempo: {sys.argv[2]} s · turnos: {r.get('num_turns')} · costo: ${r.get('total_cost_usd', 0):.2f} USD")
print("Uso:", json.dumps(r.get("usage", {}), indent=1))
EOF
ls -la "$RUN/video/out" 2>/dev/null || echo "No se encontró video/out: revisa result.json"
