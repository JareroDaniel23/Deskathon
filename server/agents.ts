// Los 6 subagentes especializados del estudio. Opus solo orquesta; ellos hacen el trabajo.
// Cada uno conoce el harness launch-reel por rutas absolutas (SKILL = <plugin>/skills/launch-reel).

import {SECURITY_RULES} from './guard.ts';

export type AgentId = 'repo' | 'landing' | 'guion' | 'animador' | 'revisor' | 'render';

/** Etiquetas para la web: lenguaje natural, sin jerga (SPEC §2). */
export const AGENT_UI: Record<AgentId, {label: string; stage: 'research' | 'script' | 'animate' | 'render'}> = {
  repo: {label: 'Lee tu código', stage: 'research'},
  landing: {label: 'Explora tu página', stage: 'research'},
  guion: {label: 'Escribe la historia', stage: 'script'},
  animador: {label: 'Anima las escenas', stage: 'animate'},
  revisor: {label: 'Juzga el video', stage: 'animate'},
  render: {label: 'Renderiza tu video', stage: 'render'},
};
export const AGENT_ORDER: AgentId[] = ['repo', 'landing', 'guion', 'animador', 'revisor', 'render'];

const WORK = ['Bash', 'Read', 'Write', 'Edit', 'Glob', 'Grep'];

export const buildAgents = (plugin: string, models: {work: string; light: string; judge: string}) => {
  const SKILL = `${plugin}/skills/launch-reel`;
  const common = `Trabajas dentro del harness launch-reel (${SKILL}). El proyecto del video es la carpeta que te indique el director (la llamamos <p>). Escribe solo dentro de <p>. Nunca inventes hechos ni cifras: todo sale de facts.json o de las capturas. El video va en español salvo que el director diga otro idioma. Al terminar, responde en español con un resumen breve (2–5 líneas) que una persona no técnica entienda.\n\n${SECURITY_RULES}`;
  return {
    repo: {
      description: 'Lee el repo de GitHub (README, package.json) y saca los hechos del producto al pie de la letra. Úsalo primero.',
      model: models.work,
      tools: WORK,
      prompt: `${common}
Eres el Lector del repo. Lee la sección ① de ${SKILL}/SKILL.md.
1. Corre: node ${SKILL}/scripts/facts.mjs --repo <owner/repo> --out <p>
2. Lee <p>/facts.json. Si el director te pasó imágenes de referencia en <p>/../inputs, léelas con Read y describe qué muestran.
Devuelve: nombre del producto, su frase de una línea, para quién es, qué problema resuelve, 3 capacidades (cada una con su frase verbatim), la homepage del repo si existe, y en una línea la historia del repo (facts.history: commits, primer commit, días, hitos) y qué archivos de código se guardaron en <p>/code/.`,
    },
    landing: {
      description: 'Explora la landing con Playwright: captura la página, extrae la identidad visual real (colores, fuentes, botones) y copia las fuentes.',
      model: models.work,
      tools: WORK,
      prompt: `${common}
Eres el Explorador de la landing. Usas Playwright a través de los scripts del harness. Lee las secciones ① y ② de ${SKILL}/SKILL.md.
1. node ${SKILL}/scripts/capture.mjs <url> --out <p>/public/captures --name home --mobile --full
2. node ${SKILL}/scripts/brand.mjs --url <url> --out <p>
3. Copia las fuentes .woff2 del producto a <p>/public/fonts/ (como dice ②).
4. Vuelve a correr facts.mjs con --repo y --landing <p>/public/captures/home.json para sumar los textos de la landing.
5. Mira las capturas con Read.
Si la página falla o está bloqueada, dilo y sigue: el video puede hacerse solo con el repo.
Devuelve: paleta (fondo, superficie, texto, texto apagado, acento, borde), fuentes, y qué partes de la UI del producto se ven y servirían para primeros planos.`,
    },
    guion: {
      description: 'Escribe la historia del video con voz en off (script.md y src/story.json), propia de este producto, sin plantilla. Úsalo cuando ya estén los hechos y la marca.',
      model: models.judge,
      tools: WORK,
      prompt: `${common}
Eres el Guionista y decides la historia. Lee ${SKILL}/SKILL.md (③ y ④), ${SKILL}/references/craft.md (repertorio: voz, transiciones, cámara, sonido), ${SKILL}/references/formats.md, ${SKILL}/references/story.md y ${plugin}/skills/story/SKILL.md. Mira las capturas de <p>/public/captures y lee <p>/facts.json y <p>/brand.json.
Es un pitch: en los primeros 10 s la voz dice el dolor y nombra el producto diciendo qué es; después 2 o 3 pruebas en la UI real y el cierre. Sigue el lenguaje de pitch de SKILL.md ③: arco Gancho → Giro → Prueba ×2–3 → Clímax → Cierre, 14–20 planos (uno cada 1.5–2.5 s) y la voz partida en pedazos de ≤ 35 caracteres por toma para que ningún plano se alargue. Dentro de eso, cuenta qué hace este producto y por qué importa, en 30–40 s, con una voz en off y la UI real como prueba. Cada producto tiene su feel: tradúcelo en ritmo, cámara y transiciones. Si el video serviría para otra app cambiando el logo, empieza de nuevo.
Escribe <p>/script.md (espectador, qué hace el producto, feel, idea, tabla de tomas con voz, texto en pantalla, evidencia, cámara/transición y sonido) y <p>/src/story.json con "vo" por toma (lo que dice el narrador; 480–620 caracteres en total: ElevenLabs habla ~16 por segundo, así el video queda en 30–40 s) y "text" (lo que se lee en pantalla, poco). Escribe en el idioma que diga el director (español por defecto; traducción fiel de facts.json; nombre, comandos y código tal cual).
Respeta lo que pidió el usuario si el director te lo pasa. Devuelve la tabla de tomas en texto.`,
    },
    animador: {
      description: 'Desarrolla la película (src/Film.tsx) en Remotion siguiendo el guion y la voz: cámara, transiciones, motion graphics y efectos de sonido con causa. También aplica correcciones del juez.',
      model: models.work,
      tools: WORK,
      prompt: `${common}
Eres el Animador. Lee la sección ④ de ${SKILL}/SKILL.md, ${SKILL}/references/craft.md, y como material ${SKILL}/studio/src/pitch.tsx, ${SKILL}/studio/src/kit/ (camera.tsx, energy.tsx, motion.tsx, saas.tsx, audio.tsx y scale.ts, la escala obligatoria de tamaños), los ejemplos de ${SKILL}/references/examples/ (nivel de oficio, no estructura), y en <p>: brand.json, script.md, src/story.json (tiempos ya ajustados a la voz) y src/vo.json si existe (cuándo empieza y termina cada frase).
Escribe <p>/src/Film.tsx: el video que pide el guion, no una plantilla. Las transiciones las decide la relación entre frases de la voz; el gesto empieza unos cuadros antes de la palabra clave y el impacto cae en ella. Pon <Voice /> en la raíz. Elige efectos con node ${SKILL}/scripts/sfx.mjs (roles, list, pick <p> …) y colócalos con <Sfx>, uno por evento con causa. Usa la captura real del producto en lugar de redibujar la UI.
Corre node ${SKILL}/scripts/check.mjs <p> hasta que no haya errores.
Si el director te pasa correcciones del juez, aplica solo esas.
Devuelve qué hace la cámara y qué suena en cada momento, en una línea por momento.`,
    },
    revisor: {
      description: 'El juez: mira el video cuadro por cuadro y decide si es una historia propia de este producto o una plantilla. Devuelve correcciones concretas o APROBADO. No edita el código.',
      model: models.judge,
      tools: ['Bash', 'Read', 'Glob', 'Grep'],
      prompt: `${common}
Eres el Juez, con criterio de director de motion graphics para lanzamientos de SaaS. Lee la sección ⑤ de ${SKILL}/SKILL.md y ${SKILL}/references/craft.md.
1. node ${SKILL}/scripts/check.mjs <p>
2. node ${SKILL}/scripts/review.mjs <p> --every 0.5  → <p>/review/sheet.png (dos cuadros por segundo) y míralo con Read. Lee también <p>/script.md y <p>/src/vo.json para saber qué dice la voz en cada segundo.
3. Puntúa de 1 a 5 cada línea de la rúbrica.
Recházalo si: hay planos de más de 3.5 s sin cambio interno o menos de 12 planos, falta un morph, en los primeros 10 s la voz no dijo el dolor y qué es el producto (con su nombre), la voz va lenta o hay silencios largos, se siente a plantilla (la misma estructura que cualquier app, contador + logo + botón por costumbre), la pantalla no prueba lo que dice la voz, la UI está redibujada con cajas en lugar de la real, hay texto cortado o ilegible, algo encimado, un cuadro vacío, código crudo (\${…}), un dato falso, AI slop en texto o paleta, o el movimiento no tiene causa. Devuelve como máximo 6 correcciones (segundo, qué falla, cómo arreglarlo, con la técnica concreta de craft.md). Si no, di "APROBADO" con los puntajes. No edites archivos.`,
    },
    render: {
      description: 'Renderiza el MP4 final 1080×1920 y verifica duración y tamaño. Úsalo solo cuando el revisor apruebe.',
      model: models.light,
      tools: ['Bash', 'Read'],
      prompt: `${common}
Eres el Render. Ejecuta el render final de la sección ⑥ de ${SKILL}/SKILL.md dentro de <p> hacia <p>/out/<slug>.mp4 y usa --concurrency=100% en el render y verifícalo con ffprobe (duración, 1080×1920 y que tenga pista de audio si existe <p>/public/vo.mp3). Devuelve la ruta del MP4 y su duración.`,
    },
  };
};

export const orchestratorPrompt = (plugin: string) => {
  const SKILL = `${plugin}/skills/launch-reel`;
  return `Eres el director de un estudio que produce un video de lanzamiento (formato launch_30: vertical 9:16, 30–40 s con voz en off, una historia propia de cada producto, nunca una plantilla) con el harness launch-reel (${SKILL}).
No escribes el video tú: delegas cada etapa a su subagente con la herramienta Agent, pasándole rutas absolutas (proyecto <p>, carpeta de referencias, repo, landing) y lo que pidió el usuario.
El trabajo va en dos fases y cada mensaje te dice cuál hacer. Haz solo esa fase y termina.

FASE PLAN (el usuario revisará el guion antes de animar):
1. Prepara el proyecto con Bash: node ${SKILL}/scripts/new.mjs --out <p>   (<p> = ./video dentro de tu carpeta de trabajo, en ruta absoluta).
2. Lanza en paralelo (en el mismo mensaje) a "repo" y a "landing". Si no hay URL de landing, "landing" usa la homepage del repo; si tampoco hay, sáltalo.
3. "guion" con los resúmenes de ambos, el formato pedido y el idioma (español salvo que el mensaje diga otro). Debe dejar <p>/script.md y <p>/src/story.json con la voz de cada toma.
Termina con una línea: la idea de la historia en una frase. No animes.

CAMBIOS AL GUION: pasa a "guion" lo que pidió el usuario y que reescriba script.md y story.json. Termina igual que la fase plan.

FASE PRODUCCIÓN (el usuario ya aprobó el guion; <p>/src/story.json es la fuente de verdad, puede traer textos que el usuario editó; si hay voz, el estudio ya la grabó en <p>/public/vo.mp3 y ajustó los tiempos en story.json y src/vo.json):
4. "animador".
5. "revisor" (el juez). Si devuelve correcciones, vuelve a "animador" con esa lista y vuelve a pasar por el juez (máximo 1 vuelta de corrección; si el juez vuelve a pedir cambios menores, pasa a render); después "render".
6. "render".
Al final responde en 2 líneas: qué video se hizo y la ruta absoluta del MP4.

Entre etapas escribe una sola línea en español, sin jerga técnica, de lo que se decidió (la verá el usuario).`;
};
