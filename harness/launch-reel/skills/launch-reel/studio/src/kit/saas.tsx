// Piezas gráficas típicas de los SaaS, deterministas (todo sale del frame; nada de estado ni de tiempo real).
// LiquidEther: fluido de color con shader (WebGL; render con swangle, ya configurado en remotion.config.ts).
// GridField: retícula de puntos o líneas que se enciende como onda desde un punto.
// Beam: haz que recorre el borde de una tarjeta (la tarjeta "se activa").
// Shine: barrido de luz que cruza un texto o un botón una vez.
// Bento: tarjetas que vuelan a su lugar en una cuadrícula de bento.
// Grain: grano fino encima de todo (quita el look plano de render).
// Los tiempos (at, from, push) son en segundos DENTRO de la toma: dentro de <Shot> el frame empieza en 0.
// Úsalas con causa: el fluido reacciona a un toque o al logo, la retícula se enciende con el clic, el haz marca la tarjeta que importa.
import React, {useLayoutEffect, useRef} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';

const hex = (h: string): [number, number, number] => {
  const s = h.replace('#', '');
  const n = s.length === 3 ? s.split('').map((c) => c + c).join('') : s.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255) as [number, number, number];
};

// ---------- LiquidEther ----------
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform vec3 uBg;
uniform vec3 uPush; uniform float uAmt; uniform float uScale;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 5; i++){ v += a * n(p); p = m * p; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y * uScale;
  // empujón: un remolino que nace en uPush.xy cuando pasa algo (un toque, el logo)
  vec2 d = uv - uPush.xy; float r = length(d * vec2(uRes.x / uRes.y, 1.0));
  float k = uPush.z * exp(-r * 4.0); p += vec2(-d.y, d.x) * k * 2.4;
  vec2 q = vec2(fbm(p + 0.10 * uT), fbm(p + vec2(5.2, 1.3) - 0.08 * uT));
  vec2 w = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + 0.12 * uT), fbm(p + 3.0 * q + vec2(8.3, 2.8) - 0.10 * uT));
  float f = fbm(p + 3.5 * w);
  vec3 col = mix(uA, uB, smoothstep(0.25, 0.75, f));
  col = mix(col, uC, smoothstep(0.55, 0.95, length(w)));
  col = mix(uBg, col, uAmt * smoothstep(0.15, 0.85, f + 0.25 * length(q)));
  gl_FragColor = vec4(col, 1.0);
}`;
const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';

export const LiquidEther: React.FC<{
  colors: [string, string, string]; bg: string; speed?: number; amount?: number; scale?: number;
  /** Un empujón con causa: [x 0–1, y 0–1 desde abajo, segundo]. */
  push?: [number, number, number]; style?: React.CSSProperties; width?: number; height?: number;
}> = ({colors, bg, speed = 1, amount = 1, scale = 2.2, push, style, width = 540, height = 960}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const gl = useRef<{g: WebGLRenderingContext; p: WebGLProgram} | null>(null);
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const t = (frame / fps) * speed;
  const pushAmt = push ? interpolate(frame / fps - push[2], [0, 0.25, 1.6], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)}) : 0;
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return;
    if (!gl.current) {
      const g = c.getContext('webgl', {preserveDrawingBuffer: true, antialias: false}); if (!g) return;
      const sh = (type: number, src: string) => { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); return s; };
      const p = g.createProgram()!; g.attachShader(p, sh(g.VERTEX_SHADER, VERT)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p); g.useProgram(p);
      const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      const loc = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
      gl.current = {g, p};
    }
    const {g, p} = gl.current; const u = (n: string) => g.getUniformLocation(p, n);
    g.viewport(0, 0, c.width, c.height);
    g.uniform2f(u('uRes'), c.width, c.height); g.uniform1f(u('uT'), t);
    g.uniform3fv(u('uA'), hex(colors[0])); g.uniform3fv(u('uB'), hex(colors[1])); g.uniform3fv(u('uC'), hex(colors[2])); g.uniform3fv(u('uBg'), hex(bg));
    g.uniform3f(u('uPush'), push?.[0] ?? 0.5, push?.[1] ?? 0.5, pushAmt); g.uniform1f(u('uAmt'), amount); g.uniform1f(u('uScale'), scale);
    g.drawArrays(g.TRIANGLES, 0, 3);
  });
  // Se dibuja a media resolución y se escala: el fluido es suave y así renderiza rápido.
  return <canvas ref={ref} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', background: bg, ...style}} />;
};

// ---------- GridField ----------
export const GridField: React.FC<{
  color: string; gap?: number; dot?: number; lines?: boolean;
  /** Onda que enciende la retícula: [x px, y px, segundo]. */
  from?: [number, number, number]; base?: number; w?: number; h?: number;
}> = ({color, gap = 60, dot = 4, lines = false, from, base = 0.12, w = 1080, h = 1920}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const s = frame / fps; const cells: React.ReactNode[] = [];
  const R = from ? Math.max(0, s - from[2]) * 1600 : -1;
  for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) {
    let o = base;
    if (from && R > 0) { const d = Math.hypot(x - from[0], y - from[1]); const band = Math.exp(-((d - R) ** 2) / (2 * 90 ** 2)); o = Math.min(1, base + band * 0.95 + (d < R ? 0.2 : 0)); }
    cells.push(lines ? null : <circle key={`${x}-${y}`} cx={x} cy={y} r={dot / 2} fill={color} opacity={o} />);
  }
  return (
    <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
      {lines && Array.from({length: Math.ceil(w / gap)}, (_, i) => <line key={`v${i}`} x1={i * gap} y1={0} x2={i * gap} y2={h} stroke={color} strokeOpacity={base} />)}
      {lines && Array.from({length: Math.ceil(h / gap)}, (_, i) => <line key={`h${i}`} x1={0} y1={i * gap} x2={w} y2={i * gap} stroke={color} strokeOpacity={base} />)}
      {cells}
    </svg>
  );
};

// ---------- Beam ----------
export const Beam: React.FC<{x: number; y: number; w: number; h: number; r?: number; color: string; at?: number; dur?: number; width?: number; loops?: number}> = ({x, y, w, h, r = 28, color, at = 0, dur = 1.4, width = 4, loops = 1}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const p = (frame / fps - at) / dur; if (p < 0 || p > loops) return null;
  const per = 2 * (w + h - 4 * r) + 2 * Math.PI * r; const len = per * 0.22;
  const off = -((p % 1) * per);
  const fade = interpolate(p, [0, 0.08, loops - 0.15, loops], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <svg style={{position: 'absolute', left: x - width, top: y - width, overflow: 'visible'}} width={w + width * 2} height={h + width * 2}>
      <rect x={width} y={width} width={w} height={h} rx={r} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={`${len} ${per - len}`} strokeDashoffset={off} opacity={fade} />
    </svg>
  );
};

// ---------- Shine ----------
export const Shine: React.FC<{at?: number; dur?: number; color?: string; children: React.ReactNode; style?: React.CSSProperties}> = ({at = 0, dur = 0.9, color = 'rgba(255,255,255,.75)', children, style}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const p = interpolate(frame / fps - at, [0, dur], [-0.4, 1.4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  return (
    <div style={{position: 'relative', display: 'inline-block', ...style}}>
      {children}
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'overlay', background: `linear-gradient(105deg, transparent ${p * 100 - 18}%, ${color} ${p * 100}%, transparent ${p * 100 + 18}%)`}} />
    </div>
  );
};

// ---------- Bento ----------
export type BentoCell = {x: number; y: number; w: number; h: number; bg: string; children?: React.ReactNode; r?: number};
export const Bento: React.FC<{cells: BentoCell[]; at?: number; stagger?: number; from?: [number, number]}> = ({cells, at = 0, stagger = 0.08, from = [540, 2200]}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  return <>{cells.map((c, i) => {
    const s = spring({frame: frame - Math.round((at + i * stagger) * fps), fps, config: {damping: 16, stiffness: 140, mass: 0.8}});
    const tx = interpolate(s, [0, 1], [from[0] - (c.x + c.w / 2), 0]); const ty = interpolate(s, [0, 1], [from[1] - (c.y + c.h / 2), 0]);
    return <div key={i} style={{position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: c.r ?? 32, background: c.bg, overflow: 'hidden',
      transform: `translate(${tx}px, ${ty}px) scale(${interpolate(s, [0, 1], [0.6, 1])}) rotate(${interpolate(s, [0, 1], [(i % 2 ? 8 : -8), 0])}deg)`, opacity: Math.min(1, s * 2)}}>{c.children}</div>;
  })}</>;
};

// ---------- Grain ----------
export const Grain: React.FC<{opacity?: number; seed?: number}> = ({opacity = 0.08, seed = 3}) => {
  const frame = useCurrentFrame();
  return (
    <svg style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'overlay', opacity}} width="100%" height="100%">
      <filter id={`grain${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed + (frame % 4)} stitchTiles="stitch" /></filter>
      <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
    </svg>
  );
};
