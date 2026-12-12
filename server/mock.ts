// Modo simulación (MOCK=1): reproduce una corrida completa en ~45 s, sin gastar en el modelo.
// Sirve para diseñar la web contra datos realistas. Usa como resultado el video de MOCK_VIDEO.
import {addYoutube} from './extras.ts';
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {AGENT_UI, type AgentId} from './agents.ts';
import type {Job, AgentNode, RunMode} from './types.ts';

const MOCK_CARDS: Partial<Record<string, {ok: boolean; text: string}[]>> = {
  repo: [{ok: true, text: 'facts.json trae nombre, frase y capacidades'}, {ok: true, text: 'cada cifra está en facts.json'}],
  landing: [{ok: true, text: 'la captura se ve completa'}, {ok: true, text: 'paleta sacada del CSS real'}],
  guion: [{ok: true, text: 'el gancho es un dolor mostrado con interfaz'}, {ok: true, text: 'el producto aparece antes de 10 s'}, {ok: true, text: '16 tomas, 34 s'}],
  voz: [{ok: true, text: 'abre con un dolor en segunda persona'}, {ok: true, text: 'cada cifra va con su sustantivo'}],
  animador: [{ok: true, text: '4 piezas de motion-kit y un morph'}, {ok: false, text: 'un plano dura 3.8 s — es el cierre con el logo'}],
  revisor: [{ok: true, text: 'ningún texto cortado'}, {ok: true, text: 'veredicto: APROBADO'}],
  sonido: [{ok: true, text: '12 efectos con causa visible'}],
  render: [{ok: true, text: '1080×1920 con audio'}],
};
type Beat = {at: number; agent: AgentId; tools: string[]; msgs: string[]; summary: string; dur: number};
const BEATS: Beat[] = [
  {at: 1, agent: 'repo', dur: 6, tools: ['Lee el README del repo', 'Lee package.json', 'Escribe facts.json'], msgs: ['Encontré el pitch: tus clientes reservan por WhatsApp y tú solo llegas a cortar'], summary: 'Turno contesta los mensajes de la barbería, ofrece horas libres y aparta la cita en la agenda.'},
  {at: 1, agent: 'landing', dur: 9, tools: ['Abre la landing en Chromium (Playwright)', 'Captura la página completa', 'Extrae colores y fuentes del CSS', 'Copia las fuentes del producto'], msgs: ['La marca usa naranja #ff7a45 sobre azul marino', 'Fuentes: Wix Madefor Display y Figtree'], summary: 'Paleta: fondo #12161f, acento naranja #ff7a45. El chat con las horas libres sirve para primeros planos.'},
  {at: 11, agent: 'guion', dur: 8, tools: ['Lee la guía de historia', 'Escribe el guion', 'Ordena las escenas'], msgs: ['El barbero corta y suena el teléfono', 'Turno contesta por WhatsApp y la cita cae sola en la agenda'], summary: '6 momentos en 27 s con voz, del teléfono que suena a la agenda llena.'},
  {at: 19.5, agent: 'voz', dur: 4, tools: ['Lee el guion y la marca', 'Escribe la voz de cada toma', 'Corre la revisión automática'], msgs: ['En 6 s ya se oye qué es y qué resuelve'], summary: 'Voz lista: una frase por toma, a ritmo de anuncio.'},
  {at: 0.5, agent: 'animador', dur: 10, tools: ['Lee el ejemplo de película', 'Escribe Film.tsx', 'Corre la revisión automática'], msgs: ['Primer plano del toque en «11:30»', 'La hora tocada se transforma en la fila de la agenda'], summary: 'Película escrita: cortes al ritmo, un iris hacia la marca y una hora que se vuelve cita.'},
  {at: 17.5, agent: 'sonido', dur: 4, tools: ['Lee los cortes y la voz', 'Elige efectos del paquete', 'Escribe Sound.tsx'], msgs: ['Golpe seco cuando cae el sello'], summary: '9 efectos, cada uno con su causa.'},
  {at: 11, agent: 'revisor', dur: 6, tools: ['Renderiza la vista previa', 'Arma la hoja de contactos', 'Mira la hoja de contactos'], msgs: ['Gancho claro en 2 s; ningún texto encimado'], summary: 'APROBADO · promedio 4.7 de 5.'},
  {at: 22, agent: 'render', dur: 6, tools: ['Renderiza el MP4 final', 'Verifica duración y tamaño'], msgs: ['18 s a 1080×1920'], summary: 'Listo: 18 s, 1080×1920.'},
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
    const want = mode.kind === 'plan' ? ['repo', 'landing', 'guion', 'voz'] : mode.kind === 'replan' ? ['guion', 'voz'] : ['animador', 'revisor', 'sonido', 'render'];
    const beats = BEATS.filter((b) => want.includes(b.agent)).map((b) => (mode.kind === 'replan' ? {...b, at: b.agent === 'voz' ? 9 : 0.5} : b));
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
        a.status = 'done'; a.ms = b.dur * 1000; a.summary = b.summary; a.card = MOCK_CARDS[b.agent];
        s.log.push({t: b.at + b.dur, stage: ui.stage, agent: b.agent, msg: `${ui.label} terminó: ${b.summary}`});
        if (b.agent === 'landing') { s.artifacts.capture_url = '/mock/captura.jpg'; s.artifacts.palette = [['bg', '#12161f'], ['surface', '#1c2230'], ['text', '#f5f1ea'], ['accent', '#ff7a45'], ['border', '#323b50']].map(([name, value]) => ({name, value})); }
        if (b.agent === 'revisor') s.artifacts.sheet_url = '/mock/hoja.jpg';
        if (b.agent === 'guion') {
          s.artifacts.idea = 'Un barbero corta con el teléfono sonando; con Turno sus clientes reservan por WhatsApp y la agenda se llena sola.';
          const en = this.job.input.lang === 'en';
          const vo = en
            ? ['You are mid-cut and the phone rings again. Your hands are busy.', 'Turno picks up for you.', 'Your client texts on WhatsApp, and Turno replies with your open slots.', 'One tap, and the appointment lands in your calendar.', 'A reminder goes out the day before, so fewer people miss their slot.', 'Turno. Try it free for 14 days.']
            : ['Estás a medio corte y vuelve a sonar el teléfono. Tienes las manos ocupadas.', 'Turno contesta por ti.', 'Tu cliente escribe por WhatsApp y Turno le responde con tus horas libres.', 'Un toque, y la cita queda apartada en tu agenda.', 'Un día antes le llega un recordatorio, y se pierden menos citas.', 'Turno. Pruébalo gratis 14 días.'];
          const text = en ? ['7 missed calls', '', '11:30?', 'Booked', '1 day before', 'Turno'] : ['7 llamadas perdidas', '', '¿11:30?', 'Apartada', '1 día antes', 'Turno'];
          if (mode.kind === 'replan' && !/idioma|inglés|español/i.test(mode.feedback)) vo[0] = en ? 'The phone rings. Again.' : 'Suena el teléfono. Otra vez.';
          const durs = [5.2, 2.2, 5.6, 4.4, 5.8, 3.6];
          let from = 0;
          s.artifacts.scenes = vo.map((v, i) => { const sc = {id: `s${i + 1}`, headline: text[i], vo: v, beat: null, from, dur: durs[i]}; from += durs[i]; return sc; });
          s.artifacts.repo_lang = process.env.MOCK_REPO_LANG ?? null;
          // story.json real para que la voz (simulada) pueda reajustar tiempos al aprobar.
          const src = path.join(this.job.dir, 'video/src');
          mkdirSync(src, {recursive: true});
          writeFileSync(path.join(src, 'story.json'), JSON.stringify({fps: 30, shots: s.artifacts.scenes.map((x) => ({id: x.id, beat: '', from: x.from, dur: x.dur, vo: x.vo, text: x.headline ? [x.headline] : []}))}, null, 2));
        }
      });
    });
    at(end, () => {
      s.metrics.cost_usd = 0;
      if (planning) { s.status = 'awaiting_approval'; s.progress = 0.4; }
      else if (existsSync(this.video)) {
        this.job.videoPath = this.video;
        s.status = 'succeeded'; s.progress = 1;
        s.result = {video_url: `/api/jobs/${this.job.id}/video`, download_url: `/api/jobs/${this.job.id}/video?download=1`, duration_s: 20, width: 1080, height: 1920, youtube_url: null, srt_url: null};
        void addYoutube(this.job, () => this.onChange());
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
