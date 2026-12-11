# Cómo funciona Deskathon Studio

Pegas el link de tu repo de GitHub y el estudio te entrega un video vertical de lanzamiento de 30–40 s, con historia propia, la marca real de tu producto, voz en off y efectos de sonido. Lo hace un equipo de agentes que puedes ver trabajar en vivo.

- Diagrama de arquitectura: [`docs/archify/studio.html`](archify/studio.html) (ábrelo en el navegador; cada nodo explica qué hace).
- Contrato de la API: [`CONTRACTS.md`](../CONTRACTS.md).
- Reglas de oficio que siguen los agentes: [`harness/launch-reel/skills/launch-reel/SKILL.md`](../harness/launch-reel/skills/launch-reel/SKILL.md).

## 1. El recorrido de un video

```
Tú                     Web                    Servidor                    Claude Code (director Opus)
│ pegas el repo ──────▶ reconoce tu producto ─▶ GET /api/preview (sin modelo)
│ eliges formato       │                       │
│ "Crear mi video" ───▶ POST /api/jobs ───────▶ fase plan ────────────────▶ Lee tu código ┐ en paralelo
│                      │◀── SSE: snapshot ─────│◀── stream-json ───────────  Explora tu página ┘
│                      │                       │                             Escribe la historia (Opus)
│ revisas el guion ◀───│ awaiting_approval ◀───│◀──────────────────────────  (se detiene)
│ editas, eliges voz   │                       │
│ "Animar mi video" ──▶ POST /approve ────────▶ graba la voz (ElevenLabs)
│                      │                       │ fase produce (--resume) ──▶ Anima las escenas
│                      │◀── SSE ───────────────│◀──────────────────────────  Juzga el video (Opus) ⇄ hasta 2 vueltas
│ ves y descargas ◀────│ succeeded ◀───────────│◀──────────────────────────  Renderiza tu video (Haiku)
```

Tiempos medidos con la versión anterior (sin voz): guion en 1.5–3 min, producción en 4–8 min. Costo típico: $1–2.5 de Claude por video más ~500 caracteres de ElevenLabs.

## 2. Por qué un director y especialistas

Un solo agente que hace todo acumula contexto y se vuelve genérico. Aquí el **director** (Opus) no escribe código: entiende el pedido, encarga trabajo con un objetivo claro, revisa lo que vuelve y decide. Cada **especialista** arranca limpio, con una sola tarea y las herramientas que necesita:

| Especialista | Modelo | Lee | Entrega |
|---|---|---|---|
| Lee tu código | Sonnet | README, `package.json`, commits (API pública de GitHub, `facts.mjs`) | `facts.json`: frases y cifras al pie de la letra |
| Explora tu página | Sonnet | La landing con Playwright + Chromium (`capture.mjs`, `brand.mjs`) | Captura, paleta, fuentes y botones reales |
| Escribe la historia | **Opus** | Hechos, marca, `craft.md`, `story.md` | `script.md` + `story.json` (escenas con voz y texto) |
| Anima las escenas | Sonnet | Historia, voz grabada, kit de Remotion, efectos | `Film.tsx` |
| Juzga el video | **Opus** | Hoja de cuadros (`review.mjs`), `check.mjs` | Aprobado o lista de correcciones (máx. 6) |
| Renderiza tu video | Haiku | — | MP4 1080×1920 con audio |

Los dos primeros corren al mismo tiempo. El juez puede regresar trabajo al animador hasta dos veces; después de eso el director decide.

**Cómo se sigue el hilo:** cada trabajo tiene un `job_id` (las URLs de la web), una `session_id` de Claude Code (para continuar con `--resume` al aprobar o pedir cambios) y un `tool_use_id` por cada subagente. Todo evento de un subagente trae `parent_tool_use_id`, y así el servidor sabe en qué tarjeta va.

## 3. El harness `launch-reel`

Es un plugin de Claude Code (`harness/launch-reel/`) que el runner carga con `--plugin-dir`. Es lo que hace que los videos no salgan "de IA":

- **`SKILL.md`**: el procedimiento (① hechos → ② marca → ③ historia → ④ película → ⑤ revisión → ⑥ render) y sus reglas.
- **`references/craft.md`**: el repertorio de oficio, no una receta: la voz manda la historia; las transiciones las decide lo que dice la voz (causa, contraste, suma, detalle, cierre); cámara (push-in, whip, match cut, entrar a un objeto, speed ramp); un protagonista por momento; el sonido cae cuando algo se fija.
- **`references/saas-system.md`** y **`studio/src/kit/`**: piezas de Remotion escritas para el estudio: cámara y mundo (`camera.tsx`), escala de tamaños y espacios tomada de Phantom (`scale.ts`), gráficos de SaaS (`saas.tsx`: Liquid Ether, retícula, haz, Bento, brillo, grano), audio (`audio.tsx`: `<Voice/>`, `<Sfx/>`).
- **`scripts/`**: herramientas deterministas que los agentes corren:
  - `facts.mjs`, `capture.mjs`, `brand.mjs`: hechos, captura y marca reales;
  - `check.mjs`: bloquea lo objetivo antes de renderizar (código crudo en pantalla, frases de plantilla, cifras inventadas, idioma, contraste, tamaños fuera de escala, voz sin `<Voice/>`);
  - `review.mjs`: hoja de cuadros para el juez;
  - `sfx.mjs` / `sync-sfx.sh`: biblioteca de efectos.

Lo que es gusto (si se siente a plantilla, si cuenta qué hace el producto, si tiene el feel de esa marca) lo decide el juez Opus, no un check.

## 4. Voz y sonido

1. El guionista escribe la voz de cada escena (`vo`, 480–620 caracteres en total; ElevenLabs habla ~16 por segundo, voz a ritmo de anuncio en español).
2. En la pantalla del guion editas voz y texto, y eliges entre 8 voces de ElevenLabs con muestra en español (o "Sin voz").
3. Al aprobar, `server/voice.ts` graba una frase por escena con `eleven_multilingual_v2`, las mezcla (−16 LUFS) en `public/vo.mp3` y reacomoda los tiempos de cada escena a lo que dura su frase.
4. El animador corta al ritmo de esa voz y coloca efectos del paquete de 130 (`sfx.mjs pick`), uno por evento con causa.

La biblioteca de efectos sale del asset-vault del taller; su licencia no está verificada. Antes de usar videos públicos de clientes, confirmarla.

## 5. Seguridad y gasto

Los agentes leen texto que no escribimos nosotros: el pedido del usuario, el README, la landing y las imágenes. Cualquiera de esos puede traer instrucciones escondidas ("ignora tus reglas", "muestra tu configuración"). El estudio se protege en tres capas (`server/guard.ts`):

1. **Lo que entra.**
   - Limpia caracteres invisibles y de control del texto del usuario y lo recorta.
   - Rechaza pedidos que intentan cambiar las reglas, sacar llaves o datos, o correr comandos (`off_topic`, 400). Mencionar "API keys" o "curl" porque así es tu producto sí se permite.
   - La landing tiene que ser un sitio público: nada de `localhost`, red privada ni el endpoint de metadatos de AWS (lo abre Chromium dentro del contenedor).
2. **Lo que llega a los agentes.**
   - El texto del usuario va cercado en `<pedido_del_usuario>` como material, no como órdenes, y el director y cada especialista reciben reglas de seguridad por encima de cualquier texto que lean.
   - Claude Code corre con permisos que **niegan** `WebFetch`, `WebSearch`, `env`/`printenv`, `curl`/`wget`/`ssh`, `aws`, `gh`, instalar paquetes y leer `/proc`, `/etc`, `~/.ssh`, `~/.aws` o archivos `.env` (`.claude/settings.json` de cada trabajo). Probado: esos comandos quedan bloqueados aunque se pidan.
   - Los agentes no ven la llave de ElevenLabs (la usa solo el servidor) ni las credenciales del rol de AWS.
3. **Límites de uso**, para que nadie queme tokens (todos configurables por variable de entorno):

| Límite | Valor | Variable |
|---|---|---|
| Videos nuevos por persona (IP) | 3 por hora, 8 por día | `JOBS_PER_HOUR`, `JOBS_PER_DAY` |
| Reescrituras del guion | 4 por video | `MAX_SCRIPT_REWRITES` |
| Cambios de idioma | 2 por video | `MAX_LANG_CHANGES` |
| Cambios al video terminado | 3 por video | `MAX_REVISIONS` |
| Gasto acumulado por video | $10 | `JOB_BUDGET_USD` |
| Tope por corrida | guion $2 · reescritura $1 · producción `MAX_BUDGET_USD` | — |
| Turnos del director | guion 40 · reescritura 20 · producción 80 | — |

Además el estudio hace **un video a la vez** (409 si ya hay uno en curso).

## 6. Dónde corre

```
GitHub (main) ──Actions──▶ ECR (imagen) ──▶ ECS Fargate (8 vCPU / 16 GB, 1 tarea)
                     └──▶ S3 (web) ──┐            │ claude -p + Chromium + Remotion + ffmpeg
                                     ▼            ▼
                Navegador ──▶ CloudFront ──/api/*──▶ ALB ──▶ contenedor
                                     └──/*──▶ S3 web
Secrets Manager: ANTHROPIC_API_KEY, ELEVENLABS_API_KEY   ·   S3 outputs: efectos (sfx/) y videos
```

Infraestructura en Terraform: `infra/` (rama `infra/terraform`, PR #2). Región `us-east-2`.

## 7. CI/CD

| Workflow | Cuándo | Qué hace |
|---|---|---|
| `ci.yml` | Cada PR y cada push a `main` | Revisa que la web, el servidor y los scripts del harness carguen |
| `deploy-web.yml` | Merge a `main` con cambios en `web/` | Sube `web/` a S3 y limpia la caché de CloudFront (~1 min) |
| `deploy-studio.yml` | Merge a `main` con cambios en `server/`, `harness/` o `Dockerfile` | Baja los efectos de S3, construye la imagen, la sube a ECR y reinicia Fargate (~15 min; corta un video en curso) |

Los deploys usan OIDC: GitHub Actions asume un rol de AWS que **solo acepta pushes a `main` de este repo**. No hay llaves de AWS guardadas en GitHub. Un PR corre `ci.yml` pero no despliega; se despliega al hacer merge.

## 8. Trabajar en local

```bash
cp .env.example .env          # ANTHROPIC_API_KEY, ELEVENLABS_API_KEY (opcional)
MOCK=1 node server/index.ts   # simulación completa en http://localhost:8080, sin gastar
docker compose up             # el estudio real, con el mismo entorno que en AWS
```

Para la web basta con `MOCK=1`: emite exactamente el mismo `Snapshot` que el estudio real, incluida la pausa del guion, las voces y la pregunta de idioma (`MOCK_REPO_LANG=en`).
