// Modo simulación (MOCK=1): reproduce una corrida completa en ~45 s, sin gastar en el modelo.
// Sirve para diseñar la web contra datos realistas. Usa como resultado el video de MOCK_VIDEO.
import {existsSync} from 'node:fs';
import {AGENT_UI, type AgentId} from './agents.ts';
import type {Job, AgentNode, RunMode} from './types.ts';

type Beat = {at: number; agent: AgentId; tools: string[]; msgs: string[]; summary: string; dur: number};
const BEATS: Beat[] = [
  {at: 1, agent: 'repo', dur: 6, tools: ['Lee el README del repo', 'Lee package.json', 'Escribe facts.json'], msgs: ['Encontré el pitch: cobros CoDi a toda tu agenda, desde WhatsApp'], summary: 'En Corto cobra la agenda de una profesional por WhatsApp y avisa «¡Ya cayó!» solo cuando el banco confirma.'},
  {at: 1, agent: 'landing', dur: 9, tools: ['Abre la landing en Chromium (Playwright)', 'Captura la página completa', 'Extrae colores y fuentes del CSS', 'Copia las fuentes del producto'], msgs: ['La marca usa lima #c8f135 sobre casi negro', 'Fuentes: Bricolage Grotesque y Geist'], summary: 'Paleta: fondo #0b0b0c, acento lima #c8f135. Se ven chats con botones «Sí, mándalos» que sirven para primeros planos.'},
  {at: 11, agent: 'guion', dur: 8, tools: ['Lee la guía de historia', 'Escribe script.md', 'Escribe story.json'], msgs: ['La protagonista tiene 12 citas y no sabe quién pagó', 'Un solo día: agenda → chat → «¡Ya cayó!» → 11 de 12'], summary: '9 momentos en 25 s, un mundo con 3 lugares y una cámara que viaja por el día.'},
  {at: 0.5, agent: 'animador', dur: 10, tools: ['Lee el ejemplo de película', 'Escribe Film.tsx', 'Corre la revisión automática'], msgs: ['Primer plano del botón cuando se presiona', 'La cámara entra al logo y sale por el avatar del chat'], summary: 'Película escrita: latigazos entre lugares, 3 primeros planos y fondos que cambian con la hora.'},
  {at: 11, agent: 'revisor', dur: 6, tools: ['Renderiza la vista previa', 'Arma la hoja de contactos', 'Mira la hoja de contactos'], msgs: ['Gancho claro en 2 s; ningún texto encimado'], summary: 'APROBADO · promedio 4.7 de 5.'},
  {at: 18, agent: 'render', dur: 6, tools: ['Renderiza el MP4 final', 'Verifica duración y tamaño'], msgs: ['25 s a 1080×1920'], summary: 'Listo: 25 s, 1080×1920.'},
];

export class MockRunner {
  private timers: NodeJS.Timeout[] = [];
  private job: Job;
  private onChange: (final?: boolean) => void;
  private video: string;
  constructor(job: Job, video: string, onChange: (final?: boolean) => void) {
    this.job = job; this.video = video; this.onChange = onChange;
  }

  start(mode: RunMode = {kind: 'plan'}) {
    const s = this.job.snapshot;
    const planning = mode.kind === 'plan' || mode.kind === 'replan';
    s.status = 'running'; s.phase = planning ? 'plan' : 'produce';
    s.result = null; s.error = null;
    if (mode.kind === 'plan') { s.agents = []; s.log = []; s.progress = 0; for (const st of s.stages) { st.status = 'pending'; st.ms = null; } }
    const want = mode.kind === 'plan' ? ['repo', 'landing', 'guion'] : mode.kind === 'replan' ? ['guion'] : ['animador', 'revisor', 'render'];
    const beats = BEATS.filter((b) => want.includes(b.agent)).map((b) => (mode.kind === 'replan' ? {...b, at: 0.5} : b));
    const end = Math.max(...beats.map((b) => b.at + b.dur)) + 1;
    const t0 = Date.now();
    const at = (sec: number, fn: () => void) => this.timers.push(setTimeout(() => { fn(); s.metrics.elapsed_ms = Date.now() - t0; this.derive(); this.onChange(); }, sec * 1000));
    at(0.3, () => s.log.push({t: 0.3, stage: 'main', msg: mode.kind === 'plan' ? 'Voy a investigar tu repo y tu página al mismo tiempo.' : mode.kind === 'replan' ? `Le paso tus cambios al guionista: ${mode.feedback}` : 'Aprobaste la historia. Empezamos a animar.'}));
    const run = Date.now().toString(36);
    beats.forEach((b, bi) => {
      const ui = AGENT_UI[b.agent];
      const id = `mock_${run}_${bi}`;
      at(b.at, () => {
        s.agents.push({id, type: b.agent, label: ui.label, stage: ui.stage, task: b.tools[0], status: 'running', started_ms: b.at * 1000, ms: null, msg: null, tools: [], summary: null} as AgentNode);
        if (mode.kind === 'plan' && bi === 0) { s.artifacts.capture_url = null; s.artifacts.palette = []; s.artifacts.sheet_url = null; s.artifacts.scenes = []; s.artifacts.idea = null; }
        s.log.push({t: b.at, stage: ui.stage, agent: b.agent, msg: `${ui.label}: empezó`});
      });
      b.tools.forEach((title, ti) => {
        const tStart = b.at + (ti * b.dur) / (b.tools.length + 1);
        at(tStart, () => s.agents.find((a) => a.id === id)!.tools.push({id: `${id}_${ti}`, name: 'Bash', title, status: 'running'}));
        at(tStart + b.dur / (b.tools.length + 1) - 0.2, () => { const t = s.agents.find((a) => a.id === id)!.tools.find((x) => x.id === `${id}_${ti}`); if (t) t.status = 'done'; });
      });
      b.msgs.forEach((m, mi) => at(b.at + ((mi + 1) * b.dur) / (b.msgs.length + 1), () => { s.agents.find((a) => a.id === id)!.msg = m; }));
      at(b.at + b.dur, () => {
        const a = s.agents.find((x) => x.id === id)!;
        a.status = 'done'; a.ms = b.dur * 1000; a.summary = b.summary;
        s.log.push({t: b.at + b.dur, stage: ui.stage, agent: b.agent, msg: `${ui.label} terminó: ${b.summary}`});
        if (b.agent === 'landing') { s.artifacts.capture_url = '/mock/captura.jpg'; s.artifacts.palette = [['bg', '#0b0b0c'], ['surface', '#1a1a1d'], ['text', '#f4f4f0'], ['accent', '#c8f135'], ['border', '#26262a']].map(([name, value]) => ({name, value})); }
        if (b.agent === 'revisor') s.artifacts.sheet_url = '/mock/hoja.jpg';
        if (b.agent === 'guion') {
          s.artifacts.idea = 'Una profesional con 12 citas no sabe quién ya pagó; En Corto le avisa «¡Ya cayó!» solo cuando el banco confirma.';
          const lines = ['12 citas hoy. ¿Quién ya pagó?', 'Pedir capturas. Revisar el banco.', 'En Corto', 'Tú lo pides. Tú dices que sí.', 'El banco confirma. ¡Ya cayó!', 'Cobra tu día con un solo mensaje.'];
          if (mode.kind === 'replan') lines[1] = 'Capturas falsas. Horas revisando el banco.';
          const durs = [2.8, 3, 3.4, 4.6, 5.2, 6];
          let from = 0;
          s.artifacts.scenes = lines.map((h, i) => { const sc = {id: `s${i + 1}`, headline: h, beat: ['Gancho', 'Tensión', 'Giro', 'Prueba', 'Clímax', 'Cierre'][i], from, dur: durs[i]}; from += durs[i]; return sc; });
        }
      });
    });
    at(end, () => {
      s.metrics.cost_usd = 0;
      if (planning) { s.status = 'awaiting_approval'; s.progress = 0.4; }
      else if (existsSync(this.video)) {
        this.job.videoPath = this.video;
        s.status = 'succeeded'; s.progress = 1;
        s.result = {video_url: `/api/jobs/${this.job.id}/video`, download_url: `/api/jobs/${this.job.id}/video?download=1`, duration_s: 25, width: 1080, height: 1920};
      } else {
        s.status = 'failed'; s.error = {code: 'mock_video_missing', message: `No existe MOCK_VIDEO: ${this.video}`};
      }
      this.onChange(true);
    });
  }

  private derive() {
    const s = this.job.snapshot;
    for (const st of s.stages) {
      const mine = s.agents.filter((a) => a.stage === st.id);
      if (!mine.length) continue;
      st.status = mine.some((a) => a.status === 'running') ? 'running' : 'done';
      st.ms = st.status === 'done' ? mine.reduce((m, a) => m + (a.ms ?? 0), 0) : null;
      s.stage = st.id;
    }
    s.progress = s.status === 'succeeded' ? 1 : Math.min(0.97, new Set(s.agents.filter((a) => a.status === 'done').map((a) => a.type)).size / 6);
  }

  stop() { this.timers.forEach(clearTimeout); }
}
