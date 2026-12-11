// Cámara virtual sobre un mundo 2.5D (canvas infinito) + tipografía cinética.
// Todo depende solo del tiempo t → determinista y sin CSS animations.
import React from 'react';
import {AbsoluteFill, Easing, useCurrentFrame, useVideoConfig} from 'remotion';

export type CamEase = 'cam' | 'whip' | 'drift' | 'cut' | 'settle' | 'snap';
export type CamKey = {t: number; x: number; y: number; z: number; r?: number; tilt?: number; ease?: CamEase};
const CURVE: Record<Exclude<CamEase, 'cut'>, (n: number) => number> = {
  cam: Easing.bezier(0.65, 0, 0.25, 1),
  whip: Easing.bezier(0.75, 0, 0.15, 1),
  drift: Easing.bezier(0.45, 0, 0.55, 1),
  settle: Easing.bezier(0.16, 1, 0.3, 1),
  snap: Easing.bezier(0.9, 0, 0.1, 1),
};
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Estado de cámara en t. El zoom se interpola en escala log (viajes de 0.2× a 4× se sienten parejos). `ease` del keyframe destino. */
export const camAt = (keys: CamKey[], t: number) => {
  if (t <= keys[0].t) return {...keys[0], r: keys[0].r ?? 0, tilt: keys[0].tilt ?? 0};
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t < b.t) {
      if (b.ease === 'cut') return {...a, r: a.r ?? 0, tilt: a.tilt ?? 0};
      const p = CURVE[b.ease ?? 'cam']((t - a.t) / (b.t - a.t));
      return {t, x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), p)), r: lerp(a.r ?? 0, b.r ?? 0, p), tilt: lerp(a.tilt ?? 0, b.tilt ?? 0, p)};
    }
  }
  const l = keys[keys.length - 1];
  return {...l, r: l.r ?? 0, tilt: l.tilt ?? 0};
};

/** El mundo visto por la cámara. El blur sale de la velocidad en pantalla (latigazos), no se anima a mano. */
export const World: React.FC<{keys: CamKey[]; children: React.ReactNode; grid?: {color: string; gap: number}; maxBlur?: number}> = ({keys, children, grid, maxBlur = 22}) => {
  const f = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = f / fps;
  const c = camAt(keys, t);
  const p = camAt(keys, t - 1 / fps);
  const disp = Math.hypot(c.x - p.x, c.y - p.y) * c.z + Math.abs(Math.log(c.z / p.z)) * 900;
  const blur = Math.min(maxBlur, Math.max(0, (disp - 10) * 0.11));
  const tf = `translate(${width / 2}px, ${height / 2}px) rotate(${c.r}deg) scale(${c.z}) translate(${-c.x}px, ${-c.y}px)`;
  return (
    <AbsoluteFill style={{perspective: 2200, overflow: 'hidden'}}>
      {grid ? (
        // Retícula de puntos del canvas con parallax 0.7×
        <AbsoluteFill style={{backgroundImage: `radial-gradient(${grid.color} 1.6px, transparent 1.7px)`, backgroundSize: `${grid.gap * c.z * 0.85}px ${grid.gap * c.z * 0.85}px`, backgroundPosition: `${-c.x * c.z * 0.7}px ${-c.y * c.z * 0.7}px`, filter: blur ? `blur(${blur * 0.6}px)` : undefined}} />
      ) : null}
      <AbsoluteFill style={{transform: `rotateX(${c.tilt}deg)`, transformOrigin: '50% 50%'}}>
        <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: tf, filter: blur ? `blur(${blur}px)` : undefined}}>{children}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Texto cinético: cada palabra sube desde una máscara, con escalonado; sale hacia arriba. */
export const Kinetic: React.FC<{text: string; at: number; out?: number; size?: number; weight?: number; color?: string; align?: 'left' | 'center'; stagger?: number; style?: React.CSSProperties; dim?: string[]}> = ({text, at, out = 1e9, size = 112, weight = 650, color = '#ededed', align = 'left', stagger = 0.055, style, dim = []}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const words = text.split(' ');
  const inE = Easing.bezier(0.16, 1, 0.3, 1), outE = Easing.bezier(0.5, 0, 0.75, 0);
  return (
    <div style={{fontSize: size, fontWeight: weight, lineHeight: 1.02, letterSpacing: '-0.04em', color, textAlign: align, ...style}}>
      {words.map((w, i) => {
        const p = inE(Math.min(1, Math.max(0, (t - at - i * stagger) / 0.6)));
        const q = outE(Math.min(1, Math.max(0, (t - out - i * stagger * 0.5) / 0.35)));
        return (
          <span key={i} style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', padding: '0.06em 0 0.14em', marginRight: '0.24em'}}>
            <span style={{display: 'inline-block', transform: `translateY(${(1 - p) * 105 - q * 105}%) rotate(${(1 - p) * 7}deg)`, transformOrigin: '0 100%', color: dim.includes(w) ? '#a1a1a1' : undefined}}>{w}</span>
          </span>
        );
      })}
    </div>
  );
};

/** Tracking cinético: las letras llegan separadas y se cierran (para nombres/logos). */
export const Track: React.FC<{text: string; at: number; size?: number; color?: string; weight?: number}> = ({text, at, size = 120, color = '#ededed', weight = 650}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = Easing.bezier(0.16, 1, 0.3, 1)(Math.min(1, Math.max(0, (f / fps - at) / 1.1)));
  return <div style={{fontSize: size, fontWeight: weight, color, letterSpacing: `${lerp(0.5, -0.04, p)}em`, opacity: Math.min(1, p * 2.5), filter: `blur(${(1 - p) * 10}px)`, whiteSpace: 'nowrap', textAlign: 'center'}}>{text}</div>;
};

/** PRNG con semilla (mulberry32) para layouts "aleatorios" deterministas. */
export const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
