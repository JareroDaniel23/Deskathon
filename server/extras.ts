// Descargas extra cuando el video vertical ya está listo: versión para YouTube (16:9 con subtítulos) y el .srt.
// Corre en segundo plano: el video vertical se entrega de inmediato y estas aparecen al terminar (~20 s).
import {copyFileSync, mkdirSync} from 'node:fs';
import path from 'node:path';
import type {Job} from './types.ts';
import {makeYoutube} from './youtube.ts';

export async function addYoutube(job: Job, notify: () => void): Promise<void> {
  if (!job.videoPath) return;
  try {
    const dir = path.join(job.dir, 'export');
    mkdirSync(dir, {recursive: true});
    const vertical = path.join(dir, 'vertical.mp4');
    copyFileSync(job.videoPath, vertical);
    const r = await makeYoutube(path.join(job.dir, 'video'), vertical);
    if (!r || !job.snapshot.result) return;
    job.extras = {youtube: r.mp4, srt: r.srt};
    job.snapshot.result.youtube_url = `/api/jobs/${job.id}/youtube`;
    job.snapshot.result.srt_url = `/api/jobs/${job.id}/subtitulos.srt`;
    notify();
  } catch (e) {
    console.error('extras:', e);
  }
}
