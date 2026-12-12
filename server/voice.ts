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
  const LEAD = 0.08, GAP = 0.18, TAIL = 1.4; // cada pedazo ya trae su pausa natural; el último plano respira al final
  const lang = opts.lang || 'es';
  // 1. Una sola toma con toda la narración; se corta en las pausas entre tomas.
  const clips = new Map<string, string>();
  const withVo = shots.filter((s) => String(s.vo ?? '').trim());
  if (withVo.length && !opts.fake) {
    const pieces = withVo.map((s) => (lang === 'es' ? hablar(String(s.vo).trim()) : String(s.vo).trim()));
    const offs: [number, number][] = []; let text = '';
    for (const pc of pieces) { if (text) text += ' '; offs.push([text.length, text.length + pc.length - 1]); text += pc; }
    const take = await speakTake(text, voiceId, lang);
    const full = path.join(dir, 'toma.mp3'); writeFileSync(full, take.audio);
    const total = probe(full);
    const at = (arr: number[], k: number, dflt: number) => (Number.isFinite(arr[k]) ? arr[k] : dflt);
    const cuts = [0];
    for (let k = 0; k < offs.length - 1; k++) cuts.push((at(take.end, offs[k][1], total) + at(take.start, offs[k + 1][0], total)) / 2);
    cuts.push(total);
    withVo.forEach((s, k) => {
      const file = path.join(dir, `${s.id}.wav`);
      const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', full, '-ss', cuts[k].toFixed(3), '-to', cuts[k + 1].toFixed(3), '-ar', '44100', '-ac', '1', file], {encoding: 'utf8'});
      if (r.status !== 0) throw new Error('No pude cortar la voz: ' + r.stderr.slice(0, 200));
      clips.set(s.id, file);
    });
  }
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
