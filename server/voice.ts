// Voz en off con ElevenLabs: lista de voces y narración.
// Cada toma de story.json puede traer `vo` (lo que dice el narrador). Toda la narración se graba en UNA sola toma
// (/with-timestamps): así la entonación fluye y no suena cortada. Con los tiempos de cada carácter se corta en las
// pausas naturales entre tomas, se acomodan los tiempos de story.json para que quepa cada frase y se mezcla en
// public/vo.mp3 + src/vo.json. Los números se mandan en palabras (si no, a veces los lee en inglés).
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CURATED_VOICES} from './voices-catalog.ts';
import {hablar} from './numeros.ts';

const WEB_VOICES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web/voices');

const API = 'https://api.elevenlabs.io';
const KEY = () => process.env.ELEVENLABS_API_KEY ?? '';
export const voiceEnabled = () => Boolean(KEY());
export const VOICE_MODEL = process.env.ELEVENLABS_MODEL ?? 'eleven_v4'; // el más expresivo; acepta etiquetas como [frustrated]
const VOICE_SPEED = Math.min(1.2, Math.max(0.7, Number(process.env.VOICE_SPEED) || 1.0)); // ritmo natural: más rápido se siente cortado

export type Voice = {voice_id: string; name: string; description: string; preview_url: string | null};

let cache: {at: number; voices: Voice[]} | null = null;

/** Voces disponibles en la cuenta (premade + las propias), con su muestra para escuchar. */
export async function listVoices(): Promise<Voice[]> {
  if (!voiceEnabled()) return [];
  if (cache && Date.now() - cache.at < 3600_000) return cache.voices;
  const r = await fetch(`${API}/v2/voices?page_size=100&sort=name&sort_direction=asc`, {headers: {'xi-api-key': KEY()}});
  if (r.status === 401 || r.status === 403) {
    // Llave solo con Text to Speech: catálogo propio con muestras en español generadas por el estudio.
    const voices = CURATED_VOICES.filter((v) => existsSync(path.join(WEB_VOICES, `${v.voice_id}.mp3`)))
      .map((v) => ({...v, preview_url: `/voices/${v.voice_id}.mp3`}));
    cache = {at: Date.now(), voices: voices.length ? voices : CURATED_VOICES.map((v) => ({...v, preview_url: null}))};
    return cache.voices;
  }
  if (!r.ok) throw Object.assign(new Error(`ElevenLabs respondió ${r.status}`), {status: 502});
  const d: any = await r.json();
  const voices: Voice[] = (d.voices ?? []).map((v: any) => {
    const l = v.labels ?? {};
    const bits = [l.gender === 'female' ? 'Mujer' : l.gender === 'male' ? 'Hombre' : null, l.age, l.accent, l.description ?? l.descriptive, l.use_case ?? l.use_cases]
      .filter(Boolean).map(String);
    return {voice_id: v.voice_id, name: v.name, description: bits.join(' · '), preview_url: v.preview_url ?? null};
  });
  cache = {at: Date.now(), voices};
  return voices;
}

const settings = () => ({stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true, speed: VOICE_SPEED});

/** Una frase suelta (muestras del selector de voces). */
export async function speak(text: string, voiceId: string, lang = 'es'): Promise<Buffer> {
  const r = await fetch(`${API}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {'xi-api-key': KEY(), 'Content-Type': 'application/json', Accept: 'audio/mpeg'},
    body: JSON.stringify({text: lang === 'es' ? hablar(text) : text, model_id: VOICE_MODEL, language_code: lang, voice_settings: settings()}),
  });
  if (!r.ok) throw Object.assign(new Error(`ElevenLabs no generó la voz (${r.status}): ${(await r.text()).slice(0, 200)}`), {status: 502});
  return Buffer.from(await r.arrayBuffer());
}

/** Toda la narración en una toma, con el tiempo de cada carácter. */
async function speakTake(text: string, voiceId: string, lang: string): Promise<{audio: Buffer; start: number[]; end: number[]}> {
  const call = (withLang: boolean) => fetch(`${API}/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {'xi-api-key': KEY(), 'Content-Type': 'application/json'},
    body: JSON.stringify({text, model_id: VOICE_MODEL, ...(withLang ? {language_code: lang} : {}), voice_settings: settings()}),
  });
  let r = await call(true);
  if (r.status === 400 || r.status === 422) r = await call(false); // modelo sin language_code
  if (!r.ok) throw Object.assign(new Error(`ElevenLabs no generó la voz (${r.status}): ${(await r.text()).slice(0, 200)}`), {status: 502});
  const d: any = await r.json();
  const al = d.alignment ?? {};
  return {audio: Buffer.from(d.audio_base64, 'base64'), start: al.character_start_times_seconds ?? [], end: al.character_end_times_seconds ?? []};
}

const probe = (f: string) => Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], {encoding: 'utf8'}).stdout.trim()) || 0;

/** Genera la narración del proyecto <p> y reajusta los tiempos de story.json. Devuelve la duración final. */
export async function narrate(p: string, voiceId: string, opts: {fake?: boolean; lang?: string} = {}): Promise<{duration: number; lines: number; chars: number}> {
  const storyPath = path.join(p, 'src/story.json');
  const story = JSON.parse(readFileSync(storyPath, 'utf8'));
  const shots: any[] = story.shots ?? [];
  const dir = path.join(p, '.work/vo');
  mkdirSync(dir, {recursive: true});
  mkdirSync(path.join(p, 'public'), {recursive: true});
  const LEAD = 0.08, GAP = 0.18, TAIL = 1.4; // (solo simulación) aire al final de cada frase
  const lang = opts.lang || 'es';
  const withVo = shots.filter((s) => String(s.vo ?? '').trim());
  if (withVo.length && !opts.fake) {
    // Una sola toma con toda la narración. La toma NO se corta ni se separa: las tomas del video se acomodan a ella.
    // Cada toma dura exactamente lo que tarda su frase en la grabación (de pausa a pausa), así la voz suena
    // continua, sin silencios metidos ni palabras mordidas, y el corte de imagen cae en la respiración natural.
    const pieces = withVo.map((s) => (lang === 'es' ? hablar(String(s.vo).trim()) : String(s.vo).trim()));
    const offs: [number, number][] = []; let text = '';
    for (const pc of pieces) { if (text) text += ' '; offs.push([text.length, text.length + pc.length - 1]); text += pc; }
    const take = await speakTake(text, voiceId, lang);
    const raw = path.join(dir, 'toma.mp3'); writeFileSync(raw, take.audio);
    const total = probe(raw);
    const at = (arr: number[], k: number, dflt: number) => (Number.isFinite(arr[k]) ? arr[k] : dflt);
    const cuts = [0];
    for (let k = 0; k < offs.length - 1; k++) cuts.push((at(take.end, offs[k][1], total) + at(take.start, offs[k + 1][0], total)) / 2);
    cuts.push(total);
    // Línea de tiempo: tomas con voz = su tramo de la grabación; tomas sin voz = silencio de su duración.
    const r2 = (x: number) => Math.round(x * 100) / 100;
    const segs: string[] = []; const lines: {id: string; text: string; start: number; end: number}[] = [];
    let t = 0, k = 0, chars = 0;
    for (const s of shots) {
      s.from = r2(t);
      const textVo = String(s.vo ?? '').trim();
      if (textVo) {
        const a = cuts[k], b = cuts[k + 1];
        segs.push(`[0:a]atrim=start=${a.toFixed(3)}:end=${b.toFixed(3)},asetpts=PTS-STARTPTS[s${segs.length}]`);
        const startWord = at(take.start, offs[k][0], a), endWord = at(take.end, offs[k][1], b);
        lines.push({id: s.id, text: textVo, start: r2(t + startWord - a), end: r2(t + endWord - a)});
        s.dur = r2(b - a); chars += textVo.length; k++;
      } else {
        const d = Number(s.dur) || 1.5;
        segs.push(`anullsrc=r=44100:cl=mono,atrim=duration=${d.toFixed(3)}[s${segs.length}]`);
        s.dur = r2(d);
      }
      t += s.dur;
    }
    // La última toma respira después de la última palabra (logo, cierre).
    const last = shots[shots.length - 1];
    segs.push(`anullsrc=r=44100:cl=mono,atrim=duration=${TAIL}[s${segs.length}]`);
    last.dur = r2(last.dur + TAIL); t += TAIL;
    const duration = r2(t);
    const out = path.join(p, 'public/vo.mp3');
    const graph = `[0:a]aformat=sample_rates=44100:channel_layouts=mono,asplit=${withVo.length}${withVo.map((_, i) => `[t${i}]`).join('')};` +
      segs.map((sg) => sg).join(';').replace(/\[0:a\]atrim/g, () => '[T]atrim') + ';' +
      segs.map((_, i) => `[s${i}]`).join('') + `concat=n=${segs.length}:v=0:a=1,loudnorm=I=-16:TP=-1.5[v]`;
    // Cada tramo necesita su propia copia de la grabación (asplit): se numeran en orden.
    let n = 0; const fixed = graph.replace(/\[T\]atrim/g, () => `[t${n++}]atrim`);
    const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-filter_complex', fixed, '-map', '[v]', '-ar', '44100', '-ac', '2', '-b:a', '160k', out], {encoding: 'utf8'});
    if (r.status !== 0) throw new Error('No pude armar la voz: ' + r.stderr.slice(0, 300));
    story.duration = duration;
    story.voice = {voice_id: voiceId, model: VOICE_MODEL, file: 'vo.mp3'};
    writeFileSync(storyPath, JSON.stringify(story, null, 2));
    writeFileSync(path.join(p, 'src/vo.json'), JSON.stringify({voice_id: voiceId, duration, file: 'vo.mp3', lines}, null, 2));
    return {duration, lines: lines.length, chars};
  }
  // Simulación (sin ElevenLabs): un tono por frase y se estiran las tomas.
  const clips = new Map<string, string>();
  let t = 0, chars = 0;
  const lines: {id: string; text: string; start: number; end: number; file: string}[] = [];
  for (const [i, s] of shots.entries()) {
    const text = String(s.vo ?? '').trim();
    s.from = Math.round(t * 100) / 100;
    if (text) {
      let file = clips.get(s.id) ?? path.join(dir, `${s.id}.mp3`);
      if (opts.fake) {
        // Simulación: un tono suave del largo aproximado de la frase (≈ 15 caracteres por segundo).
        spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=220:duration=${Math.max(0.8, text.length / 15).toFixed(2)}`, '-af', 'volume=0.08', file]);
      }
      chars += text.length;
      const d = probe(file);
      lines.push({id: s.id, text, start: Math.round((t + LEAD) * 100) / 100, end: Math.round((t + LEAD + d) * 100) / 100, file});
      s.dur = Math.round(Math.max(Number(s.dur) || 0, LEAD + d + GAP) * 100) / 100;
    }
    t += Number(s.dur) || 1.5;
  }
  // La última toma se queda en pantalla después de la última frase (logo, cierre).
  const last = shots[shots.length - 1];
  if (last && lines.length) {
    const need = lines[lines.length - 1].end + TAIL - last.from;
    if (need > last.dur) { t += need - last.dur; last.dur = Math.round(need * 100) / 100; }
  }
  const duration = Math.round(t * 100) / 100;
  // Mezcla: cada clip en su segundo, normalizado para voz (-16 LUFS).
  const out = path.join(p, 'public/vo.mp3');
  if (lines.length) {
    const inputs = lines.flatMap((l) => ['-i', l.file]);
    const delays = lines.map((l, i) => `[${i}:a]adelay=${Math.round(l.start * 1000)}|${Math.round(l.start * 1000)}[a${i}]`).join(';');
    const mix = `${delays};${lines.map((_, i) => `[a${i}]`).join('')}amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${duration},loudnorm=I=-16:TP=-1.5[v]`;
    const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', mix, '-map', '[v]', '-ar', '44100', '-ac', '2', '-b:a', '160k', '-t', String(duration), out], {encoding: 'utf8'});
    if (r.status !== 0) throw new Error('No pude mezclar la voz: ' + r.stderr.slice(0, 200));
  }
  story.duration = duration;
  story.voice = {voice_id: voiceId, model: VOICE_MODEL, file: lines.length ? 'vo.mp3' : null};
  writeFileSync(storyPath, JSON.stringify(story, null, 2));
  writeFileSync(path.join(p, 'src/vo.json'), JSON.stringify({voice_id: voiceId, duration, file: lines.length ? 'vo.mp3' : null, lines: lines.map(({file, ...l}) => l)}, null, 2));
  return {duration, lines: lines.length, chars};
}

export const hasVoFile = (p: string) => existsSync(path.join(p, 'public/vo.mp3'));
