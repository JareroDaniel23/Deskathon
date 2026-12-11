// La única fuente del texto en pantalla y de los tiempos. check.mjs lo lee desde story.json.
import story from './story.json';
export type Shot = {id: string; beat: string; from: number; dur: number; text: string[]};
export const FPS: number = story.fps;
export const SHOTS: Shot[] = story.shots;
export const TOTAL_S: number = Math.max(...SHOTS.map((s) => s.from + s.dur));
export const shot = (id: string) => {
  const s = SHOTS.find((x) => x.id === id);
  if (!s) throw new Error(`Falta la toma ${id} en story.json`);
  return s;
};
