// Los subagentes especializados del estudio. Opus solo orquesta; ellos hacen el trabajo.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {SECURITY_RULES} from './guard.ts';

export type AgentId = 'repo' | 'landing' | 'guion' | 'voz' | 'animador' | 'revisor' | 'sonido' | 'render';

/** Etiquetas para la web: lenguaje natural, sin jerga (SPEC §2). */
export const AGENT_UI: Record<AgentId, {label: string; stage: 'research' | 'script' | 'animate' | 'render'}> = {
  repo: {label: 'Entiende tu producto', stage: 'research'},
  landing: {label: 'Explora tu página', stage: 'research'},
  guion: {label: 'Escribe la historia', stage: 'script'},
  voz: {label: 'Escribe la voz', stage: 'script'},
  animador: {label: 'Anima las escenas', stage: 'animate'},
  revisor: {label: 'Revisa cuadro por cuadro', stage: 'animate'},
  sonido: {label: 'Pone el sonido', stage: 'render'},
  render: {label: 'Renderiza tu video', stage: 'render'},
};
export const AGENT_ORDER: AgentId[] = ['repo', 'landing', 'guion', 'voz', 'animador', 'revisor', 'sonido', 'render'];

// Cada agente vive en su archivo: harness/launch-reel/agents/<id>.md (frontmatter + plan + tarjeta).
// Aquí solo se leen, se les suman las reglas comunes y se arman para Claude Code (--agents).
type AgentFile = {meta: Record<string, any>; body: string};

function parseAgent(file: string): AgentFile {
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`Agente sin frontmatter: ${file}`);
  const meta: Record<string, any> = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    const v = kv[2].trim();
    meta[kv[1]] = v.startsWith('[') ? v.slice(1, -1).split(',').map((x) => x.trim()).filter(Boolean) : v;
  }
  return {meta, body: m[2].trim()};
}

const agentsDir = (plugin: string) => path.join(plugin, 'agents');
const fill = (text: string, plugin: string) => text.replaceAll('{{SKILL}}', `${plugin}/skills/launch-reel`).replaceAll('{{PLUGIN}}', plugin);

const CARD_RULE = `Al terminar, responde en español con un resumen breve (2–5 líneas) que una persona no técnica entienda y, al final, tu tarjeta de verificación exactamente así:
TARJETA
✔ <punto de tu sección «Tarjeta» que cumpliste>
✖ <punto que no cumpliste> — <por qué>
Una línea por cada punto de tu sección «Tarjeta», sin inventar puntos nuevos. Sé honesto: un ✖ con su razón vale más que un ✔ falso.`;

export const buildAgents = (plugin: string, models: {work: string; light: string; judge?: string}) => {
  const SKILL = `${plugin}/skills/launch-reel`;
  const common = `Trabajas dentro del harness launch-reel (${SKILL}). El proyecto del video es la carpeta que te indique el director (la llamamos <p>). Escribe solo dentro de <p>. Nunca inventes hechos ni cifras: todo sale de facts.json o de las capturas.\n\n${SECURITY_RULES}`;
  const pick = (m: string) => (m === 'judge' ? models.judge ?? models.work : m === 'light' ? models.light : models.work);
  const out: Record<string, {description: string; model: string; tools: string[]; prompt: string}> = {};
  for (const id of AGENT_ORDER) {
    const {meta, body} = parseAgent(path.join(agentsDir(plugin), `${id}.md`));
    const skills: string[] = meta.skills ?? [];
    const tools: string[] = [...(meta.tools ?? ['Bash', 'Read']), ...(skills.length ? ['Skill'] : [])];
    const load = skills.length ? `Antes de trabajar, carga tus skills con la herramienta Skill: ${skills.join(', ')}. Sigue tu plan y el de esas skills; no te salgas de él ni hagas trabajo de otro agente.\n\n` : '';
    out[id] = {description: meta.description, model: pick(meta.model ?? 'work'), tools, prompt: `${common}\n\n${load}${fill(body, plugin)}\n\n${CARD_RULE}`};
  }
  return out;
};

export const orchestratorPrompt = (plugin: string) => fill(parseAgent(path.join(agentsDir(plugin), 'director.md')).body, plugin);
