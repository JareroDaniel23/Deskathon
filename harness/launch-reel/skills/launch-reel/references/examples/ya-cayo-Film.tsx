// En Corto (ya-cayo) — v3: un solo día, un solo mundo, una sola cámara. Sin adornos.
// Regla de esta versión: cada cosa que se mueve es algo que el producto hace (llega un mensaje, se presiona un botón,
// el banco confirma, una casilla se paga). Nada de rayos, confeti ni cintas de texto.
//   Agenda (12 «?») → su WhatsApp lleno de capturas → las capturas se vuelven un punto lima → En Corto
//   → la cámara sale del logo, que es el avatar del chat → baja por el chat a lo largo del día (9:00, 9:20, 13:40),
//     con acercamientos al botón, a la confirmación del banco y al «¡Ya cayó!»
//   → regresa a la agenda a las 19:00: las mismas 12 casillas se voltean a lima → todo el día se ve de lejos
//   → las casillas se juntan en un solo mensaje (el logo) → la cámara entra en él → cierre.
// El fondo cambia con el momento del día (oscuro → papel → lima → papel → oscuro → lima), siempre con tokens de la marca.
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Line, Cursor} from './kit';
import {Track, World, CamKey} from './kit/camera';
import {c01, DotToLogo, E, lerp, pr} from './kit/motion';
import {alpha, mixHex} from './kit/backgrounds';
import {Fly, Odometer, Slam, Squash, Stamp, shakeAt, wobble} from './kit/energy';
import {shot} from './copy';

loadFont({family: 'Bricolage Grotesque', url: staticFile('fonts/bricolage-grotesque-latin-700-normal.woff2'), weight: '700'});
loadFont({family: 'Bricolage Grotesque', url: staticFile('fonts/bricolage-grotesque-latin-800-normal.woff2'), weight: '800'});
loadFont({family: 'Geist Sans', url: staticFile('fonts/geist-sans-latin-400-normal.woff2'), weight: '400'});
loadFont({family: 'Geist Sans', url: staticFile('fonts/geist-sans-latin-500-normal.woff2'), weight: '500'});

// Tokens reales (brand.json, d2etpf7qe6whnq.cloudfront.net)
const C = {
  bg: '#0b0b0c', card: '#1a1a1d', card2: '#222226', ink: '#f4f4f0', ink2: '#9c9c96', ink3: '#85857f', accent: '#c8f135', accentInk: '#0a0a0a', line: '#26262a',
  wall: '#0b141a', bar: '#1f2c34', waIn: '#202c33', waOut: '#005c4b', waInk: '#e9edef', waMeta: '#8696a0', ok: '#25d366', no: '#ff6b5b', tick: '#53bdeb',
};
const PAPER = C.ink;
const DISPLAY = '"Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif';
const TEXT = '"Geist Sans", system-ui, sans-serif';
const BUBBLE = 'M9 4h14a7 7 0 0 1 7 7v7a7 7 0 0 1-7 7h-7.2L9.6 29.6c-.7.5-1.6 0-1.6-.8V25A7 7 0 0 1 2 18v-7a7 7 0 0 1 7-7Z';

const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return f / fps;
};

// ───────────── Fondo por momento del día (cambia durante los latigazos, donde el desenfoque lo esconde) ─────────────
const BGK: [number, string][] = [
  [0, C.bg], [7.55, C.bg], [7.6, PAPER], // bajo la tarjeta lima del giro
  [10.9, PAPER], [11.05, C.accent], // 9:20: el banco confirma
  [13.8, C.accent], [13.95, PAPER], // 13:40
  [16.5, PAPER], [16.65, C.bg], // 19:00
];
const bgAt = (t: number) => {
  if (t <= BGK[0][0]) return BGK[0][1];
  for (let i = 1; i < BGK.length; i++) if (t < BGK[i][0]) return mixHex(BGK[i - 1][1], BGK[i][1], E.arrive(c01((t - BGK[i - 1][0]) / (BGK[i][0] - BGK[i - 1][0]))));
  return BGK[BGK.length - 1][1];
};
const isLight = (t: number) => (t >= 7.6 && t < 16.55);
const onAccent = (t: number) => t >= 10.97 && t < 13.87;

// ───────────── El mundo (coordenadas en px del canvas) ─────────────
const GRID = {x: 100, y: 400, w: 288, h: 220, gap: 24};
const cell = (i: number) => [GRID.x + (i % 3) * (GRID.w + GRID.gap), GRID.y + Math.floor(i / 3) * (GRID.h + GRID.gap)] as const;
const A_MID: [number, number] = [556, 876];
const B = {x: 1300, y: 100, w: 912, h: 1200};
const CH = {x: 1300, y: 1500, w: 912, h: 2300};
const BTN: [number, number] = [1536, 2034]; // «Sí, mándalos»
const BANK: [number, number] = [CH.x + 34 + 230, 2478]; // fila CoDi
const YA: [number, number] = [1640, 2756]; // burbuja «¡Ya cayó!»
const SNAP: [number, number] = [1628, 3345]; // la captura de las 13:40
const AVATAR: [number, number] = [CH.x + 34 + 40, CH.y + 65];

const CAM: CamKey[] = [
  // Gancho: pegados a una casilla con «?», la cámara se aleja y revela que son 12.
  {t: 0, x: 556, y: 754, z: 2.5, r: -4},
  {t: 1.15, x: 556, y: 660, z: 1, r: 0, ease: 'settle'},
  {t: 2.55, x: 556, y: 680, z: 1.05, ease: 'drift'},
  // Tensión: latigazo al WhatsApp; las capturas se amontonan.
  {t: 2.95, x: 1756, y: 500, z: 1, ease: 'whip'},
  {t: 4.75, x: 1756, y: 600, z: 1.1, ease: 'drift'},
  // Giro: las capturas se vuelven un punto lima y la cámara entra en él.
  {t: 5.15, x: 1756, y: 760, z: 1.2, ease: 'cam'},
  {t: 5.6, x: 1756, y: 760, z: 10, ease: 'whip'},
  // (bajo la tarjeta lima) la cámara se pega al avatar de En Corto…
  {t: 7.6, x: AVATAR[0], y: AVATAR[1], z: 3.75, ease: 'cut'},
  // 9:00 …y sale: el logo era el avatar del chat. Luego se acerca al botón (primer plano del «sí»).
  {t: 8.5, x: 1756, y: 1870, z: 1, ease: 'cam'},
  {t: 9.15, x: BTN[0] + 60, y: BTN[1] + 20, z: 2.4, ease: 'cam'},
  {t: 9.85, x: BTN[0] + 60, y: BTN[1] + 20, z: 2.5, ease: 'drift'},
  {t: 10.55, x: 1756, y: 1990, z: 1.05, ease: 'cam'},
  // 9:20 latigazo al detalle: la fila CoDi, de muy cerca, cuando el banco confirma.
  {t: 11.2, x: BANK[0] + 150, y: BANK[1] - 30, z: 2.1, ease: 'whip'},
  {t: 11.95, x: BANK[0] + 150, y: BANK[1] - 30, z: 2.2, ease: 'drift'},
  // se abre para ver llegar el mensaje, y se acerca a él.
  {t: 12.35, x: 1756, y: 2650, z: 1, ease: 'cam'},
  {t: 12.95, x: YA[0] + 60, y: YA[1] - 40, z: 1.22, ease: 'cam'},
  {t: 13.7, x: YA[0] + 60, y: YA[1] - 40, z: 1.26, ease: 'drift'},
  // 13:40 sigue bajando por el día: una captura.
  {t: 14.1, x: 1756, y: 3290, z: 1, ease: 'whip'},
  {t: 15.0, x: 1756, y: 3300, z: 1.04, ease: 'drift'},
  {t: 16.2, x: 1720, y: 3320, z: 1.12, ease: 'drift'},
  // 19:00 latigazo de regreso a la agenda (callback del gancho).
  {t: 16.8, x: 556, y: 459, z: 0.9, ease: 'whip'},
  {t: 18.95, x: 556, y: 475, z: 0.94, ease: 'drift'},
  // Se ve el día entero: agenda, capturas y chat eran un solo mundo.
  {t: 19.85, x: 1156, y: 1930, z: 0.47, ease: 'cam'},
  {t: 20.2, x: 1156, y: 1930, z: 0.5, ease: 'drift'},
  // Las casillas se juntan en un mensaje: la cámara vuelve a él…
  {t: 21.2, x: 556, y: 850, z: 1.35, ease: 'cam'},
  {t: 21.55, x: 556, y: 850, z: 1.42, ease: 'drift'},
  // …y entra.
  {t: 22.0, x: 556, y: 850, z: 14, ease: 'whip'},
  {t: 25, x: 556, y: 850, z: 14},
];
// Solo dos golpes de cámara, ambos con causa: llega «¡Ya cayó!» y cae el sello sobre la captura.
const HITS = [{at: 12.62, amp: 7}, {at: 14.85, amp: 8}];

// Fondo de garabatos del chat (como el de la landing y WhatsApp).
const Doodle: React.FC<{id: string}> = ({id}) => (
  <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
    <defs>
      <pattern id={id} width={260} height={260} patternUnits="userSpaceOnUse">
        <g fill="none" stroke="rgba(233,237,239,.06)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 20v40M10 40h40" /><circle cx={130} cy={40} r={14} /><path d="M200 25l30 30M230 25l-30 30" />
          <path d="M20 130q20-20 40 0t40 0" /><path d="M150 110l12 24 26 4-19 18 5 26-24-12-24 12 5-26-19-18 26-4z" />
          <rect x={200} y={200} width={44} height={34} rx={6} /><path d="M60 200c0 16 20 30 20 30s20-14 20-30a20 20 0 0 0-40 0z" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${id})`} />
  </svg>
);

// ── Isla A: la agenda ──
const Tile: React.FC<{paid: boolean; q?: number}> = ({paid, q = 1}) => (
  <div style={{position: 'absolute', inset: 0, borderRadius: 26, background: paid ? C.accent : C.card, border: `2px solid ${paid ? C.accent : C.line}`, boxSizing: 'border-box', padding: 26, backfaceVisibility: 'hidden'}}>
    <div style={{width: 58, height: 58, borderRadius: 29, background: paid ? 'rgba(10,10,10,.14)' : C.card2}} />
    <div style={{marginTop: 22, height: 16, width: '70%', borderRadius: 8, background: paid ? 'rgba(10,10,10,.18)' : C.line}} />
    <div style={{marginTop: 12, height: 16, width: '45%', borderRadius: 8, background: paid ? 'rgba(10,10,10,.18)' : C.line}} />
    <div style={{position: 'absolute', right: 22, top: 22, width: 64, height: 64, borderRadius: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', background: paid ? C.accentInk : 'transparent', border: paid ? 'none' : `3px solid ${C.ink3}`, transform: `scale(${q})`}}>
      {paid ? (
        <svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke={C.accent} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      ) : (
        <span style={{fontFamily: DISPLAY, fontWeight: 800, fontSize: 44, color: C.ink2}}>?</span>
      )}
    </div>
  </div>
);
const PAID_AT = (i: number) => 17.0 + i * 0.095;
const Agenda: React.FC = () => {
  const t = useT();
  const go = pr(t, 20.2, 0.6, E.whip); // las casillas se juntan en un mensaje
  return (
    <>
      {Array.from({length: 12}).map((_, i) => {
        const [x, y] = cell(i);
        const paidP = i < 11 ? pr(t, PAID_AT(i), 0.32, E.arrive) : 0;
        const unpaid = paidP < 0.5;
        // el «?» late, una sola vez por casilla, mientras no se sabe
        const q = 1 + Math.max(0, Math.sin((t - 0.9 - i * 0.07) * 5)) * 0.1 * c01((t - 0.9) * 3) * (unpaid && t < 2.6 ? 1 : 0);
        const cx = lerp(x, A_MID[0] - GRID.w / 2, go), cy = lerp(y, A_MID[1] - GRID.h / 2, go);
        const sc = lerp(1, 0.12, go);
        return (
          <div key={i} style={{position: 'absolute', left: cx, top: cy, width: GRID.w, height: GRID.h, perspective: 900, opacity: go > 0.97 ? 0 : 1, transform: `scale(${sc})`}}>
            <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${paidP * 180}deg)`}}>
              <Tile paid={false} q={q} />
              <div style={{position: 'absolute', inset: 0, transform: 'rotateY(180deg)', backfaceVisibility: 'hidden'}}><Tile paid /></div>
            </div>
          </div>
        );
      })}
      <AgendaCount />
      <OneMessage />
    </>
  );
};
const AgendaCount: React.FC = () => {
  const t = useT();
  const v = Array.from({length: 11}).reduce<number>((s, _, i) => s + pr(t, PAID_AT(i) + 0.05, 0.16, E.arrive), 0);
  const o = pr(t, 16.75, 0.3) * (1 - pr(t, 19.4, 0.3, E.exit));
  return (
    <div style={{position: 'absolute', left: GRID.x, top: 170, display: 'flex', alignItems: 'flex-end', gap: 26, whiteSpace: 'nowrap', opacity: o}}>
      <Odometer value={v} size={220} color={C.accent} font={DISPLAY} />
      <span style={{fontFamily: DISPLAY, fontWeight: 700, fontSize: 110, color: C.ink2, letterSpacing: '-0.04em', marginBottom: 22}}>de 12</span>
    </div>
  );
};
const OneMessage: React.FC = () => {
  const t = useT();
  const b = pr(t, 20.7, 0.5, E.pop);
  const arrow = pr(t, 21.0, 0.35);
  if (t < 20.65) return null;
  return (
    <div style={{position: 'absolute', left: A_MID[0] - 300, top: A_MID[1] - 300, width: 600, height: 600, transform: `scale(${b})`}}>
      <Squash at={20.8} amount={0.12} origin="50% 80%">
        <svg width={600} height={600} viewBox="0 0 32 32">
          <path d={BUBBLE} fill={C.accent} />
          <path d="M10 14.5h11.5M17 10l4.5 4.5L17 19" fill="none" stroke={C.accentInk} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={30} strokeDashoffset={30 * (1 - arrow)} />
        </svg>
      </Squash>
    </div>
  );
};

// ── Isla B: el chat de capturas (tensión) ──
const Pic: React.FC<{w: number; h: number}> = ({w, h}) => (
  <div style={{width: w, height: h, borderRadius: 16, background: '#2a3942', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <svg width={Math.min(w, h) * 0.34} height={Math.min(w, h) * 0.34} viewBox="0 0 24 24" fill="none" stroke={C.waMeta} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></svg>
  </div>
);
// Las capturas llegan como mensajes, alternando lados, cada vez más rápido y amontonándose.
const PILE: [number, number, number, number, number][] = [
  [1580, 420, -3, 460, 300], [1940, 560, 3, 400, 280], [1610, 760, 2, 480, 320], [1920, 880, -4, 420, 300],
  [1690, 1000, -1, 500, 330], [1880, 1120, 4, 440, 290], [1640, 1180, -5, 460, 300],
];
const ChatHeader: React.FC<{name?: string; logo?: boolean}> = ({name, logo}) => (
  <div style={{position: 'relative', height: 130, background: C.bar, display: 'flex', alignItems: 'center', gap: 24, padding: '0 34px', fontFamily: TEXT}}>
    <div style={{width: 80, height: 80, borderRadius: 40, background: logo ? C.accent : C.card2, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
      {logo ? <Img src={staticFile('logo-dark.svg')} style={{width: 56, height: 56, borderRadius: 12}} /> : null}
    </div>
    {name ? (
      <div><div style={{fontSize: 44, fontWeight: 500, color: C.waInk}}>{name}</div><div style={{fontSize: 40, color: C.waMeta}}>en línea</div></div>
    ) : (
      <div><div style={{width: 260, height: 22, borderRadius: 11, background: C.waMeta, opacity: 0.6}} /><div style={{marginTop: 16, width: 160, height: 18, borderRadius: 9, background: C.waMeta, opacity: 0.35}} /></div>
    )}
  </div>
);
const Captures: React.FC = () => {
  const t = useT();
  const suck = pr(t, 4.8, 0.4, E.whip); // todo se va al punto
  const dot = pr(t, 5.0, 0.3, E.pop);
  const D: [number, number] = [1756, 760];
  return (
    <>
      <div style={{position: 'absolute', left: B.x, top: B.y, width: B.w, height: B.h, borderRadius: 36, background: C.wall, border: `3px solid ${C.bar}`, overflow: 'hidden'}}><Doodle id="dB" /><ChatHeader /></div>
      {PILE.map(([x, y, rot, w, h], i) => {
        const at = 2.95 + i * (0.32 - i * 0.025);
        const fx = lerp(x, D[0], suck), fy = lerp(y, D[1], suck);
        return (
          <Fly key={i} from={[x, y + 220]} to={[fx, fy]} at={at} dur={0.34} scaleFrom={0.85} stretch={0.004} ease="arrive" land={false}>
            <div style={{transform: `rotate(${rot * (1 - suck)}deg) scale(${1 - suck * 0.95})`, opacity: c01((t - at) * 6) * (1 - c01((suck - 0.8) * 5))}}>
              <div style={{background: C.waIn, borderRadius: 24, padding: 12}}><Pic w={w} h={h} /></div>
            </div>
          </Fly>
        );
      })}
      <div style={{position: 'absolute', left: D[0] - 26, top: D[1] - 26, width: 52, height: 52, borderRadius: 26, background: C.accent, transform: `scale(${dot})`}} />
    </>
  );
};

// ── Isla C: el chat con En Corto, que baja con las horas del día ──
const TimeChip: React.FC<{y: number; label: string; color: string; at: number}> = ({y, label, color, at}) => {
  const t = useT();
  const p = pr(t, at, 0.4, E.arrive);
  return (
    <div style={{position: 'absolute', left: CH.x, width: CH.w, top: y, display: 'flex', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * 20}px)`}}>
      <div style={{padding: '12px 30px', borderRadius: 18, background: C.bar, fontFamily: DISPLAY, fontWeight: 800, fontSize: 56, color, fontVariantNumeric: 'tabular-nums'}}>{label}</div>
    </div>
  );
};
const Btn: React.FC<{label: string; on?: number; press?: number}> = ({label, on = 0, press = 0}) => (
  <div style={{flex: 1, height: 104, borderRadius: 18, background: on > 0.5 ? C.accent : C.wall, color: on > 0.5 ? C.accentInk : C.waInk, fontFamily: TEXT, fontSize: 42, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - press * 0.06})`}}>{label}</div>
);
const Ticks: React.FC<{p?: number}> = ({p = 1}) => (
  <svg width={44} height={30} viewBox="0 0 22 15" fill="none" stroke={p > 0.5 ? C.tick : C.waMeta} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M1 8l4 4 8-10M9 11l1 1 8-10" /></svg>
);
const DayChat: React.FC = () => {
  const t = useT();
  const card = pr(t, 8.45, 0.5, E.arrive);
  const tap = pr(t, 9.45, 0.15);
  const press = Math.sin(c01((t - 9.38) / 0.2) * Math.PI);
  const read = pr(t, 10.45, 0.2);
  const bank = pr(t, 11.15, 0.45, E.arrive);
  const ok = pr(t, 11.65, 0.35, E.pop);
  const line = pr(t, 12.15, 0.3);
  const snapIn = pr(t, 14.15, 0.45, E.arrive);
  const crush = pr(t, 15.25, 0.5, E.exit);
  return (
    <>
      <div style={{position: 'absolute', left: CH.x, top: CH.y, width: CH.w, height: CH.h, borderRadius: 36, background: C.wall, border: `3px solid ${C.bar}`, overflow: 'hidden'}}><Doodle id="dC" /><ChatHeader name="En Corto" logo /></div>
      {/* 9:00 — tú lo pides, tú dices que sí */}
      <TimeChip y={1665} label="9:00" color={C.accent} at={8.3} />
      <div style={{position: 'absolute', left: CH.x + 34, top: 1750, width: 760, fontFamily: TEXT, opacity: card, transform: `translateY(${(1 - card) * 50}px)`}}>
        <div style={{background: C.waIn, borderRadius: 26, padding: 34}}>
          <div style={{fontFamily: DISPLAY, fontWeight: 800, fontSize: 88, color: C.waInk, lineHeight: 1}}>12 citas</div>
          <div style={{fontSize: 52, fontWeight: 500, color: C.accent, marginTop: 14}}>12 cobros CoDi</div>
          <div style={{display: 'flex', gap: 18, marginTop: 34}}>
            <Btn label="Sí, mándalos" on={tap} press={press} />
            <Btn label="Mejor no" />
          </div>
        </div>
      </div>
      <Fly from={[1990, 2275]} to={[1990, 2215]} at={10.05} dur={0.35} scaleFrom={0.9} stretch={0} ease="arrive" land={false}>
        <div style={{opacity: c01((t - 10.05) * 6), background: C.waOut, borderRadius: 24, padding: '24px 30px', fontFamily: TEXT, fontSize: 52, color: C.waInk, display: 'flex', alignItems: 'flex-end', gap: 16, whiteSpace: 'nowrap'}}>Sí, mándalos <Ticks p={read} /></div>
      </Fly>
      <Cursor path={[{at: 8.7, x: 1760, y: 2240}, {at: 9.38, x: BTN[0] - 10, y: BTN[1] - 6, click: true}, {at: 9.5, x: BTN[0] - 10, y: BTN[1] - 6}, {at: 10.3, x: 2150, y: 2380}]} color={C.ink} size={78} />

      {/* 9:20 — el banco confirma: ¡Ya cayó! */}
      <TimeChip y={2330} label="9:20" color={C.ok} at={11.0} />
      <div style={{position: 'absolute', left: CH.x + 34, top: 2410, display: 'flex', alignItems: 'center', gap: 28, padding: '30px 40px', borderRadius: 26, background: C.bar, fontFamily: TEXT, opacity: bank, transform: `translateY(${(1 - bank) * 30}px)`}}>
        <svg width={76} height={76} viewBox="0 0 24 24" fill="none" stroke={C.waInk} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" /></svg>
        <div style={{fontSize: 56, fontWeight: 500, color: C.waInk}}>CoDi</div>
        <div style={{width: 68, height: 68, borderRadius: 34, background: ok > 0.02 ? C.ok : 'transparent', border: ok > 0.02 ? 'none' : `4px solid ${C.waMeta}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${lerp(0.6, 1, ok)})`}}>
          <svg width={42} height={42} viewBox="0 0 24 24" fill="none" stroke={C.wall} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" style={{opacity: ok}}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </div>
      </div>
      <svg width={20} height={160} style={{position: 'absolute', left: CH.x + 110, top: 2550, overflow: 'visible'}}>
        <line x1={10} y1={0} x2={10} y2={150 * line} stroke={C.waMeta} strokeWidth={6} strokeLinecap="round" strokeDasharray="2 18" />
      </svg>
      <Fly from={[YA[0], YA[1] + 160]} to={YA} at={12.3} dur={0.32} scaleFrom={0.7} stretch={0.006} ease="arrive">
        <div style={{display: 'flex', alignItems: 'flex-end', gap: 22, whiteSpace: 'nowrap', opacity: c01((t - 12.3) * 8)}}>
          <div style={{width: 100, height: 100, borderRadius: 50, background: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Img src={staticFile('logo-dark.svg')} style={{width: 68, height: 68, borderRadius: 14}} /></div>
          <div style={{background: C.waIn, borderRadius: '36px 36px 36px 8px', padding: '44px 58px', fontFamily: DISPLAY, fontWeight: 800, fontSize: 150, color: C.accent, lineHeight: 1, letterSpacing: '-0.04em'}}>¡Ya cayó!</div>
        </div>
      </Fly>

      {/* 13:40 — una captura no es pago */}
      <TimeChip y={2930} label="13:40" color={C.tick} at={14.05} />
      <div style={{position: 'absolute', left: SNAP[0] - 300, top: SNAP[1] - 360, opacity: snapIn, transform: `translateY(${(1 - snapIn) * 80}px) scale(${1 - crush * 0.06})`, transformOrigin: '50% 100%'}}>
        <div style={{background: C.waIn, borderRadius: 26, padding: 14, position: 'relative', filter: `grayscale(${crush})`, opacity: 1 - crush * 0.5}}>
          <Pic w={572} h={692} />
        </div>
      </div>
      <div style={{position: 'absolute', left: SNAP[0] - 260, top: SNAP[1] - 260, width: 520, height: 520}}>
        <Stamp at={14.85} rot={-12}>
          <svg width={520} height={520} viewBox="0 0 520 520">
            <circle cx={260} cy={260} r={220} fill="none" stroke={C.no} strokeWidth={36} />
            <line x1={104} y1={104} x2={416} y2={416} stroke={C.no} strokeWidth={36} strokeLinecap="round" />
          </svg>
        </Stamp>
      </div>
    </>
  );
};

// ───────────── Capas de pantalla ─────────────
const Headline: React.FC<{id: string; hot?: string[]}> = ({id, hot = []}) => {
  const t = useT();
  const s = shot(id);
  if (t < s.from - 0.05 || t > s.from + s.dur + 0.1) return null;
  const light = isLight(s.from + 0.3);
  const lime = onAccent(s.from + 0.3);
  const fg = light ? C.accentInk : C.ink;
  const hotC = lime ? C.waOut : light ? '#5f7d00' : C.accent;
  return (
    <div style={{position: 'absolute', left: 84, right: 70, top: 240}}>
      <Slam text={s.text[0]} at={s.from + 0.1} out={s.from + s.dur - 0.3} size={112} weight={800} color={fg} accent={hotC} hot={hot} font={DISPLAY} />
    </div>
  );
};

/** Giro: la cámara entró al punto lima; el punto se vuelve En Corto. Al final se cierra sobre el avatar del chat. */
const TurnCard: React.FC = () => {
  const t = useT();
  const s = shot('s3');
  if (t < 5.3 || t > 8.2) return null;
  const open = pr(t, 5.32, 0.32, E.arrive);
  const close = pr(t, 7.55, 0.4, E.whip);
  const fade = pr(t, 7.95, 0.12);
  const r = lerp(lerp(0, 1500, open), 150, close);
  return (
    <AbsoluteFill style={{clipPath: `circle(${r}px at 540px 960px)`, background: C.accent, opacity: 1 - fade}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${lerp(1, 1.3, close)})`, transformOrigin: '540px 960px'}}>
        <DotToLogo src="logo-dark.svg" dotColor={C.accentInk} logoBg={C.accentInk} at={5.5} size={300} x={540} y={960} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1150, fontFamily: DISPLAY, opacity: 1 - close}}><Track text={s.text[0]} at={6.25} size={170} color={C.accentInk} weight={800} /></div>
      <div style={{position: 'absolute', left: 84, right: 84, top: 1370, textAlign: 'center', fontFamily: TEXT}}>
        <Line at={6.7} out={7.45} size={62} weight={500} color={C.accentInk}>{s.text[1]}</Line>
      </div>
    </AbsoluteFill>
  );
};

/** Cierre: la cámara entró en el mensaje lima; su color es la tarjeta final. */
const EndCard: React.FC = () => {
  const t = useT();
  const s = shot('s9');
  if (t < 21.7) return null;
  const open = pr(t, 21.72, 0.3, E.arrive);
  const btn = pr(t, 23.0, 0.45, E.arrive);
  const press = Math.sin(c01((t - 24.0) / 0.22) * Math.PI);
  return (
    <AbsoluteFill style={{clipPath: `circle(${open * 1500}px at 540px 960px)`, background: C.accent}}>
      <DotToLogo src="logo-dark.svg" dotColor={C.accentInk} logoBg={C.accentInk} at={21.8} size={320} x={540} y={700} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 920, fontFamily: DISPLAY}}><Track text={s.text[0]} at={22.45} size={180} color={C.accentInk} weight={800} /></div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1190, display: 'flex', justifyContent: 'center', opacity: btn, transform: `translateY(${(1 - btn) * 40}px) scale(${1 - press * 0.05})`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, height: 140, padding: '0 60px', borderRadius: 999, background: C.accentInk, color: C.accent, fontFamily: DISPLAY, fontWeight: 700, fontSize: 60}}>
          {s.text[1]}
          <svg width={54} height={54} viewBox="0 0 24 24" fill="none" stroke={C.accent} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
        </div>
      </div>
      <Cursor path={[{at: 23.3, x: 900, y: 1700}, {at: 24.0, x: 600, y: 1250, click: true}, {at: 24.2, x: 600, y: 1250}, {at: 25, x: 620, y: 1290}]} color={C.accentInk} size={90} />
    </AbsoluteFill>
  );
};

export const Film = () => {
  const t = useT();
  const sh = shakeAt(t, HITS);
  const bg = bgAt(t);
  return (
    <AbsoluteFill style={{background: bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px) rotate(${sh.r}deg)`}}>
        <World keys={CAM} grid={{color: isLight(t) ? 'rgba(10,10,10,.07)' : 'rgba(255,255,255,.06)', gap: 46}} maxBlur={24}>
          <Agenda />
          <Captures />
          <DayChat />
        </World>
      </AbsoluteFill>
      {/* velo del color del momento: la frase siempre se lee sobre el mundo */}
      <AbsoluteFill style={{background: `linear-gradient(180deg, ${bg} 0%, ${bg} 28.5%, ${alpha(bg, 0)} 31%)`, opacity: t < 21.7 ? 1 : 0}} />
      <Headline id="s1" hot={['¿Quién', 'ya', 'pagó?']} />
      <Headline id="s2" hot={['capturas.', 'banco.']} />
      <Headline id="s4" hot={['sí.']} />
      <Headline id="s5" hot={['¡Ya', 'cayó!']} />
      <Headline id="s6" hot={['no']} />
      <Headline id="s7" hot={['cayó.']} />
      <Headline id="s8" hot={['un', 'solo', 'mensaje.']} />
      <TurnCard />
      <EndCard />
    </AbsoluteFill>
  );
};
