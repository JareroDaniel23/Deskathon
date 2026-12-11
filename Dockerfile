# Deskathon Studio: entorno listo para que los agentes solo trabajen.
# Node 22 + Claude Code + Chromium (Playwright y Remotion) + ffmpeg + harness launch-reel con node_modules.
FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    LAUNCH_REEL_PLUGIN=/opt/launch-reel \
    NODE_ENV=production \
    NPM_CONFIG_UPDATE_NOTIFIER=false

# Sistema: ffmpeg para el render, git/gh para leer repos, fuentes para que Chromium pinte texto y emoji.
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl git ffmpeg \
      fonts-liberation fonts-noto-core fonts-noto-color-emoji \
    && rm -rf /var/lib/apt/lists/*

# Claude Code (el director y los subagentes corren con `claude -p`).
ARG CLAUDE_CODE_VERSION=latest
RUN npm install -g --no-audit --no-fund @anthropic-ai/claude-code@${CLAUDE_CODE_VERSION} && claude --version

# Harness launch-reel: scripts (Playwright) + plantilla de Remotion, con dependencias ya instaladas.
COPY harness/launch-reel ${LAUNCH_REEL_PLUGIN}
WORKDIR ${LAUNCH_REEL_PLUGIN}/skills/launch-reel
RUN npm ci --no-audit --no-fund \
    && npx playwright-core install --with-deps chromium-headless-shell \
    && cd studio && npm ci --include=dev --no-audit --no-fund \
    && npx remotion browser ensure \
    && rm -rf /root/.npm /var/lib/apt/lists/*

# Usuario sin privilegios; las carpetas de trabajo viven en /data.
RUN useradd --create-home --uid 10001 studio \
    && mkdir -p /data/jobs /app \
    && chown -R studio:studio /data /app ${LAUNCH_REEL_PLUGIN} ${PLAYWRIGHT_BROWSERS_PATH}
USER studio
WORKDIR /app
COPY --chown=studio:studio harness/smoke.sh /app/smoke.sh
COPY --chown=studio:studio server /app/server
COPY --chown=studio:studio web /app/web

ENV JOBS_DIR=/data/jobs PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD curl -fs http://localhost:8080/api/health || exit 1
# Node 22 ejecuta TypeScript directo (type stripping). Prueba del entorno: docker compose run --rm studio bash /app/smoke.sh
CMD ["node", "/app/server/index.ts"]
