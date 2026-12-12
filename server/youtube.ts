// Versión para YouTube: 16:9 (1920×1080) con el video vertical al centro sobre su propio fondo desenfocado,
// subtítulos quemados abajo y además un .srt aparte (YouTube los acepta como pista de subtítulos).
// Los subtítulos salen de la voz (src/vo.json); si no hay voz, del texto en pantalla de cada toma (src/story.json).
import {spawn} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';

type Cue = {start: number; end: number; text: string};

const clean = (t: string) => t.replace(/\[[^\]]+\]/g, '').replace(/\s+/g, ' ').trim();
const ts = (s: number) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(r).padStart(3, '0')}`;
};

/** Frases con su tiempo, partidas en renglones cortos (máx. ~42 caracteres) para que se lean. */
export function cues(videoDir: string): Cue[] {
  const vo = path.join(videoDir, 'src/vo.json');
  let raw: Cue[] = [];
  if (existsSync(vo)) {
    const v = JSON.parse(readFileSync(vo, 'utf8'));
    raw = (v.lines ?? []).map((l: any) => ({start: l.start, end: l.end, text: clean(String(l.text ?? ''))}));
  }
  if (!raw.length) {
    const st = path.join(videoDir, 'src/story.json');
    if (existsSync(st)) raw = (JSON.parse(readFileSync(st, 'utf8')).shots ?? []).map((s: any) => ({start: Number(s.from) || 0, end: (Number(s.from) || 0) + (Number(s.dur) || 1.5), text: clean(String(s.text ?? ''))}));
  }
  const out: Cue[] = [];
  for (const c of raw.filter((c) => c.text)) {
    const words = c.text.split(' '); const lines: string[] = []; let cur = '';
    for (const w of words) { if ((cur + ' ' + w).trim().length > 42 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) lines.push(cur);
    // De a dos renglones por subtítulo, repartiendo el tiempo según el largo.
    const chunks: string[] = []; for (let i = 0; i < lines.length; i += 2) chunks.push(lines.slice(i, i + 2).join('\n'));
    const total = chunks.reduce((a, b) => a + b.length, 0) || 1; let t = c.start;
    for (const ch of chunks) { const d = (c.end - c.start) * (ch.length / total); out.push({start: t, end: t + d, text: ch}); t += d; }
  }
  return out;
}

export const toSrt = (list: Cue[]) => list.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join('\n');

/** Escribe out/subtitulos.srt y out/youtube.mp4. Devuelve sus rutas (o null si no se pudo). */
export function makeYoutube(videoDir: string, verticalMp4: string): Promise<{mp4: string; srt: string} | null> {
  const outDir = path.dirname(verticalMp4);
  const srt = path.join(outDir, 'subtitulos.srt');
  const mp4 = path.join(outDir, 'youtube.mp4');
  writeFileSync(srt, toSrt(cues(videoDir)));
  const style = "FontName=Noto Sans,Bold=1,FontSize=15,PrimaryColour=&H00FFFFFF,BorderStyle=3,OutlineColour=&H70000000,Outline=12,Shadow=0,MarginV=28,Alignment=2";
  const graph = `[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=40:2,eq=brightness=-0.18:saturation=1.1[bg];` +
    `[0:v]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0,subtitles=subtitulos.srt:force_style='${style}'[v]`;
  return new Promise((resolve) => {
    const p = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.basename(verticalMp4), '-filter_complex', graph, '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.basename(mp4)], {cwd: outDir, stdio: ['ignore', 'ignore', 'pipe']});
    let err = ''; p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => { if (code === 0 && existsSync(mp4)) resolve({mp4, srt}); else { console.error('youtube:', err.slice(0, 300)); resolve(null); } });
  });
}
