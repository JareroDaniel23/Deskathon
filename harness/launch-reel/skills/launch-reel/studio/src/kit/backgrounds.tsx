// Fondos generados desde la paleta de la marca: degradados lineales animados, malla (mesh) de manchas suaves,
// grano y retículas. Todo es función del tiempo t (determinista).
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';

export type Bg = {
  kind: 'solid' | 'linear' | 'mesh';
  base: string; // color de fondo
  stops?: string[]; // linear: paradas
  angle?: number; // linear: grados
  spin?: number; // linear: grados por segundo
  blobs?: {color: string; x: number; y: number; r: number; dx?: number; dy?: number}[]; // mesh: 0–1 del cuadro
  grain?: number; // 0–0.2
  grid?: 'dots' | 'lines' | null;
  gridColor?: string;
};

const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return f / fps;
};

/** Grano estático (feTurbulence con semilla fija): quita el aspecto "plano digital" a los degradados. */
export const Grain: React.FC<{opacity?: number; seed?: number}> = ({opacity = 0.08, seed = 3}) => (
  <AbsoluteFill style={{opacity, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
    <svg width="100%" height="100%">
      <filter id={`grain${seed}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
    </svg>
  </AbsoluteFill>
);

export const Background: React.FC<{bg: Bg; from?: number}> = ({bg, from = 0}) => {
  const t = useT() + from;
  const layers: React.ReactNode[] = [];
  if (bg.kind === 'linear' && bg.stops) {
    const a = (bg.angle ?? 180) + (bg.spin ?? 0) * t;
    layers.push(<AbsoluteFill key="lin" style={{background: `linear-gradient(${a}deg, ${bg.stops.join(', ')})`}} />);
  }
  if (bg.kind === 'mesh' && bg.blobs) {
    bg.blobs.forEach((b, i) => {
      const x = (b.x + Math.sin(t * 0.35 + i * 1.7) * (b.dx ?? 0.04)) * 100;
      const y = (b.y + Math.cos(t * 0.3 + i * 2.3) * (b.dy ?? 0.03)) * 100;
      layers.push(<AbsoluteFill key={`b${i}`} style={{background: `radial-gradient(${b.r * 100}% ${b.r * 56}% at ${x}% ${y}%, ${b.color} 0%, transparent 70%)`}} />);
    });
  }
  if (bg.grid === 'dots') layers.push(<AbsoluteFill key="g" style={{backgroundImage: `radial-gradient(${bg.gridColor ?? 'rgba(255,255,255,.09)'} 1.6px, transparent 1.7px)`, backgroundSize: '40px 40px'}} />);
  if (bg.grid === 'lines') layers.push(<AbsoluteFill key="g" style={{backgroundImage: `linear-gradient(${bg.gridColor ?? 'rgba(255,255,255,.06)'} 1px, transparent 1px), linear-gradient(90deg, ${bg.gridColor ?? 'rgba(255,255,255,.06)'} 1px, transparent 1px)`, backgroundSize: '72px 72px'}} />);
  return (
    <AbsoluteFill style={{background: bg.base}}>
      {layers}
      {bg.grain ? <Grain opacity={bg.grain} /> : null}
    </AbsoluteFill>
  );
};

// ── Generador de presets desde la paleta ──
const hex = (c: string) => {
  const h = c.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (r: number[]) => '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
/** Mezcla dos colores (t=0 → a, t=1 → b). */
export const mixHex = (a: string, b: string, t: number) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
export const alpha = (c: string, a: number) => `rgba(${hex(c).join(',')},${a})`;

export type Palette = {bg: string; surface: string; ink: string; accent: string; brand: string; brand2?: string};
/**
 * Set de fondos con intención narrativa:
 * night (tensión), dawn (pregunta/espera), brand (giro), canvas (producto), paper (claridad), relief (alivio/cierre), accent (punch).
 */
export const presets = (p: Palette): Record<string, Bg> => ({
  night: {kind: 'mesh', base: mixHex(p.bg, '#000000', 0.4), blobs: [{color: alpha(mixHex(p.brand, p.brand2 ?? '#ffffff', 0.28), 0.55), x: 0.15, y: 0.1, r: 0.9}, {color: alpha(mixHex(p.brand, '#000', 0.5), 0.7), x: 0.9, y: 0.95, r: 0.8}], grain: 0.1},
  dawn: {kind: 'mesh', base: p.brand, blobs: [{color: alpha(p.brand2 ?? mixHex(p.brand, '#ffffff', 0.55), 0.85), x: 0.5, y: 1.05, r: 1.1, dx: 0.06}, {color: alpha(mixHex(p.brand, '#000', 0.45), 0.8), x: 0.2, y: 0.0, r: 0.9}], grain: 0.09},
  brand: {kind: 'linear', base: p.brand, stops: [mixHex(p.brand, '#000', 0.35), p.brand, mixHex(p.brand, p.ink, 0.18)], angle: 160, spin: 4, grain: 0.08},
  canvas: {kind: 'mesh', base: p.bg, blobs: [{color: alpha(mixHex(p.brand, p.brand2 ?? '#ffffff', 0.22), 0.5), x: 0.85, y: 0.15, r: 0.8}, {color: alpha(p.accent, 0.08), x: 0.1, y: 0.9, r: 0.7}], grid: 'dots', grain: 0.07},
  paper: {kind: 'linear', base: p.ink, stops: [p.ink, mixHex(p.ink, p.brand2 ?? p.brand, 0.12)], angle: 180, grain: 0.05},
  relief: {kind: 'mesh', base: mixHex(p.ink, p.brand2 ?? p.brand, 0.18), blobs: [{color: alpha('#ffffff', 0.85), x: 0.3, y: 0.15, r: 0.9}, {color: alpha(p.brand2 ?? p.brand, 0.35), x: 0.9, y: 0.95, r: 0.9}], grain: 0.05},
  accent: {kind: 'linear', base: p.accent, stops: [p.accent, mixHex(p.accent, '#ffffff', 0.25)], angle: 135, spin: 8, grain: 0.06},
  solid: {kind: 'solid', base: p.bg},
});
