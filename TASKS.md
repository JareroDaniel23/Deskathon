# TASKS — Plan de Ejecución (Sáb 12 Dic, 12:00 límite)

## Fase 0 — Setup (Jueves noche, 15 min)
- [ ] Crear repo público vacío en `C:\dev\deskathon` (fuera de OneDrive) y subir `PLAN.md`, `RESEARCH.md`, `SPEC.md`, `CONTRACTS.md` y `TASKS.md`.
- [ ] Definir el repo y landing propios para la demo.
- [ ] Crear `GITHUB_TOKEN` (fine-grained, solo lectura repos públicos) y API key del LLM en `.env` (ignorado en `.gitignore`).
- [ ] En la máquina de render: instalar Remotion y correr `npx remotion browser ensure`.

## Fase 1 — Prueba Punta a Punta de 10 s (Viernes AM)
**Luis (Backend / Pipeline):**
- [ ] Implementar Agente 1 (GitHub 3 requests + landing + `ResearchBrief`).
- [ ] Implementar Agentes 2 y 3 (Guion + `VideoSpec` validado con Zod + 1 reintento + fallback).
- [ ] Crear 3 plantillas base en Remotion (`hook`, `feature`, `cta`) + subtítulos quemados + fuente local.
- [ ] Conectar orquestador, SSE, entrega de MP4 con `Range` y log de métricas en `runs.jsonl`.
- [ ] **Hito:** 3 de 3 corridas OK de 10 s (≤ 2 min, ≤ $0.10 USD).

**JR (Frontend / Web):**
- [ ] Inicializar React + Tailwind (Vite) con proxy `/api` al backend.
- [ ] Construir pantalla única (input repo, input landing opcional, 3 botones de formato + auto, botón "Crear mi video").
- [ ] Construir tracker en vivo de las 4 etapas + logs + reproductor `<video>` 9:16 + botón "Descargar".
- [ ] Probar UI completa contra un endpoint/servicio *mock* que emita `JobSnapshot` idéntico a `CONTRACTS.md`.

## Fase 2 — Integración y 3 Formatos (Viernes PM)
- [ ] Conectar Frontend de JR al Backend real de Luis (apagar mock).
- [ ] Completar las ~7 plantillas Remotion y escalar duración a 30–45 s para `launch_30`, `demo` y `tutorial`.
- [ ] Validar 1 repo público ajeno (aunque la landing salga `skipped`).
- [ ] Grabar el video de demo de 2 minutos mostrando el flujo real y el reparto de agentes.

## Fase 3 — Entrega con Colchón (Sábado 09:00–11:00)
- [ ] Pulir `README.md` y descripción de entrega.
- [ ] Verificar que el repo público esté limpio y el video de 2 min se vea/escuche bien.
- [ ] Enviar entrega antes de las 11:00 AM.
