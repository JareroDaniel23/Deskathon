# SPEC — Video de Lanzamiento para Builders (MVP)

## 1. Objetivo del Producto
Permitir que cualquier persona (técnica o no) pegue el enlace de un repositorio público de GitHub y reciba un video vertical (9:16, MP4) de lanzamiento hecho con Motion Graphics y subtítulos quemados, generado de punta a punta por 4 agentes de IA coordinados.

## 2. Reglas de Diseño (UX sin chat)
- **Prohibido usar interfaz de chat.** El flujo es un formulario mínimo: 1 input principal (URL del repo), 1 input opcional (URL de la landing), selector visual de formato (por defecto en `Automático`) y 1 botón: **"Crear mi video"**.
- **Cero jerga técnica en la UI:** No mostrar palabras como "job", "pipeline", "SSE", "JSON", "backend" o "prompt".
- **Visibilidad de agentes:** Mientras se procesa, la pantalla debe mostrar 4 etapas en vivo (Investigando → Guion → Animando → Renderizando) con mensajes cortos en lenguaje natural de lo que cada agente va descubriendo y decidiendo.

## 3. Formatos Soportados (Alcance Cerrado)
Todos los videos finales son **1080×1920 (9:16), 30 fps, MP4 con subtítulos quemados** y gancho visual en los primeros 3 segundos:
1. **`launch_30` (Launch 30 s):** Gancho (≤3 s) + qué es + para quién + CTA (4–5 escenas).
2. **`demo` (Demo del producto):** 3 momentos clave del producto en pantalla + qué resuelve cada uno.
3. **`tutorial` (Tutorial rápido):** "Cómo + resultado" + 3 pasos numerados en pantalla.
4. **`auto` (Por defecto):** El Agente 2 elige el mejor formato según el producto.

## 4. Exclusiones Estrictas (Out of Scope v1)
- NO voz en off (los subtítulos cargan el video).
- NO generación de video con IA generativa (Veo/Runway/Sora); solo Motion Graphics por código/plantillas.
- NO estilo libre escrito por el usuario.
- NO login, cuentas, pagos, base de datos, editor en navegador ni cola múltiple (1 video a la vez).
- NO panel de Deska en v1.

## 5. Criterios de Aceptación (Given / When / Then)
- **CA-1 (Solo 1 link):** Dado que el usuario solo pega una URL válida de GitHub público y da clic en "Crear mi video", el sistema usa automáticamente el campo `homepage` del repo (si existe) o solo el README, elige el formato en `auto` y genera el MP4.
- **CA-2 (Progreso real):** Dado un proceso en ejecución, la UI actualiza las 4 tarjetas de agentes en orden y muestra la barra de progreso del render sin recargar la página.
- **CA-3 (Resultado usable):** Al finalizar, el usuario puede reproducir el video vertical en la misma página (con seek funcional) y descargarlo como `.mp4`.
- **CA-4 (Resiliencia):** Si la landing falla o es bloqueada, el sistema continúa usando solo el repo sin fallar. Si el LLM devuelve un JSON inválido, el sistema reintenta 1 vez y, si vuelve a fallar, usa una especificación de respaldo.
- **CA-5 (Go / No-Go Viernes AM):** 3 de 3 corridas exitosas de punta a punta para un clip de 10 s, tardando ≤ 2 min y costando ≤ $0.10 USD por corrida.
