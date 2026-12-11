// Energía: cámara por toma, transiciones, deformaciones (squash & stretch, jelly, morph) y gráficos de impacto
// (ráfagas, anillos, confeti, marcador, cinta, sello, odómetro). Es lo que separa un reel "correcto" de uno que se ve
// como los lanzamientos SaaS. Todo es función pura del tiempo local (useCurrentFrame dentro de <Sequence>): sin
// Math.random (usa rng con semilla), sin CSS animation/transition.
import React from 'react';
import {AbsoluteFill, Easing, useCurrentFrame, useVideoConfig} from 'remotion';
import {rng} from './camera';

export const EZ = {
  arrive: Easing.bezier(0.16, 1, 0.3, 1),
  pop: Easing.out(Easing.back(1.6)),
  overshoot: Easing.out(Easing.back(2.6)),
  exit: Easing.bezier(0.5, 0, 0.75, 0),
  whip: Easing.bezier(0.75, 0, 0.15, 1),
  snap: Easing.bezier(0.9, 0, 0.1, 1),
  drift: Easing.bezier(0.45, 0, 0.55, 1),
  cam: Easing.bezier(0.65, 0, 0.25, 1),
};
type EzName = keyof typeof EZ;
const c01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const pr = (t: number, a: number, d: number, e: (n: number) => number = EZ.arrive) => e(c01((t - a) / d));
const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {t: f / fps, fps};
};

/** Rebote amortiguado tras un impacto en `at`: arranca en ±1 (cos) o en 0 (sin) y se apaga. */
export const wobble = (t: number, at: number, hz = 3.2, decay = 7, phase: 'cos' | 'sin' = 'cos') => {
  if (t < at) return 0;
  const k = (t - at) * hz * Math.PI * 2;
  return (phase === 'cos' ? Math.cos(k) : Math.sin(k)) * Math.exp(-(t - at) * decay);
};

/** Temblor determinista (suma de senos) con envolvente que se apaga. Suma varios impactos. */
export const shakeAt = (t: number, hits: {at: number; amp?: number; dur?: number}[]) => {
  let x = 0, y = 0, r = 0;
  for (const h of hits) {
    if (t < h.at) continue;
    const env = Math.exp(-(t - h.at) * (5 / (h.dur ?? 0.45))) * (h.amp ?? 18);
    x += env * (Math.sin(t * 91) + 0.6 * Math.sin(t * 47.3 + 1.3)) / 1.6;
    y += env * (Math.sin(t * 77 + 2.1) + 0.6 * Math.sin(t * 59.7)) / 1.6;
    r += env * 0.06 * Math.sin(t * 63 + 0.7);
  }
  return {x, y, r};
};

// ───────────────────────── Cámara por toma ─────────────────────────
/** Keyframe de cámara: x/y = paneo en px (positivo mueve el contenido), z = zoom, r = giro, rx/ry = inclinación 3D. */
export type ShotKey = {t: number; x?: number; y?: number; z?: number; r?: number; rx?: number; ry?: number; ease?: EzName | 'cut'};
const camState = (keys: ShotKey[], t: number) => {
  const full = (k: ShotKey) => ({x: k.x ?? 0, y: k.y ?? 0, z: k.z ?? 1, r: k.r ?? 0, rx: k.rx ?? 0, ry: k.ry ?? 0});
  if (t <= keys[0].t) return full(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    const a = full(keys[i - 1]), b = full(keys[i]);
    if (t < keys[i].t) {
      const e = keys[i].ease ?? 'cam';
      if (e === 'cut') return a;
      const p = EZ[e]((t - keys[i - 1].t) / (keys[i].t - keys[i - 1].t));
      return {x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), p)), r: lerp(a.r, b.r, p), rx: lerp(a.rx, b.rx, p), ry: lerp(a.ry, b.ry, p)};
    }
  }
  return full(keys[keys.length - 1]);
};

/**
 * Cámara de la toma: paneo, zoom (escala log), giro, inclinación 3D, temblor en impactos y desenfoque por velocidad
 * (los movimientos rápidos se ven barridos solos). `origin` es el punto de la pantalla al que se acerca el zoom.
 */
export const ShotCam: React.FC<{keys: ShotKey[]; shake?: {at: number; amp?: number; dur?: number}[]; origin?: [number, number]; maxBlur?: number; children: React.ReactNode}> = ({keys, shake = [], origin = [540, 960], maxBlur = 16, children}) => {
  const {t, fps} = useT();
  const c = camState(keys, t);
  const p = camState(keys, t - 1 / fps);
  const disp = Math.hypot(c.x - p.x, c.y - p.y) + Math.abs(Math.log(c.z / p.z)) * 900 + Math.abs(c.r - p.r) * 25 + (Math.abs(c.rx - p.rx) + Math.abs(c.ry - p.ry)) * 12;
  const blur = Math.min(maxBlur, Math.max(0, (disp - 9) * 0.13));
  const s = shakeAt(t, shake);
  return (
    <AbsoluteFill style={{perspective: 1800, perspectiveOrigin: `${origin[0]}px ${origin[1]}px`}}>
      <AbsoluteFill style={{transformOrigin: `${origin[0]}px ${origin[1]}px`, transform: `translate(${c.x + s.x}px, ${c.y + s.y}px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) rotate(${c.r + s.r}deg) scale(${c.z})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, transformStyle: 'preserve-3d'}}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────────────────────── Transiciones ─────────────────────────
export type EnterKind = 'cut' | 'whipL' | 'whipR' | 'whipU' | 'whipD' | 'zoomIn' | 'zoomOut' | 'iris' | 'wipe' | 'flip' | 'squash' | 'spin';
export type ExitKind = 'none' | 'push' | 'shrink' | 'tilt' | 'fall';
/**
 * Entrada de la toma nueva (encima de la anterior, que sigue debajo los 0.45 s de traslape) y salida de la toma vieja
 * durante ese traslape. Combina una salida y una entrada para el efecto: push + zoomIn = atravesar; shrink + iris = abrir;
 * tilt + whip = latigazo 3D. Dos tomas vecinas nunca usan la misma entrada.
 */
export const Transit: React.FC<{enter?: EnterKind; exit?: ExitKind; dur: number; at?: [number, number]; inDur?: number; children: React.ReactNode}> = ({enter = 'cut', exit = 'none', dur, at = [540, 960], inDur = 0.48, children}) => {
  const {t} = useT();
  const e = enter === 'cut' ? 1 : pr(t, 0, inDur, enter.startsWith('whip') ? EZ.whip : enter === 'squash' || enter === 'spin' ? EZ.pop : EZ.arrive);
  const q = exit === 'none' ? 0 : pr(t, dur, 0.45, EZ.exit);
  const u = 1 - e;
  let tf = '', clip: string | undefined, blur = 0, op = 1, origin = `${at[0]}px ${at[1]}px`;
  switch (enter) {
    case 'whipL': tf = `translateX(${u * 1180}px) skewX(${-u * 14}deg)`; blur = Math.sin(e * Math.PI) * 22; break;
    case 'whipR': tf = `translateX(${-u * 1180}px) skewX(${u * 14}deg)`; blur = Math.sin(e * Math.PI) * 22; break;
    case 'whipU': tf = `translateY(${u * 2000}px) skewY(${u * 6}deg)`; blur = Math.sin(e * Math.PI) * 22; break;
    case 'whipD': tf = `translateY(${-u * 2000}px) skewY(${-u * 6}deg)`; blur = Math.sin(e * Math.PI) * 22; break;
    case 'zoomIn': tf = `scale(${lerp(2.6, 1, e)})`; blur = u * 26; op = c01(e * 3); break;
    case 'zoomOut': tf = `scale(${lerp(0.25, 1, e)}) rotate(${u * -10}deg)`; blur = u * 10; op = c01(e * 4); break;
    case 'iris': clip = `circle(${e * 150}% at ${at[0]}px ${at[1]}px)`; tf = `scale(${lerp(1.15, 1, e)})`; break;
    case 'wipe': { const k = lerp(-60, 160, e); clip = `polygon(0% 0%, ${k}% 0%, ${k - 40}% 100%, 0% 100%)`; break; }
    case 'flip': tf = `perspective(1600px) rotateY(${u * -95}deg)`; origin = '0% 50%'; op = c01(e * 5); break;
    case 'squash': tf = `scale(${lerp(1.5, 1, e)}, ${lerp(0, 1, e)})`; origin = `50% ${at[1]}px`; break;
    case 'spin': tf = `rotate(${u * -120}deg) scale(${lerp(0.2, 1, e)})`; op = c01(e * 4); break;
  }
  let ex = '', exBlur = 0, exOp = 1;
  switch (exit) {
    case 'push': ex = `scale(${1 + q * 0.6})`; exBlur = q * 24; break;
    case 'shrink': ex = `scale(${1 - q * 0.22}) translateY(${q * 60}px)`; exOp = 1 - q * 0.6; break;
    case 'tilt': ex = `perspective(1600px) rotateX(${q * 32}deg) scale(${1 - q * 0.12})`; exOp = 1 - q * 0.4; break;
    case 'fall': ex = `translateY(${q * 500}px) rotate(${q * 8}deg)`; exBlur = q * 10; break;
  }
  return (
    <AbsoluteFill style={{transform: tf || undefined, transformOrigin: origin, clipPath: clip, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: op, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: ex || undefined, transformOrigin: `${at[0]}px ${at[1]}px`, filter: exBlur > 0.3 ? `blur(${exBlur}px)` : undefined, opacity: exOp}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Destello de color en un impacto (cubre la pantalla 2–3 frames). Úsalo como máximo 2 veces por video. */
export const Flash: React.FC<{at: number; color?: string; peak?: number}> = ({at, color = '#fff', peak = 0.85}) => {
  const {t} = useT();
  const o = t < at ? 0 : Math.exp(-(t - at) * 14) * peak;
  return o > 0.01 ? <AbsoluteFill style={{background: color, opacity: o, pointerEvents: 'none'}} /> : null;
};

// ───────────────────────── Deformaciones ─────────────────────────
/** Squash & stretch al aterrizar en `at` (rebote de goma). `axis` y = se aplasta hacia abajo. */
export const Squash: React.FC<{at: number; amount?: number; origin?: string; hz?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, amount = 0.28, origin = '50% 100%', hz = 3.4, children, style}) => {
  const {t} = useT();
  const w = wobble(t, at, hz, 6.5) * amount;
  return <div style={{transform: `scale(${1 + w}, ${1 - w})`, transformOrigin: origin, ...style}}>{children}</div>;
};

/** Gelatina: sesgo que oscila tras un golpe (botones presionados, tarjetas que llegan). */
export const Jelly: React.FC<{at: number; amount?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, amount = 10, children, style}) => {
  const {t} = useT();
  const w = wobble(t, at, 2.6, 5, 'sin');
  return <div style={{transform: `skew(${w * amount}deg, ${-w * amount * 0.4}deg) scale(${1 + Math.abs(w) * 0.04})`, transformOrigin: '50% 100%', ...style}}>{children}</div>;
};

/**
 * Vuelo con estiramiento: el objeto viaja de `from` a `to` (centro, px) en un arco, se estira en la dirección de la
 * velocidad y se aplasta al aterrizar. Es el gesto que hace que las cosas "pesen".
 */
export const Fly: React.FC<{from: [number, number]; to: [number, number]; at: number; dur?: number; arc?: number; spin?: number; scaleFrom?: number; stretch?: number; land?: boolean; ease?: EzName; children: React.ReactNode}> = ({from, to, at, dur = 0.55, arc = 0, spin = 0, scaleFrom = 1, stretch = 0.012, land = true, ease = 'whip', children}) => {
  const {t, fps} = useT();
  const pos = (tt: number) => {
    const u = EZ[ease](c01((tt - at) / dur));
    return [lerp(from[0], to[0], u), lerp(from[1], to[1], u) - arc * 4 * u * (1 - u), u] as const;
  };
  const [x, y, u] = pos(t);
  const [px, py] = pos(t - 1 / fps);
  const vx = x - px, vy = y - py;
  const sp = Math.hypot(vx, vy);
  const st = Math.min(0.55, sp * stretch);
  const ang = (Math.atan2(vy, vx) * 180) / Math.PI;
  const sq = land ? wobble(t, at + dur, 3.4, 6.5) * 0.24 : 0;
  if (t < at - 0.001) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) rotate(${ang}deg) scale(${1 + st}, ${1 - st * 0.5}) rotate(${-ang}deg) rotate(${(1 - u) * spin}deg) scale(${lerp(scaleFrom, 1, u)}) scale(${1 + sq}, ${1 - sq})`}}>
      {children}
    </div>
  );
};

/** Una figura que se transforma en otra: posición, tamaño, radio, color y giro por keyframes (rectángulo → tarjeta → punto). */
export type MorphKey = {t: number; x: number; y: number; w: number; h: number; r: number; bg: string; rot?: number; ease?: EzName};
export const Morph: React.FC<{keys: MorphKey[]; children?: React.ReactNode; style?: React.CSSProperties}> = ({keys, children, style}) => {
  const {t} = useT();
  let k: MorphKey = keys[0];
  if (t >= keys[keys.length - 1].t) k = keys[keys.length - 1];
  else for (let i = 1; i < keys.length; i++) {
    if (t < keys[i].t) {
      const a = keys[i - 1], b = keys[i];
      const p = EZ[b.ease ?? 'snap'](c01((t - a.t) / (b.t - a.t)));
      k = {t, x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), w: lerp(a.w, b.w, p), h: lerp(a.h, b.h, p), r: lerp(a.r, b.r, p), rot: lerp(a.rot ?? 0, b.rot ?? 0, p), bg: p < 0.5 ? a.bg : b.bg};
      break;
    }
  }
  return <div style={{position: 'absolute', left: k.x - k.w / 2, top: k.y - k.h / 2, width: k.w, height: k.h, borderRadius: k.r, background: k.bg, transform: `rotate(${k.rot ?? 0}deg)`, overflow: 'hidden', ...style}}>{children}</div>;
};

// ───────────────────────── Gráficos de impacto ─────────────────────────
/** Ráfaga: rayos que salen de un punto (acierto, clic, pago confirmado). */
export const Burst: React.FC<{x: number; y: number; at: number; color: string; n?: number; r0?: number; r1?: number; width?: number; dur?: number; rot?: number}> = ({x, y, at, color, n = 10, r0 = 70, r1 = 230, width = 12, dur = 0.5, rot = 0}) => {
  const {t} = useT();
  const p = (t - at) / dur;
  if (p <= 0 || p >= 1) return null;
  const head = r0 + (r1 - r0) * EZ.arrive(c01(p * 1.4));
  const tail = r0 + (r1 - r0) * EZ.arrive(c01(p * 1.4 - 0.35));
  return (
    <svg width={r1 * 2} height={r1 * 2} style={{position: 'absolute', left: x - r1, top: y - r1, overflow: 'visible', pointerEvents: 'none'}}>
      {Array.from({length: n}).map((_, i) => {
        const a = ((i / n) * 360 + rot) * (Math.PI / 180);
        return <line key={i} x1={r1 + Math.cos(a) * tail} y1={r1 + Math.sin(a) * tail} x2={r1 + Math.cos(a) * head} y2={r1 + Math.sin(a) * head} stroke={color} strokeWidth={width * (1 - p * 0.6)} strokeLinecap="round" />;
      })}
    </svg>
  );
};

/** Anillo que se expande y adelgaza (onda de un toque o de una llegada). */
export const Ring: React.FC<{x: number; y: number; at: number; color: string; r0?: number; r1?: number; width?: number; dur?: number}> = ({x, y, at, color, r0 = 30, r1 = 260, width = 14, dur = 0.6}) => {
  const {t} = useT();
  const p = (t - at) / dur;
  if (p <= 0 || p >= 1) return null;
  const r = lerp(r0, r1, EZ.arrive(p));
  return <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${width * (1 - p)}px solid ${color}`, opacity: 1 - p * 0.5, pointerEvents: 'none'}} />;
};

/** Confeti determinista (semilla): piezas con velocidad, gravedad y giro. Para el momento de victoria; una vez por video. */
export const Confetti: React.FC<{x: number; y: number; at: number; colors: string[]; n?: number; power?: number; seed?: number; size?: number; dur?: number}> = ({x, y, at, colors, n = 46, power = 1500, seed = 7, size = 26, dur = 1.8}) => {
  const {t} = useT();
  const dt = t - at;
  if (dt <= 0 || dt > dur) return null;
  const R = rng(seed);
  return (
    <>
      {Array.from({length: n}).map((_, i) => {
        const ang = -Math.PI / 2 + (R() - 0.5) * Math.PI * 1.5;
        const v = power * (0.45 + R() * 0.75);
        const spin = (R() - 0.5) * 1440;
        const w = size * (0.6 + R() * 0.8), h = w * (R() > 0.5 ? 0.45 : 1);
        const round = R() > 0.7;
        const c = colors[Math.floor(R() * colors.length)];
        const drag = Math.exp(-dt * 1.6);
        const px = x + Math.cos(ang) * v * (1 - drag) / 1.6;
        const py = y + Math.sin(ang) * v * (1 - drag) / 1.6 + 900 * dt * dt;
        const o = c01((dur - dt) / 0.35);
        return <div key={i} style={{position: 'absolute', left: px, top: py, width: w, height: h, borderRadius: round ? '50%' : 4, background: c, opacity: o, transform: `rotate(${spin * dt}deg) scaleX(${Math.cos(dt * (6 + i % 5))})`}} />;
      })}
    </>
  );
};

/** Marcador: bloque de color que barre detrás de una palabra (énfasis). Envuelve texto en línea. */
export const Marker: React.FC<{at: number; color: string; children: React.ReactNode; pad?: number; skew?: number}> = ({at, color, children, pad = 0.12, skew = -6}) => {
  const {t} = useT();
  const p = pr(t, at, 0.4, EZ.snap);
  return (
    <span style={{position: 'relative', display: 'inline-block'}}>
      <span style={{position: 'absolute', left: `-${pad}em`, right: `-${pad}em`, top: '0.08em', bottom: '0.02em', background: color, transform: `scaleX(${p}) skewX(${skew}deg)`, transformOrigin: '0 50%', borderRadius: '0.12em'}} />
      <span style={{position: 'relative'}}>{children}</span>
    </span>
  );
};

/** Subrayado a mano que se dibuja (trazo ondulado). */
export const Scribble: React.FC<{at: number; color: string; width: number; y?: number; stroke?: number; dur?: number}> = ({at, color, width, y = 0, stroke = 12, dur = 0.45}) => {
  const {t} = useT();
  const p = pr(t, at, dur, EZ.arrive);
  const d = `M4 ${y + 18} C ${width * 0.25} ${y + 4}, ${width * 0.5} ${y + 30}, ${width * 0.75} ${y + 12} S ${width - 4} ${y + 14}, ${width - 4} ${y + 10}`;
  return (
    <svg width={width} height={y + 40} style={{position: 'absolute', overflow: 'visible', pointerEvents: 'none'}}>
      <path d={d} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    </svg>
  );
};

/**
 * Frase palabra por palabra, con palabras de énfasis en otro color.
 * `soft` (por defecto): cada palabra sube desde una máscara, sin giro ni desenfoque: se lee como producto, no como efecto.
 * `soft={false}`: golpe (escala + desenfoque + giro). Resérvalo para una sola frase de impacto por video, o para ninguna.
 */
export const Slam: React.FC<{text: string; at: number; out?: number; size?: number; weight?: number; color: string; accent?: string; hot?: string[]; stagger?: number; font?: string; align?: 'left' | 'center'; soft?: boolean; style?: React.CSSProperties}> = ({text, at, out = 1e9, size = 120, weight = 700, color, accent, hot = [], stagger = 0.07, font, align = 'left', soft = true, style}) => {
  const {t} = useT();
  const words = text.split(' ');
  const isHot = (w: string) => hot.some((h) => w.replace(/[.,¿?¡!]/g, '') === h.replace(/[.,¿?¡!]/g, ''));
  if (soft) {
    return (
      <div style={{fontSize: size, fontWeight: weight, lineHeight: 1.02, letterSpacing: '-0.04em', color, fontFamily: font, textAlign: align, ...style}}>
        {words.map((w, i) => {
          const p = pr(t, at + i * stagger * 0.7, 0.55, EZ.arrive);
          const q = pr(t, out + i * 0.02, 0.3, EZ.exit);
          return (
            <span key={i} style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', padding: '0.04em 0 0.12em', marginRight: '0.22em'}}>
              <span style={{display: 'inline-block', transform: `translateY(${(1 - p) * 105 - q * 105}%)`, color: isHot(w) && accent ? accent : undefined}}>{w}</span>
            </span>
          );
        })}
      </div>
    );
  }
  return (
    <div style={{fontSize: size, fontWeight: weight, lineHeight: 0.98, letterSpacing: '-0.045em', color, fontFamily: font, textAlign: align, ...style}}>
      {words.map((w, i) => {
        const a = at + i * stagger;
        const p = pr(t, a, 0.38, EZ.overshoot);
        const o = c01((t - a) / 0.08);
        const q = pr(t, out + i * 0.03, 0.28, EZ.exit);
        return (
          <span key={i} style={{display: 'inline-block', marginRight: '0.22em', opacity: o * (1 - q), color: isHot(w) && accent ? accent : undefined, transform: `translateY(${q * -60}px) scale(${lerp(1.9, 1, p)}) rotate(${(1 - p) * (i % 2 ? 6 : -6)}deg)`, filter: p < 0.98 ? `blur(${(1 - p) * 16}px)` : undefined, transformOrigin: '50% 80%'}}>{w}</span>
        );
      })}
    </div>
  );
};

/** Cinta de texto gigante que corre (fondo con energía). Solo con texto del guion o el nombre del producto. */
export const Marquee: React.FC<{text: string; y: number; size?: number; speed?: number; color: string; outline?: boolean; angle?: number; opacity?: number; font?: string; reverse?: boolean}> = ({text, y, size = 220, speed = 260, color, outline = true, angle = -8, opacity = 0.16, font, reverse}) => {
  const {t} = useT();
  const x = (reverse ? 1 : -1) * speed * t - (reverse ? 1800 : 200);
  return (
    <div style={{position: 'absolute', left: -400, top: y, width: 2400, transform: `rotate(${angle}deg)`, opacity, pointerEvents: 'none'}}>
      <div style={{whiteSpace: 'nowrap', transform: `translateX(${x}px)`, fontFamily: font, fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: '-0.04em', color: outline ? 'transparent' : color, WebkitTextStroke: outline ? `3px ${color}` : undefined}}>
        {Array.from({length: 8}).map(() => text).join('  ·  ')}
      </div>
    </div>
  );
};

/** Sello: algo que cae girado desde grande y golpea (aprobado, rechazado, nuevo). */
export const Stamp: React.FC<{at: number; rot?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, rot = -10, children, style}) => {
  const {t} = useT();
  const p = pr(t, at, 0.28, EZ.snap);
  const w = wobble(t, at + 0.28, 4, 8) * 0.08;
  if (t < at) return null;
  return <div style={{transform: `scale(${lerp(2.6, 1, p) + w}) rotate(${lerp(rot * 2.5, rot, p)}deg)`, opacity: c01(p * 3), ...style}}>{children}</div>;
};

/** Odómetro: los dígitos ruedan (con acarreo) en vez de cambiar de golpe. `value` puede ser decimal mientras rueda. */
export const Odometer: React.FC<{value: number; digits?: number; size: number; color: string; font?: string; weight?: number}> = ({value, digits = 2, size, color, font, weight = 800}) => {
  const cols = [];
  for (let k = digits - 1; k >= 0; k--) {
    const base = Math.pow(10, k);
    let pos = (value / base) % 10;
    if (k > 0) {
      const lower = value % base;
      pos = Math.floor(value / base) % 10 + Math.max(0, lower - (base - 1));
    }
    const show = k === 0 || value >= base - 1 ? c01(value - (base - 1)) : 0;
    if (k > 0 && show <= 0) continue;
    cols.push(
      <span key={k} style={{display: 'inline-block', height: size * 1.0, overflow: 'hidden', verticalAlign: 'top', opacity: k === 0 ? 1 : show}}>
        <span style={{display: 'block', transform: `translateY(${-pos * size}px)`}}>
          {Array.from({length: 11}).map((_, d) => <span key={d} style={{display: 'block', height: size, lineHeight: `${size}px`}}>{d % 10}</span>)}
        </span>
      </span>,
    );
  }
  return <span style={{fontFamily: font, fontWeight: weight, fontSize: size, color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.05em', display: 'inline-flex'}}>{cols}</span>;
};

/** Franjas diagonales que se desplazan (fondo con movimiento sin glows). */
export const Stripes: React.FC<{a: string; b: string; w?: number; angle?: number; speed?: number; opacity?: number}> = ({a, b, w = 70, angle = -30, speed = 90, opacity = 1}) => {
  const {t} = useT();
  return <AbsoluteFill style={{backgroundImage: `repeating-linear-gradient(${angle}deg, ${a} 0 ${w}px, ${b} ${w}px ${w * 2}px)`, backgroundPosition: `${t * speed}px 0`, backgroundSize: '200% 200%', opacity}} />;
};

/** Ítems que orbitan alrededor de un centro (integraciones, opciones). */
export const Orbit: React.FC<{x: number; y: number; rx: number; ry: number; speed?: number; at?: number; children: React.ReactNode[]}> = ({x, y, rx, ry, speed = 40, at = 0, children}) => {
  const {t} = useT();
  const n = children.length;
  const e = pr(t, at, 0.6, EZ.pop);
  return (
    <>
      {children.map((c, i) => {
        const a = ((i / n) * 360 + t * speed) * (Math.PI / 180);
        const depth = (Math.sin(a) + 1) / 2;
        return <div key={i} style={{position: 'absolute', left: x + Math.cos(a) * rx * e, top: y + Math.sin(a) * ry * e, transform: `translate(-50%, -50%) scale(${lerp(0.75, 1.1, depth) * e})`, zIndex: Math.round(depth * 10)}}>{c}</div>;
      })}
    </>
  );
};
