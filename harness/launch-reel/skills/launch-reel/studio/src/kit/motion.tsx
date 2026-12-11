// Librería de motion graphics reutilizable (extraída del reel de Phantom v3).
// Cada pieza es un gesto narrativo: dispersar→ordenar, conectar, apagar→volver, presionar→resultado, punto→logo, hilo.
// Todas reciben el tiempo LOCAL de la escena (useCurrentFrame dentro de <Sequence>).
import React from 'react';
import {AbsoluteFill, Easing, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Background, Bg} from './backgrounds';
import {Kinetic} from './camera';

export const E = {
  arrive: Easing.bezier(0.16, 1, 0.3, 1),
  pop: Easing.out(Easing.back(1.5)),
  exit: Easing.bezier(0.5, 0, 0.75, 0),
  whip: Easing.bezier(0.75, 0, 0.15, 1),
  drift: Easing.bezier(0.45, 0, 0.55, 1),
};
export const c01 = (n: number) => Math.min(1, Math.max(0, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progreso con curva entre a y a+d (segundos). */
export const pr = (t: number, a: number, d: number, e: (n: number) => number = E.arrive) => e(c01((t - a) / d));
export const useLocal = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return f / fps;
};

export type Theme = {fg: string; muted: string; card: string; edge: string; accent: string; font: string; mono: string};

// ── Íconos: un set coherente (trazo 2, 24×24) ──
export const ICONS: Record<string, React.ReactNode> = {
  terminal: <><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M7 9l3 3-3 3M12.5 15H17" /></>,
  browser: <><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M3 9h18" /></>,
  note: <><path d="M6 3h8l4 4v14H6z" /><path d="M9 12h6M9 16h4" /></>,
  zone: <rect x="4" y="4" width="16" height="16" rx="2.5" strokeDasharray="3 3" />,
  tasks: <path d="M4 7l2 2 3-3M12 8h8M4 15l2 2 3-3M12 16h8" />,
  git: <><circle cx="6" cy="6" r="2" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="8" r="2" /><path d="M6 8v8M18 10c0 4-6 3.5-11 6.5" /></>,
  services: <><rect x="4" y="4" width="16" height="7" rx="2" /><rect x="4" y="13" width="16" height="7" rx="2" /></>,
  context: <path d="M4 5h7v14H4zM13 5h7v14h-7z" />,
  bell: <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" />,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  alert: <path d="M12 4l9 16H3zM12 10v4M12 17v.5" />,
  power: <path d="M12 3v8M6.3 7.3a8 8 0 1 0 11.4 0" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  search: <><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  spark: <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />,
};
export const Icon: React.FC<{name: string; size?: number; color: string; w?: number}> = ({name, size = 40, color, w = 2}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</svg>
);

/** Píldora con ícono: la unidad básica de "herramienta", "fuente", "tarea". */
export const Chip: React.FC<{icon?: string; label: string; th: Theme; x: number; y: number; rot?: number; s?: number; o?: number; w?: number; h?: number; dot?: string}> = ({icon, label, th, x, y, rot = 0, s = 1, o = 1, w, h = 104, dot}) => (
  <div style={{position: 'absolute', left: x, top: y, height: h, width: w, padding: `0 ${h * 0.38}px 0 ${h * 0.29}px`, borderRadius: h / 2, background: th.card, border: `1.5px solid ${th.edge}`, display: 'flex', alignItems: 'center', gap: h * 0.19, boxSizing: 'border-box', transform: `rotate(${rot}deg) scale(${s})`, transformOrigin: '0 50%', opacity: o, fontFamily: th.font, fontSize: h * 0.42, fontWeight: 560, color: th.fg, whiteSpace: 'nowrap'}}>
    {icon ? <Icon name={icon} size={h * 0.42} color={th.fg} /> : null}
    {label}
    {dot ? <div style={{marginLeft: 'auto', width: h * 0.16, height: h * 0.16, borderRadius: h, background: dot}} /> : null}
  </div>
);

/** Gesto «disperso → ordenado»: los mismos ítems flotan regados y luego se alinean en lista. */
export const ScatterToList: React.FC<{items: [string, string][]; scatter: [number, number, number][]; th: Theme; at?: number | null; list?: {x: number; y: number; gap: number; scale: number; w: number}; popAt?: number; float?: boolean}> = ({items, scatter, th, at = null, list = {x: 70, y: 640, gap: 96, scale: 0.8, w: 380}, popAt, float = true}) => {
  const t = useLocal();
  return (
    <>
      {items.map(([ic, l], i) => {
        const [x, y, r] = scatter[i % scatter.length];
        const a = popAt === undefined ? 1 : pr(t, popAt + i * 0.09, 0.5, E.pop);
        const q = at === null ? 0 : pr(t, at + i * 0.05, 0.6);
        const fy = float ? Math.sin(t * 1.6 + i * 1.3) * 10 * (1 - q) : 0;
        return <Chip key={i} icon={ic} label={l} th={th} x={lerp(x, list.x, q)} y={lerp(y + fy + (1 - a) * 60, list.y + i * list.gap, q)} rot={lerp(r + (float ? Math.sin(t + i) * 1.5 : 0), 0, q)} s={lerp(1, list.scale, q) * lerp(0.7, 1, a)} o={c01(a * 1.8)} w={q > 0 ? list.w : undefined} />;
      })}
    </>
  );
};

/** Líneas punteadas que se dibujan desde N orígenes hacia un destino (revelado con máscara). */
export const Connectors: React.FC<{from: [number, number][]; to: [number, number]; at: number; dur?: number; color: string; id?: string}> = ({from, to, at, dur = 0.6, color, id = 'cn'}) => {
  const t = useLocal();
  const d = pr(t, at, dur, E.drift);
  const minX = Math.min(...from.map((f) => f[0]));
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
      <defs><mask id={id}><rect width="1080" height="1920" fill="black" /><rect width={minX + (to[0] - minX) * d + 1} height="1920" fill="white" /></mask></defs>
      <g mask={`url(#${id})`}>
        {from.map(([x, y], i) => <path key={i} d={`M ${x} ${y} C ${x + (to[0] - x) * 0.5} ${y}, ${x + (to[0] - x) * 0.5} ${to[1]}, ${to[0]} ${to[1]}`} stroke={color} strokeWidth={3} strokeDasharray="2 12" strokeLinecap="round" fill="none" />)}
      </g>
    </svg>
  );
};

/** Un punto que se transforma en el logo (match cut). `src` en public/. */
export const DotToLogo: React.FC<{src: string; dotColor: string; logoBg: string; at?: number; size?: number; x?: number; y?: number; lift?: {at: number; dy: number}}> = ({src, dotColor, logoBg, at = 0, size: S = 260, x = 540, y = 960, lift}) => {
  const t = useLocal();
  const dot = pr(t, at, 0.35, E.pop);
  const morph = pr(t, at + 0.5, 0.55);
  const glyph = pr(t, at + 0.8, 0.3);
  const size = lerp(46 * dot, S, morph);
  const up = lift ? pr(t, lift.at, 0.5) * lift.dy : 0;
  return (
    <div style={{position: 'absolute', left: x - size / 2, top: y - up - size / 2, width: size, height: size, borderRadius: lerp(size / 2, size * 0.22, morph), background: morph < 0.5 ? dotColor : logoBg, overflow: 'hidden'}}>
      <Img src={staticFile(src)} style={{width: size, height: size, opacity: glyph}} />
    </div>
  );
};

/** Botón que, al presionarse, se encoge hasta ser un punto de estado (presionar → resultado en un gesto). */
export const PressToDot: React.FC<{label: string; at: number; bg: string; fg: string; dot: string; w?: number; h?: number; font: string}> = ({label, at, bg, fg, dot, w = 250, h = 100, font}) => {
  const t = useLocal();
  const press = pr(t, at, 0.06) * (1 - pr(t, at + 0.08, 0.14));
  const m = pr(t, at + 0.18, 0.4);
  return <div style={{width: lerp(w, 28, m), height: lerp(h, 28, m), borderRadius: 999, background: m > 0.3 ? dot : bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font, fontSize: h * 0.42, fontWeight: 620, color: fg, transform: `scale(${1 - press * 0.08})`}}>{m < 0.3 ? label : ''}</div>;
};

/** Apagar → volver: el contenido colapsa a una línea y reaparece idéntico (continuidad, reinicio, guardado). */
export const OffOn: React.FC<{off: number; on: number; children: React.ReactNode; style?: React.CSSProperties}> = ({off, on, children, style}) => {
  const t = useLocal();
  const a = pr(t, off, 0.22, E.exit), b = pr(t, on, 0.5);
  const sy = t < on ? lerp(1, 0.008, a) : lerp(0.008, 1, b);
  const sx = t < on ? lerp(1, 0.6, c01((a - 0.5) * 2)) : lerp(0.6, 1, c01(b * 2));
  return <div style={{transform: `scale(${sx}, ${sy})`, ...style}}>{children}</div>;
};

/** Texto con brillo que barre (estado "trabajando"). */
export const Shimmer: React.FC<{text: string; base: string; hi: string; size: number; font: string; period?: number}> = ({text, base, hi, size, font, period = 1.4}) => {
  const t = useLocal();
  const s = ((t / period) % 1) * 130 - 15;
  return <span style={{fontFamily: font, fontSize: size, fontWeight: 500, backgroundImage: `linear-gradient(90deg, ${base} ${s - 15}%, ${hi} ${s}%, ${base} ${s + 15}%)`, WebkitBackgroundClip: 'text', color: 'transparent'}}>{text}</span>;
};

/** Campana que suena y contador que sube a los tiempos dados. */
export const BellCount: React.FC<{times: number[]; th: Theme; badge: string; badgeInk: string; at?: number}> = ({times, th, badge, badgeInk, at = 0.1}) => {
  const t = useLocal();
  const n = times.filter((x) => t > x).length;
  const bump = n ? pr(t, times[n - 1], 0.3, E.pop) : 0;
  const ring = Math.sin(c01((t - at - 0.15) / 0.6) * Math.PI * 4) * (1 - c01((t - at - 0.15) / 0.6)) * 14;
  return (
    <div style={{width: 160, height: 160, borderRadius: 40, background: th.card, border: `1.5px solid ${th.edge}`, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', transform: `rotate(${ring}deg) scale(${lerp(0.7, 1, pr(t, at, 0.4, E.pop))})`}}>
      <Icon name="bell" size={84} color={th.fg} />
      {n ? <div style={{position: 'absolute', right: -18, top: -18, width: 70, height: 70, borderRadius: 35, background: badge, color: badgeInk, fontSize: 40, fontWeight: 700, fontFamily: th.font, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${lerp(0.5, 1, bump)})`}}>{n}</div> : null}
    </div>
  );
};

/** Lista que entra escalonada (filas, solicitudes, actividad). */
export const Stagger: React.FC<{at: number; step?: number; children: React.ReactNode[]; dy?: number}> = ({at, step = 0.25, children, dy = 40}) => {
  const t = useLocal();
  return <>{children.map((c, i) => { const a = pr(t, at + i * step, 0.45, E.pop); return <div key={i} style={{opacity: c01(a * 1.8), transform: `translateY(${(1 - a) * dy}px) scale(${lerp(0.96, 1, a)})`}}>{c}</div>; })}</>;
};

/** Escena: fondo (degradado/malla), entrada (corte/sube/lateral), deriva mínima, frase con kicker opcional. */
export const Scene: React.FC<{bg: Bg; th: Theme; text?: string; kicker?: string; dur: number; enter?: 'cut' | 'rise' | 'left'; drift?: boolean; children?: React.ReactNode; textTop?: number; textSize?: number}> = ({bg, th, text, kicker, dur, enter = 'cut', drift = true, children, textTop = 230, textSize = 104}) => {
  const t = useLocal();
  const e = enter === 'cut' ? 1 : pr(t, 0, 0.42, E.whip);
  const push = drift ? lerp(1, 1.035, pr(t, 0.3, dur, E.drift)) : 1;
  return (
    <AbsoluteFill style={{transform: `translate(${enter === 'left' ? (1 - e) * 1080 : 0}px, ${enter === 'rise' ? (1 - e) * 1920 : 0}px)`, overflow: 'hidden'}}>
      <Background bg={bg} />
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '50% 55%'}}>{children}</AbsoluteFill>
      {kicker ? (
        <div style={{position: 'absolute', left: 84, top: textTop - 84, display: 'flex', alignItems: 'center', gap: 14, fontFamily: th.mono, fontSize: 40, color: th.muted, opacity: pr(t, 0.05, 0.3), transform: `translateY(${(1 - pr(t, 0.05, 0.4)) * 20}px)`}}>
          <Icon name="clock" size={40} color={th.muted} />{kicker}
        </div>
      ) : null}
      {text ? <div style={{position: 'absolute', left: 84, right: 84, top: textTop, fontFamily: th.font}}><Kinetic text={text} at={0.18} out={dur - 0.32} size={textSize} color={th.fg} /></div> : null}
    </AbsoluteFill>
  );
};

/** Hilo: riel con un nodo por toma; el punto avanza en cada corte. Ocúltalo en las tomas de logo. */
export const Rail: React.FC<{shots: {id: string; from: number; dur: number}[]; dot: string; color: (id: string) => string; ring: (id: string) => string; hide?: string[]; y?: number}> = ({shots, dot, color, ring, hide = [], y = 1760}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const idx = shots.findIndex((s) => t >= s.from && t < s.from + s.dur);
  const cur = shots[Math.max(0, idx)];
  if (!cur || hide.includes(cur.id)) return null;
  const n = shots.length;
  const X = (i: number) => 180 + (i * 720) / (n - 1);
  const k = pr(t, cur.from, 0.4, E.whip);
  const x = lerp(X(Math.max(0, idx - 1)), X(idx), idx === 0 ? 1 : k);
  return (
    <svg width={1080} height={80} style={{position: 'absolute', left: 0, top: y}}>
      <line x1={X(0)} x2={X(n - 1)} y1={40} y2={40} stroke={color(cur.id)} strokeOpacity={0.35} strokeWidth={3} strokeDasharray="2 12" strokeLinecap="round" />
      {shots.map((_, i) => <circle key={i} cx={X(i)} cy={40} r={7} fill={color(cur.id)} fillOpacity={i <= idx ? 0.8 : 0.3} />)}
      <circle cx={x} cy={40} r={17} fill={dot} stroke={ring(cur.id)} strokeWidth={5} />
    </svg>
  );
};
