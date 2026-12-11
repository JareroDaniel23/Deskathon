// Genera una muestra corta en español de cada voz del catálogo (web/voices/<id>.mp3). Gasta ~45 créditos por voz.
// node server/tools/voice-samples.ts
import {writeFileSync, existsSync, mkdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {speak} from '../voice.ts';
import {CURATED_VOICES} from '../voices-catalog.ts';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/voices');
mkdirSync(out, {recursive: true});
const TEXT = 'Hola. Así sonaría la voz de tu video de lanzamiento.';
for (const v of CURATED_VOICES) {
  const f = path.join(out, `${v.voice_id}.mp3`);
  if (existsSync(f)) { console.log('ya está', v.name); continue; }
  try { writeFileSync(f, await speak(TEXT, v.voice_id, '', '')); console.log('ok', v.name); }
  catch (e: any) { console.log('falló', v.name, e.message.slice(0, 120)); }
}
