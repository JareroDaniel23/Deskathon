// Voz en off con ElevenLabs: lista de voces y narración por toma.
// Cada toma de story.json puede traer `vo` (lo que dice el narrador). Se genera un clip por toma
// (con previous_text/next_text para que la entonación siga), se acomodan los tiempos de las tomas
// para que quepa cada frase y se mezcla todo en public/vo.mp3 + src/vo.json.
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CURATED_VOICES} from './voices-catalog.ts';

const WEB_VOICES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web/voices');

const API = 'https://api.elevenlabs.io';
const KEY = () => process.env.ELEVENLABS_API_KEY ?? '';
export const voiceEnabled = () => Boolean(KEY());
export const VOICE_MODEL = process.env.ELEVENLABS_MODEL ?? 'eleven_multilingual_v2';
const VOICE_SPEED = Math.min(1.2, Math.max(0.7, Number(process.env.VOICE_SPEED) || 1.2)); // ritmo de anuncio (~16 caracteres por segundo)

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

export async function speak(text: string, voiceId: string, prev: string, next: string): Promise<Buffer> {
  const r = await fetch(`${API}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {'xi-api-key': KEY(), 'Content-Type': 'application/json', Accept: 'audio/mpeg'},
    body: JSON.stringify({text, model_id: VOICE_MODEL, previous_text: prev || undefined, next_text: next || undefined,
      voice_settings: {stability: 0.35, similarity_boost: 0.8, style: 0.4, use_speaker_boost: true, speed: VOICE_SPEED}}),
  });
  if (!r.ok) throw Object.assign(new Error(`ElevenLabs no generó la voz (${r.status}): ${(await r.text()).slice(0, 200)}`), {status: 502});
  return Buffer.from(await r.arrayBuffer());
}

const probe = (f: string) => Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], {encoding: 'utf8'}).stdout.trim()) || 0;

/** Genera la narración del proyecto <p> y reajusta los tiempos de story.json. Devuelve la duración final. */
export async function narrate(p: string, voiceId: string, opts: {fake?: boolean} = {}): Promise<{duration: number; lines: number; chars: number}> {
  const storyPath = path.join(p, 'src/story.json');
  const story = JSON.parse(readFileSync(storyPath, 'utf8'));
  const shots: any[] = story.shots ?? [];
  const dir = path.join(p, '.work/vo');
  mkdirSync(dir, {recursive: true});
  mkdirSync(path.join(p, 'public'), {recursive: true});
  const LEAD = 0.1, GAP = 0.12, TAIL = 1.2; // entra la voz un poco después del corte; aire al final de cada frase
  let t = 0, chars = 0;
  const lines: {id: string; text: string; start: number; end: number; file: string}[] = [];
  for (const [i, s] of shots.entries()) {
    const text = String(s.vo ?? '').trim();
    s.from = Math.round(t * 100) / 100;
    if (text) {
      const file = path.join(dir, `${s.id}.mp3`);
      if (opts.fake) {
        // Simulación: un tono suave del largo aproximado de la frase (≈ 15 caracteres por segundo).
        spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=220:duration=${Math.max(0.8, text.length / 15).toFixed(2)}`, '-af', 'volume=0.08', file]);
      } else {
        const prev = shots.slice(0, i).map((x) => x.vo).filter(Boolean).slice(-2).join(' ');
        const next = shots.slice(i + 1).map((x) => x.vo).filter(Boolean)[0] ?? '';
        writeFileSync(file, await speak(text, voiceId, prev, next));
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
