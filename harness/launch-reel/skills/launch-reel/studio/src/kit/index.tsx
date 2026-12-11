// Kit de launch-reel. Todo es función pura del frame: sin CSS animation, transition, setTimeout ni Math.random.
// Curvas tomadas de las referencias de launch-video-skills (agent team film): llegar, pop con poco rebote, salir, cámara.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export const EASE = {
  arrive: Easing.bezier(0.16, 1, 0.3, 1),
  pop: Easing.out(Easing.back(1.5)),
  exit: Easing.bezier(0.5, 0, 0.75, 0),
  camera: Easing.bezier(0.65, 0, 0.25, 1),
};

/** Progreso 0→1 entre `from` y `from+dur` (segundos), con curva. */
export const useP = (from: number, dur: number, easing = EASE.arrive) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return interpolate(f / fps, [from, from + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Una línea completa que entra desenfocada y sube unos px. Todas las letras visibles a la vez. */
export const Line: React.FC<{at: number; out?: number; size?: number; weight?: number; color?: string; children: React.ReactNode; style?: React.CSSProperties; mono?: boolean}> = ({at, out, size = 96, weight = 600, color, children, style, mono}) => {
  const p = useP(at, 0.45);
  const o = useP(out ?? 1e9, 0.25, EASE.exit);
  return (
    <div style={{fontSize: size, fontWeight: weight, lineHeight: 1.04, letterSpacing: '-0.035em', color, opacity: p * (1 - o), filter: `blur(${(1 - p) * 14}px)`, transform: `translateY(${(1 - p) * 26 - o * 16}px)`, textWrap: 'balance', fontFamily: mono ? 'var(--mono)' : undefined, ...style}}>
      {children}
    </div>
  );
};

/** Pop de objeto (tarjeta, chip, logo): escala 0.86→1 con rebote corto. Nunca para texto ni cámara. */
export const Pop: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, children, style}) => {
  const p = useP(at, 0.5, EASE.pop);
  const a = useP(at, 0.2);
  return <div style={{opacity: a, transform: `scale(${mix(0.86, 1, p)})`, ...style}}>{children}</div>;
};

/** Contador sobre plato fijo: el padre NO debe moverse 0.3 s antes y 1 s después. */
export const Counter: React.FC<{at: number; to: number; dur?: number; decimals?: number; prefix?: string; suffix?: string; style?: React.CSSProperties}> = ({at, to, dur = 0.9, decimals = 0, prefix = '', suffix = '', style}) => {
  const p = useP(at, dur, Easing.out(Easing.cubic));
  const v = (to * p).toLocaleString('es-MX', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});
  return <span style={{fontVariantNumeric: 'tabular-nums', ...style}}>{prefix}{v}{suffix}</span>;
};

type Key = {at: number; x: number; y: number; zoom: number};
/** Cámara sobre una captura (bitmap 2x): keyframes en coordenadas de la imagen (0–1). Movimientos cortos y con causa. */
export const ScreenCamera: React.FC<{src: string; w: number; h: number; keys: Key[]; width?: number; height?: number; radius?: number; highlight?: {box: [number, number, number, number]; at: number; color: string}; children?: React.ReactNode}> = ({src, w, h, keys, width = 1000, height = 1250, radius = 18, highlight, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  let k = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t >= b.at) k = b;
    else if (t > a.at) {
      const p = EASE.camera((t - a.at) / (b.at - a.at));
      k = {at: t, x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), zoom: mix(a.zoom, b.zoom, p)};
      break;
    }
  }
  const base = width / w; // ajusta el ancho de la captura al marco
  const s = base * k.zoom;
  const tx = width / 2 - k.x * w * s, ty = height / 2 - k.y * h * s;
  const hp = highlight ? interpolate(t, [highlight.at, highlight.at + 0.35], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.arrive}) : 0;
  return (
    <div style={{width, height, overflow: 'hidden', borderRadius: radius, position: 'relative', border: '1px solid rgba(255,255,255,.08)'}}>
      <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${s})`}}>
        <Img src={staticFile(src)} style={{width: w, height: h, display: 'block'}} />
        {highlight ? (
          <div style={{position: 'absolute', left: highlight.box[0] - 6, top: highlight.box[1] - 6, width: highlight.box[2] + 12, height: highlight.box[3] + 12, borderRadius: 8, border: `${3 / k.zoom}px solid ${highlight.color}`, opacity: hp, transform: `scale(${mix(1.08, 1, hp)})`}} />
        ) : null}
        {children}
      </div>
    </div>
  );
};

/** Cursor suave: ruta por keyframes [{at,x,y,click?}] en px del contenedor. */
export const Cursor: React.FC<{path: {at: number; x: number; y: number; click?: boolean}[]; color?: string; size?: number}> = ({path, color = '#fff', size = 64}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  let x = path[0].x, y = path[0].y, press = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    if (t >= b.at) { x = b.x; y = b.y; } else if (t > a.at) { const p = EASE.camera((t - a.at) / (b.at - a.at)); x = mix(a.x, b.x, p); y = mix(a.y, b.y, p); break; }
  }
  for (const p of path) if (p.click && t >= p.at && t < p.at + 0.18) press = 1;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{position: 'absolute', left: x, top: y, transform: `scale(${press ? 0.86 : 1})`, transformOrigin: '4px 3px'}}>
      <path d="M4 3l14 7-6.2 1.6L9 18z" fill={color} stroke="#000" strokeWidth={1.2} strokeLinejoin="round" />
    </svg>
  );
};

/** Escenario plano (sin halos ni glows). */
export const Stage: React.FC<{bg: string; children: React.ReactNode; style?: React.CSSProperties}> = ({bg, children, style}) => (
  <AbsoluteFill style={{background: bg, ...style}}>{children}</AbsoluteFill>
);

/** Retícula de puntos (patrón del canvas). Puntos de 1.6 px, no un brillo. */
export const DotGrid: React.FC<{color?: string; gap?: number; opacity?: number}> = ({color = 'rgba(255,255,255,.09)', gap = 40, opacity = 1}) => (
  <AbsoluteFill style={{backgroundImage: `radial-gradient(${color} 1.6px, transparent 1.7px)`, backgroundSize: `${gap}px ${gap}px`, opacity}} />
);
