// Servidor del estudio: contrato de CONTRACTS.md (POST /api/jobs, snapshot por SSE, video con Range)
// + /api/health, /api/jobs/:id/revise y archivos de vista previa. Sin dependencias.
import http from 'node:http';
import {createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {spawn, spawnSync} from 'node:child_process';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Runner, emptySnapshot, type RunConfig} from './runner.ts';
import {MockRunner} from './mock.ts';
import type {Job, RunMode} from './types.ts';
import {isFormat} from './formats.ts';
import {cleanText, checkUserText, isPublicUrl, clientIp, takeJobSlot, LIMITS} from './guard.ts';
import {preview} from './preview.ts';
import {listVoices, narrate, voiceEnabled} from './voice.ts';
import {invitesEnabled, extractInviteCode, validateInviteCode, consumeInviteCode} from './invites.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 8080);
const JOBS_DIR = path.resolve(process.env.JOBS_DIR ?? path.join(ROOT, 'jobs'));
const WEB_DIR = path.join(ROOT, 'web');
const MOCK = process.env.MOCK === '1';
/** Normaliza un video de la app a H.264 sin audio (máx. 30 s, lado largo 1080) y saca 4 cuadros JPG. */
function prepareClip(raw: string, dir: string, base: string): Promise<boolean> {
  const run = (args: string[]) => new Promise<number>((ok) => spawn('ffmpeg', ['-loglevel', 'error', '-y', ...args], {stdio: 'ignore'}).on('close', (c) => ok(c ?? 1)));
  return (async () => {
    const mp4 = path.join(dir, `${base}.mp4`);
    const code = await run(['-i', raw, '-t', '30', '-an', '-vf', "scale='if(gt(iw,ih),min(1080,iw),-2)':'if(gt(iw,ih),-2,min(1080,ih))'", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
    rmSync(raw, {force: true});
    if (code !== 0) return false;
    await run(['-i', mp4, '-vf', 'thumbnail,fps=1/6', '-frames:v', '4', path.join(dir, `${base}-%d.jpg`)]);
    return true;
  })();
}

const MAX_BODY = 90 * 1024 * 1024; // imágenes y hasta 2 videos de la app en base64

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
const EXTRA_CORS_ORIGINS = new Set(
  (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);
function allowedOrigin(req: http.IncomingMessage): string | null | 'FORBIDDEN' {
  const origin = req.headers.origin;
  if (!origin) return null;
  const host = req.headers.host;
  if (host && (origin === `http://${host}` || origin === `https://${host}`)) return origin;
  if (EXTRA_CORS_ORIGINS.has(origin)) return origin;
  if ((MOCK || process.env.NODE_ENV !== 'production') && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return 'FORBIDDEN';
}
function applySecurityAndCors(req: http.IncomingMessage, res: http.ServerResponse): boolean {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
  const origin = allowedOrigin(req);
  if (origin === 'FORBIDDEN') return false;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Invite-Code');
  }
  return true;
}

const cfg: RunConfig = {
  plugin: process.env.LAUNCH_REEL_PLUGIN ?? path.join(ROOT, 'harness/launch-reel'),
  orchestratorModel: process.env.ORCHESTRATOR_MODEL ?? 'opus',
  workModel: process.env.WORK_MODEL ?? 'sonnet',
  lightModel: process.env.LIGHT_MODEL ?? 'haiku',
  judgeModel: process.env.JUDGE_MODEL ?? 'opus',
  budgetUsd: Number(process.env.MAX_BUDGET_USD ?? 5),
  runsLog: path.join(JOBS_DIR, 'runs.jsonl'),
};

mkdirSync(JOBS_DIR, {recursive: true});
const jobs = new Map<string, Job>();
const listeners = new Map<string, Set<http.ServerResponse>>();
const runners = new Map<string, {stop(): void}>();
let active: string | null = null;

// En modo simulación hace falta un video de muestra: si no hay MOCK_VIDEO, se genera uno con ffmpeg.
const mockVideo = () => {
  const demo = path.join(WEB_DIR, 'mock', 'demos', 'excalidraw-hd.mp4'); // el video de ejemplo (Excalidraw, hecho por el estudio)
  const v = process.env.MOCK_VIDEO ?? (existsSync(demo) ? demo : path.join(JOBS_DIR, '_muestra.mp4'));
  if (!existsSync(v)) spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0x0b0b0c:s=1080x1920:d=6', '-f', 'lavfi', '-i', 'color=c=0xc8f135:s=360x360:d=6', '-filter_complex', '[0][1]overlay=(W-w)/2:(H-h)/2', '-pix_fmt', 'yuv420p', v]);
  return v;
};

// ---------- utilidades ----------
const json = (res: http.ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end(JSON.stringify(body));
};
const fail = (res: http.ServerResponse, code: number, errCode: string, message: string, field?: string) =>
  json(res, code, {error: {code: errCode, message, ...(field ? {field} : {})}});

const readBody = (req: http.IncomingMessage) => new Promise<any>((resolve, reject) => {
  let size = 0; const chunks: Buffer[] = [];
  req.on('data', (c: Buffer) => { size += c.length; if (size > MAX_BODY) { reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => {
    try {
      const parsed = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return reject(new Error('bad_json'));
      resolve(parsed);
    } catch { reject(new Error('bad_json')); }
  });
  req.on('error', reject);
});

/** Acepta https://github.com/owner/repo(.git)(/...) u owner/repo. */
const parseRepo = (v: unknown): string | null => {
  const s = String(v ?? '').trim().replace(/\.git$/, '');
  // Solo para preparar ejemplos en local: ALLOW_LOCAL_REPOS=1 acepta una carpeta absoluta con git.
  if (process.env.ALLOW_LOCAL_REPOS === '1' && s.startsWith('/') && existsSync(path.join(s, '.git'))) return s;
  const m = s.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)/i) ?? s.match(/^([\w.-]+)\/([\w.-]+)$/);
  return m ? `${m[1]}/${m[2]}` : null;
};
const parseUrl = (v: unknown): string | null => {
  const s = String(v ?? '').trim();
  if (!s) return null;
  try { const u = new URL(/^https?:\/\//.test(s) ? s : `https://${s}`); return ['http:', 'https:'].includes(u.protocol) ? u.toString() : null; } catch { return null; }
};

const broadcast = (job: Job, final = false) => {
  const subs = listeners.get(job.id);
  if (!subs) return;
  const data = `data: ${JSON.stringify(job.snapshot)}\n\n`;
  for (const res of subs) {
    res.write(data);
    if (final) res.write(`event: ${job.snapshot.status === 'failed' ? 'error' : 'done'}\ndata: ${JSON.stringify({status: job.snapshot.status})}\n\n`);
  }
};

const onChange = (job: Job) => (final?: boolean) => {
  broadcast(job, final);
  if (final) { active = null; runners.delete(job.id); }
};

const launch = (job: Job, mode: RunMode) => {
  active = job.id;
  const r = MOCK ? new MockRunner(job, mockVideo(), onChange(job)) : new Runner(job, cfg, onChange(job));
  runners.set(job.id, r);
  r.start(mode);
  broadcast(job);
};

/** Límite de cambios por video y de gasto acumulado: devuelve el mensaje si ya no se puede. */
function overLimit(job: Job, kind: 'rewrites' | 'langs' | 'revisions', max: number, msg: string): string | null {
  if (MOCK) return null;
  if (job.usage[kind] >= max) return msg;
  if (job.usage.spent >= LIMITS.jobBudgetUsd) return 'Este video llegó a su límite de uso. Crea uno nuevo para seguir.';
  return null;
}

// ---------- rutas ----------
async function createJob(req: http.IncomingMessage, res: http.ServerResponse) {
  let body: any;
  try { body = await readBody(req); } catch (e: any) {
    return fail(res, e.message === 'too_large' ? 413 : 400, e.message, e.message === 'too_large' ? 'Las imágenes pesan demasiado (máximo 25 MB en total).' : 'No pude leer el formulario.');
  }
  const repo = parseRepo(body.repo_url);
  if (!repo) return fail(res, 400, 'invalid_repo', 'Pega el link de un repositorio público de GitHub, por ejemplo github.com/tu-usuario/tu-app.', 'repo_url');
  const landing = body.landing_url ? parseUrl(body.landing_url) : null;
  if (body.landing_url && !landing) return fail(res, 400, 'invalid_landing', 'El link de tu página no parece válido.', 'landing_url');
  if (landing && !MOCK && !(await isPublicUrl(landing))) return fail(res, 400, 'invalid_landing', 'Tu página tiene que ser un sitio público en internet.', 'landing_url');
  const prompt = cleanText(body.prompt, 1200);
  const bad = checkUserText(prompt, 'prompt');
  if (bad) return fail(res, 400, bad.code, bad.message, bad.field);
  const ip = clientIp(req);
  const inviteCheck = validateInviteCode(extractInviteCode(req, body), ip);
  if (!inviteCheck.ok) return fail(res, inviteCheck.status, inviteCheck.code, inviteCheck.message, inviteCheck.field);
  if (active) return fail(res, 409, 'busy', 'Ya hay un video en proceso. Espera a que termine y vuelve a intentarlo.');
  const limited = MOCK ? null : takeJobSlot(ip);
  if (limited) return fail(res, 429, limited.code, limited.message);

  const id = 'j_' + randomBytes(3).toString('hex');
  if (!consumeInviteCode(inviteCheck.code, id)) return fail(res, 403, 'invite_used', 'Ese código de invitación ya fue utilizado.', 'invite_code');
  const dir = path.join(JOBS_DIR, id);
  mkdirSync(path.join(dir, 'inputs'), {recursive: true});
  const images: string[] = [];
  let clips = 0;
  for (const [i, img] of (Array.isArray(body.images) ? body.images.slice(0, 8) : []).entries()) {
    const data = String(img?.data ?? '');
    const m = data.match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/);
    if (m) {
      const name = `ref-${i + 1}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`;
      writeFileSync(path.join(dir, 'inputs', name), Buffer.from(m[2], 'base64'));
      images.push(name);
      continue;
    }
    // Videos de la app (grabación de pantalla): se normalizan a MP4 sin audio y se sacan 4 cuadros para que los agentes los vean.
    const v = data.match(/^data:video\/(mp4|webm|quicktime);base64,(.+)$/);
    if (v && clips < 2) {
      clips++;
      const raw = path.join(dir, 'inputs', `clip-${clips}.src`);
      writeFileSync(raw, Buffer.from(v[2], 'base64'));
      if (await prepareClip(raw, path.join(dir, 'inputs'), `clip-${clips}`)) images.push(`clip-${clips}.mp4`);
    }
  }
  const job: Job = {
    id, dir,
    input: {repo, landing_url: landing, prompt: prompt || null, images, format: isFormat(body.format) ? body.format : 'auto', lang: body.lang === 'en' ? 'en' : 'es'},
    sessionId: null, videoPath: null, snapshot: emptySnapshot(id),
    usage: {rewrites: 0, langs: 0, revisions: 0, spent: 0},
  };
  job.snapshot.brief = {repo, landing_url: landing, prompt: job.input.prompt, images: images.length};
  job.snapshot.format = job.input.format;
  job.snapshot.artifacts.lang = job.input.lang;
  jobs.set(id, job);
  launch(job, {kind: 'plan'});
  json(res, 202, {job_id: id, events_url: `/api/jobs/${id}/events`, status_url: `/api/jobs/${id}`});
}

async function revise(job: Job, req: http.IncomingMessage, res: http.ServerResponse) {
  let body: any;
  try { body = await readBody(req); } catch { return fail(res, 400, 'bad_json', 'No pude leer tu pedido.'); }
  const msg = cleanText(body.message, 800);
  if (!msg) return fail(res, 400, 'empty', 'Escribe qué quieres cambiar.', 'message');
  const bad = checkUserText(msg, 'message');
  if (bad) return fail(res, 400, bad.code, bad.message, bad.field);
  if (active) return fail(res, 409, 'busy', 'Ya hay un video en proceso.');
  const over = overLimit(job, 'revisions', LIMITS.revisions, `Ya pediste ${LIMITS.revisions} cambios a este video. Crea uno nuevo para seguir.`);
  if (over) return fail(res, 429, 'limit_reached', over);
  if (!MOCK && !job.sessionId) return fail(res, 409, 'no_session', 'Este video no se puede continuar; crea uno nuevo.');
  job.usage.revisions++;
  launch(job, {kind: 'revise', message: msg});
  json(res, 202, {job_id: job.id, events_url: `/api/jobs/${job.id}/events`});
}

/** Cambios al guion antes de animar. */
async function rescript(job: Job, req: http.IncomingMessage, res: http.ServerResponse) {
  let body: any;
  try { body = await readBody(req); } catch { return fail(res, 400, 'bad_json', 'No pude leer tu pedido.'); }
  const msg = cleanText(body.message, 800);
  if (!msg) return fail(res, 400, 'empty', 'Escribe qué quieres cambiar de la historia.', 'message');
  const bad = checkUserText(msg, 'message');
  if (bad) return fail(res, 400, bad.code, bad.message, bad.field);
  if (active) return fail(res, 409, 'busy', 'Ya hay un video en proceso.');
  if (job.snapshot.status !== 'awaiting_approval') return fail(res, 409, 'not_waiting', 'Este guion ya no se puede cambiar.');
  const over = overLimit(job, 'rewrites', LIMITS.scriptRewrites, `Ya reescribimos la historia ${LIMITS.scriptRewrites} veces. Edita las escenas a mano o anímala así.`);
  if (over) return fail(res, 429, 'limit_reached', over);
  job.usage.rewrites++;
  launch(job, {kind: 'replan', feedback: msg});
  json(res, 202, {job_id: job.id, events_url: `/api/jobs/${job.id}/events`});
}

/** Cambia el idioma del video antes de animar: el guionista reescribe voz y textos. */
async function setLang(job: Job, req: http.IncomingMessage, res: http.ServerResponse) {
  let body: any;
  try { body = await readBody(req); } catch { return fail(res, 400, 'bad_json', 'No pude leer tu pedido.'); }
  const lang = body.lang === 'en' ? 'en' : 'es';
  if (active) return fail(res, 409, 'busy', 'Ya hay un video en proceso.');
  if (job.snapshot.status !== 'awaiting_approval') return fail(res, 409, 'not_waiting', 'Este guion ya no se puede cambiar.');
  if (lang === job.input.lang) return json(res, 200, {job_id: job.id, events_url: `/api/jobs/${job.id}/events`});
  const over = overLimit(job, 'langs', LIMITS.langChanges, 'Ya cambiaste el idioma de este video varias veces.');
  if (over) return fail(res, 429, 'limit_reached', over);
  job.usage.langs++;
  job.input.lang = lang; job.snapshot.artifacts.lang = lang;
  launch(job, {kind: 'replan', feedback: lang === 'en' ? 'Reescribe la voz (vo) y los textos en pantalla en inglés, con la misma historia.' : 'Reescribe la voz (vo) y los textos en pantalla en español, con la misma historia (traducción fiel).'});
  json(res, 202, {job_id: job.id, events_url: `/api/jobs/${job.id}/events`});
}

/** Aprueba el guion (con la voz y los textos que editó el usuario), graba la voz elegida y arranca la producción. */
async function approve(job: Job, req: http.IncomingMessage, res: http.ServerResponse) {
  let body: any;
  try { body = await readBody(req); } catch { return fail(res, 400, 'bad_json', 'No pude leer tu pedido.'); }
  if (active) return fail(res, 409, 'busy', 'Ya hay un video en proceso.');
  if (job.snapshot.status !== 'awaiting_approval') return fail(res, 409, 'not_waiting', 'Este guion ya se aprobó.');
  const scenes: any[] = Array.isArray(body.scenes) ? body.scenes : [];
  const edits = new Map<string, {headline?: string; vo?: string}>(scenes.map((x: any) => [String(x?.id), {
    headline: x?.headline == null ? undefined : cleanText(x.headline, 140),
    vo: x?.vo == null ? undefined : cleanText(x.vo, 300),
  }]));
  for (const e of edits.values()) {
    const bad = checkUserText(`${e.headline ?? ''}\n${e.vo ?? ''}`, 'scenes');
    if (bad) return fail(res, 400, bad.code, 'Las escenas solo pueden llevar lo que dice el narrador y lo que se lee en pantalla.', bad.field);
  }
  const storyPath = path.join(job.dir, 'video/src/story.json');
  if (edits.size && existsSync(storyPath)) {
    try {
      const story = JSON.parse(readFileSync(storyPath, 'utf8'));
      for (const shot of story.shots ?? []) {
        const e = edits.get(String(shot.id));
        if (!e) continue;
        const old = Array.isArray(shot.text) ? shot.text.join(' ') : String(shot.text ?? '');
        if (e.headline !== undefined && e.headline !== old) shot.text = e.headline ? [e.headline] : [];
        if (e.vo !== undefined) shot.vo = e.vo;
      }
      writeFileSync(storyPath, JSON.stringify(story, null, 2));
    } catch { /* si story.json no es válido, el director trabaja con el original */ }
  }
  for (const sc of job.snapshot.artifacts.scenes) {
    const e = edits.get(sc.id);
    if (e?.headline !== undefined) sc.headline = e.headline;
    if (e?.vo !== undefined) sc.vo = e.vo;
  }
  const voiceId = typeof body.voice_id === 'string' && body.voice_id ? body.voice_id.trim() : null;
  if (voiceId && !/^[A-Za-z0-9_-]{2,64}$/.test(voiceId)) return fail(res, 400, 'invalid_voice', 'La voz seleccionada no es válida.');
  if (voiceId && !MOCK && !voiceEnabled()) return fail(res, 400, 'no_voice', 'La voz en off no está configurada en este estudio.');
  json(res, 202, {job_id: job.id, events_url: `/api/jobs/${job.id}/events`});
  // Graba la voz antes de animar: el animador recibe los tiempos reales de cada frase.
  if (voiceId && existsSync(storyPath)) {
    active = job.id;
    const s = job.snapshot;
    s.status = 'running'; s.phase = 'produce';
    s.log.push({t: 0, stage: 'animate', msg: 'Grabando la voz en off…'});
    broadcast(job);
    try {
      const r = await narrate(path.join(job.dir, 'video'), voiceId, {fake: MOCK && !voiceEnabled(), lang: job.input.lang || 'es'});
      s.log.push({t: 0, stage: 'animate', msg: `Voz lista: ${r.lines} frases, ${r.duration} s.`});
      const story = JSON.parse(readFileSync(storyPath, 'utf8'));
      for (const sc of s.artifacts.scenes) { const x = story.shots.find((y: any) => y.id === sc.id); if (x) { sc.from = x.from; sc.dur = x.dur; } }
    } catch (e: any) {
      active = null;
      s.status = 'awaiting_approval';
      s.error = {code: 'voice_failed', message: e.message ?? 'No pude grabar la voz.'};
      return broadcast(job);
    }
    active = null;
  }
  launch(job, {kind: 'produce'});
}

function events(job: Job, req: http.IncomingMessage, res: http.ServerResponse) {
  res.writeHead(200, {'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no'});
  res.write(`retry: 3000\ndata: ${JSON.stringify(job.snapshot)}\n\n`);
  if (!listeners.has(job.id)) listeners.set(job.id, new Set());
  listeners.get(job.id)!.add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 15000);
  req.on('close', () => { clearInterval(ping); listeners.get(job.id)?.delete(res); });
}

function sendFile(req: http.IncomingMessage, res: http.ServerResponse, file: string, type: string, download?: string) {
  const {size} = statSync(file);
  const headers: Record<string, string> = {'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store'};
  if (download) headers['Content-Disposition'] = `attachment; filename="${download.replace(/[^A-Za-z0-9._-]/g, '')}"`;
  const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  if (range) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) { res.writeHead(416, {'Content-Range': `bytes */${size}`}); return res.end(); }
    res.writeHead(206, {...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1)});
    return createReadStream(file, {start, end}).pipe(res);
  }
  res.writeHead(200, {...headers, 'Content-Length': String(size)});
  createReadStream(file).pipe(res);
}

const TYPES: Record<string, string> = {'.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8'};

function serveStatic(req: http.IncomingMessage, res: http.ServerResponse, base: string, rel: string) {
  const file = path.resolve(base, '.' + path.posix.normalize('/' + rel));
  if (!file.startsWith(base + path.sep) && file !== base) return fail(res, 403, 'forbidden', 'No permitido.');
  const target = existsSync(file) && statSync(file).isDirectory() ? path.join(file, 'index.html') : file;
  if (!existsSync(target)) return fail(res, 404, 'not_found', 'No encontrado.');
  sendFile(req, res, target, TYPES[path.extname(target)] ?? 'application/octet-stream');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const p = url.pathname;
  const corsOk = applySecurityAndCors(req, res);
  if (req.method === 'OPTIONS' && p.startsWith('/api/')) {
    if (!corsOk) return fail(res, 403, 'cors_forbidden', 'Origen no permitido.');
    res.writeHead(204);
    return res.end();
  }
  if (!corsOk && req.method === 'POST' && p.startsWith('/api/')) {
    return fail(res, 403, 'cors_forbidden', 'Origen no permitido.');
  }
  try {
    if (p === '/api/health') return json(res, 200, {ok: true, mock: MOCK, busy: Boolean(active), invite_required: invitesEnabled()});
    if (p === '/api/preview' && req.method === 'GET') {
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      const repo = parseRepo(q.get('repo'));
      if (!repo) return fail(res, 400, 'invalid_repo', 'Pega el link de un repositorio público de GitHub.', 'repo_url');
      const landing = q.get('landing') ? parseUrl(q.get('landing')) : null;
      try { return json(res, 200, await preview(repo, landing)); }
      catch (e: any) { return fail(res, e.status ?? 502, 'preview_failed', e.message ?? 'No pude leer ese repo.', 'repo_url'); }
    }
    if (p === '/api/voices' && req.method === 'GET') {
      if (!voiceEnabled()) return json(res, 200, {enabled: MOCK, voices: MOCK ? [
        {voice_id: 'demo-ana', name: 'Ana', description: 'Mujer · cálida · narración', preview_url: null},
        {voice_id: 'demo-leo', name: 'Leo', description: 'Hombre · joven · enérgico', preview_url: null},
        {voice_id: 'demo-sol', name: 'Sol', description: 'Mujer · tranquila · producto', preview_url: null},
      ] : []});
      try { return json(res, 200, {enabled: true, voices: await listVoices()}); }
      catch (e: any) { return fail(res, 502, 'voices_failed', e.message ?? 'No pude leer las voces.'); }
    }
    if (p === '/api/jobs' && req.method === 'POST') return await createJob(req, res);
    const m = p.match(/^\/api\/jobs\/(j_[0-9a-f]+)(\/.*)?$/);
    if (m) {
      const job = jobs.get(m[1]);
      if (!job) return fail(res, 404, 'not_found', 'No encontré ese video.');
      const sub = m[2] ?? '';
      if (sub === '' && req.method === 'GET') return json(res, 200, job.snapshot);
      if (sub === '/events') return events(job, req, res);
      if (sub === '/revise' && req.method === 'POST') return await revise(job, req, res);
      if (sub === '/script' && req.method === 'POST') return await rescript(job, req, res);
      if (sub === '/approve' && req.method === 'POST') return await approve(job, req, res);
      if (sub === '/lang' && req.method === 'POST') return await setLang(job, req, res);
      if (sub === '/video') {
        if (!job.videoPath || !existsSync(job.videoPath)) return fail(res, 404, 'not_ready', 'El video todavía no está listo.');
        return sendFile(req, res, job.videoPath, 'video/mp4', url.searchParams.get('download') === '1' ? `${job.input.repo.split('/')[1]}-lanzamiento.mp4` : undefined);
      }
      if (sub === '/youtube') {
        if (!job.extras?.youtube || !existsSync(job.extras.youtube)) return fail(res, 404, 'not_ready', 'La versión para YouTube todavía no está lista.');
        return sendFile(req, res, job.extras.youtube, 'video/mp4', url.searchParams.get('download') === '1' ? `${job.input.repo.split('/')[1]}-youtube.mp4` : undefined);
      }
      if (sub === '/subtitulos.srt') {
        if (!job.extras?.srt || !existsSync(job.extras.srt)) return fail(res, 404, 'not_ready', 'Los subtítulos todavía no están listos.');
        return sendFile(req, res, job.extras.srt, 'application/x-subrip; charset=utf-8', `${job.input.repo.split('/')[1]}-subtitulos.srt`);
      }
      if (sub.startsWith('/files/')) {
        // Solo lo que la web muestra: capturas de la página y la hoja de cuadros. Nada de registros ni archivos de trabajo.
        const rel = path.posix.normalize('/' + sub.slice('/files/'.length)).slice(1);
        if (!/^video\/(public\/captures\/[\w.-]+\.(png|jpe?g|webp)|review\/sheet\.png)$/.test(rel)) return fail(res, 404, 'not_found', 'No encontrado.');
        return serveStatic(req, res, job.dir, rel);
      }
      return fail(res, 404, 'not_found', 'Ruta no encontrada.');
    }
    if (p.startsWith('/api/')) return fail(res, 404, 'not_found', 'Ruta no encontrada.');
    if (req.method === 'GET') return serveStatic(req, res, WEB_DIR, p);
    fail(res, 405, 'method', 'Método no permitido.');
  } catch (e: any) {
    console.error(e);
    if (!res.headersSent) fail(res, 500, 'server', 'Algo falló de nuestro lado. Intenta de nuevo.');
  }
});

const shutdown = () => { for (const r of runners.values()) r.stop(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); };
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

server.listen(PORT, () => console.log(`Deskathon Studio en http://localhost:${PORT} ${MOCK ? '(simulación)' : `(director ${cfg.orchestratorModel}, especialistas ${cfg.workModel}/${cfg.lightModel})`}`));
