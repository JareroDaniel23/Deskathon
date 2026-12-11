// Turno (producto de ejemplo) · camino «Un día con tu producto» · pitch de 18 s por planos.
// Problema (cortas y suena el teléfono, 7 perdidas) → Turno → el cliente escribe → un toque → la cita se aparta sola
// → la agenda se llena → 0 llamadas perdidas (regresa el número del gancho) → cierre.
// Transiciones con causa: el «7» se abre en iris hacia la marca; la hora tocada se transforma en la fila de la agenda.
import React from 'react';
import {Img, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Cursor} from './kit';
import {Track} from './kit/camera';
import {c01, DotToLogo, E, lerp, pr} from './kit/motion';
import {Morph, Odometer, Squash} from './kit/energy';
import {Hit, Say, Shot, useT} from './pitch';
import {shot} from './copy';

loadFont({family: 'Turno Display', url: staticFile('fonts/display.woff2'), weight: '400 800'});
loadFont({family: 'Turno Text', url: staticFile('fonts/text.woff2'), weight: '300 900'});

const C = {
  bg: '#12161f', card: '#1c2230', card2: '#262d3d', line: '#323b50', paper: '#f5f1ea', paper2: '#e8e1d4', paperLine: '#cfc5b3',
  ink: '#f5f1ea', mute: '#a7acb8', accent: '#ff7a45', accentInk: '#1a0d06', accentDeep: '#c94f1d', red: '#e5484d',
  wall: '#0b141a', bar: '#1f2c34', waIn: '#202c33', waOut: '#005c4b', waInk: '#e9edef', waMeta: '#8696a0',
};
const D = '"Turno Display", "Helvetica Neue", Arial, sans-serif';
const T = '"Turno Text", system-ui, sans-serif';

const PhoneIcon: React.FC<{c: string; s: number; rot?: number}> = ({c, s, rot = 0}) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={c} style={{transform: `rotate(${rot}deg)`}}><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" /></svg>
);

// Tijeras que cortan de verdad: las dos hojas giran sobre el mismo eje.
const Scissors: React.FC<{size: number; color: string}> = ({size, color}) => {
  const t = useT();
  const a = Math.abs(Math.sin(t * 8)) * 16;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round">
      <g transform={`rotate(${a} 12 12)`}><circle cx={6} cy={18} r={3} /><path d="M8.1 15.9 21 3" /></g>
      <g transform={`rotate(${-a} 12 12)`}><circle cx={6} cy={6} r={3} /><path d="M8.1 8.1 21 21" /></g>
    </svg>
  );
};

const Ringing: React.FC = () => {
  const t = useT();
  const shake = t < 1.25 ? Math.sin(t * 50) * 8 : 0;
  const pulse = (k: number) => c01((t * 1.6 + k) % 1);
  return (
    <>
      {[0, 0.5].map((k) => (
        <div key={k} style={{position: 'absolute', left: 540 - 300, top: 330, width: 600, height: 600, borderRadius: 300, border: '8px solid rgba(255,255,255,.5)', transform: `scale(${1 + pulse(k) * 0.55})`, opacity: 1 - pulse(k)}} />
      ))}
      <div style={{position: 'absolute', left: 540 - 300, top: 330, width: 600, height: 600, borderRadius: 300, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${shake}deg)`}}>
        <PhoneIcon c={C.red} s={330} />
      </div>
    </>
  );
};

const MISSED = ['9:02', '9:14', '9:31'];
const Missed: React.FC = () => {
  const t = useT();
  const v = 7 * pr(t, 0.15, 1.0, E.arrive);
  return (
    <>
      <div style={{position: 'absolute', left: 0, right: 0, top: 170, display: 'flex', justifyContent: 'center'}}>
        <Squash at={1.15} amount={0.1} origin="50% 100%"><Odometer value={v} digits={1} size={640} color={C.red} font={D} /></Squash>
      </div>
      {MISSED.map((h, i) => {
        const p = pr(t, 0.45 + i * 0.16, 0.4, E.arrive);
        return (
          <div key={h} style={{position: 'absolute', left: 90, right: 90, top: 1260 + i * 140, height: 116, display: 'flex', alignItems: 'center', gap: 24, borderBottom: `3px solid ${C.line}`, fontFamily: T, opacity: p, transform: `translateX(${(1 - p) * 200}px)`}}>
            <PhoneIcon c={C.red} s={54} rot={135} />
            <div style={{flex: 1, fontSize: 56, color: C.ink}}>Llamada perdida</div>
            <div style={{fontSize: 56, color: C.mute, fontVariantNumeric: 'tabular-nums'}}>{h}</div>
          </div>
        );
      })}
    </>
  );
};

const ChatCard: React.FC = () => {
  const t = useT();
  const q = pr(t, 0.2, 0.35);
  const a = pr(t, 0.85, 0.4);
  return (
    <div style={{position: 'absolute', left: 60, top: 120, width: 960, height: 1180, borderRadius: 56, background: C.wall, overflow: 'hidden', fontFamily: T}}>
      <div style={{height: 150, background: C.bar, display: 'flex', alignItems: 'center', gap: 24, padding: '0 40px'}}>
        <div style={{width: 96, height: 96, borderRadius: 48, background: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Img src={staticFile('logo.svg')} style={{width: 70, height: 70}} /></div>
        <div><div style={{fontSize: 56, fontWeight: 600, color: C.waInk}}>Barbería Don Beto</div><div style={{fontSize: 44, color: C.waMeta}}>responde con Turno</div></div>
      </div>
      <div style={{position: 'absolute', right: 40, top: 220, opacity: q, transform: `translateY(${(1 - q) * 60}px)`, background: C.waOut, borderRadius: '30px 30px 8px 30px', padding: '28px 36px', fontSize: 56, color: C.waInk}}>¿Tienes lugar mañana?</div>
      <div style={{position: 'absolute', left: 40, top: 430, width: 820, opacity: a, transform: `translateY(${(1 - a) * 60}px)`, background: C.waIn, borderRadius: '30px 30px 30px 8px', padding: 40}}>
        <div style={{fontSize: 56, color: C.waInk, fontWeight: 500, lineHeight: 1.15}}>¡Claro! Estas horas están libres:</div>
        <div style={{display: 'flex', gap: 24, marginTop: 40}}>
          {['11:30', '13:30', '17:30'].map((h, i) => {
            const c = pr(t, 1.05 + i * 0.1, 0.35, E.pop);
            return <div key={h} style={{flex: 1, height: 130, borderRadius: 24, background: C.wall, color: C.waInk, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: D, fontWeight: 800, fontSize: 56, transform: `scale(${c})`}}>{h}</div>;
          })}
        </div>
      </div>
    </div>
  );
};

const BigChip: React.FC = () => {
  const t = useT();
  const on = t > 0.6;
  const press = Math.sin(c01((t - 0.52) / 0.2) * Math.PI);
  return (
    <>
      <div style={{position: 'absolute', left: 540 - 340, top: 560, width: 680, height: 360}}>
        <Squash at={0.62} amount={0.16} origin="50% 50%">
          <div style={{width: 680, height: 360, borderRadius: 60, background: on ? C.accent : C.waIn, color: on ? C.accentInk : C.waInk, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: D, fontWeight: 800, fontSize: 200, letterSpacing: '-0.04em', transform: `scale(${1 - press * 0.07})`}}>11:30</div>
        </Squash>
      </div>
      <Cursor path={[{at: 0, x: 930, y: 1250}, {at: 0.52, x: 600, y: 760, click: true}, {at: 0.8, x: 600, y: 760}, {at: 1.6, x: 780, y: 1040}]} color="#fff" size={120} />
    </>
  );
};

// Fila de agenda. `on` 0→1 la voltea (se aplana y vuelve con la cita puesta).
const Row: React.FC<{y: number; h: string; name?: string; fill?: string; on?: number; o?: number; dy?: number; paper?: boolean; hgt?: number}> = ({y, h, name, fill, on = 0, o = 1, dy = 0, paper, hgt = 180}) => {
  const booked = !!name;
  const lit = on > 0.5;
  const empty = !booked && !lit;
  const fg = lit ? C.accentInk : paper ? C.accentInk : C.ink;
  return (
    <div style={{position: 'absolute', left: 70, top: y + dy, width: 940, height: hgt, borderRadius: 28, opacity: o, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 40, padding: '0 44px',
      background: lit ? C.accent : booked ? (paper ? C.paper2 : C.card2) : 'transparent', border: empty ? `4px dashed ${paper ? C.paperLine : C.line}` : 'none',
      transform: `scaleY(${Math.abs(Math.cos(on * Math.PI))})`}}>
      <div style={{width: 170, fontFamily: D, fontWeight: 800, fontSize: 56, color: fg, fontVariantNumeric: 'tabular-nums'}}>{h}</div>
      <div style={{fontFamily: T, fontSize: 56, fontWeight: lit || booked ? 600 : 400, color: empty ? (paper ? '#8a8172' : C.mute) : fg}}>{booked ? `${name} · Corte` : lit ? `${fill} · Corte` : 'Libre'}</div>
    </div>
  );
};

const H6 = ['9:00', '10:00', '11:30', '12:30', '13:30', '15:00'];
const rowY = (i: number) => 230 + i * 205;
const Aparta: React.FC = () => {
  const t = useT();
  const show = pr(t, 0.4, 0.45);
  const m = pr(t, 0, 0.5, E.whip);
  return (
    <>
      {H6.map((h, i) => (i === 2 ? null : <Row key={h} y={rowY(i)} h={h} name={i === 1 ? 'Ana' : i === 4 ? 'Luis' : undefined} o={show} dy={(1 - show) * (i < 2 ? -40 : 40)} paper />))}
      <Morph keys={[{t: 0, x: 540, y: 740, w: 680, h: 360, r: 60, bg: C.accent}, {t: 0.5, x: 540, y: rowY(2) + 90, w: 940, h: 180, r: 28, bg: C.accent, ease: 'snap'}]}>
        <div style={{display: 'flex', alignItems: 'center', height: '100%', paddingLeft: lerp(98, 44, m), gap: 40, color: C.accentInk, whiteSpace: 'nowrap'}}>
          <span style={{fontFamily: D, fontWeight: 800, fontSize: lerp(200, 64, m), letterSpacing: '-0.04em'}}>11:30</span>
          <span style={{fontFamily: T, fontWeight: 600, fontSize: 56, opacity: pr(t, 0.45, 0.3)}}>Beto · Corte</span>
        </div>
      </Morph>
    </>
  );
};

const H8 = ['9:00', '10:00', '11:30', '12:30', '13:30', '15:00', '16:00', '17:30'];
const BOOK: Record<number, string> = {1: 'Ana', 2: 'Beto', 6: 'Luis'};
const FILL: Record<number, string> = {0: 'Iván', 3: 'Memo', 4: 'Paco', 5: 'Rafa', 7: 'Toño'};
const FullDay: React.FC = () => {
  const t = useT();
  const at = (i: number) => 0.35 + Object.keys(FILL).indexOf(String(i)) * 0.14;
  const n = 3 + Object.keys(FILL).reduce((s, k) => s + pr(t, at(Number(k)) + 0.1, 0.15), 0);
  return (
    <>
      <div style={{position: 'absolute', left: 80, top: 120, display: 'flex', alignItems: 'flex-end', gap: 24}}>
        <Odometer value={n} digits={1} size={200} color={C.accent} font={D} />
        <div style={{position: 'relative', width: 700, height: 160}}><Say id="s8" top={10} pad={0} role="title" color={C.ink} font={D} align="left" /></div>
      </div>
      {H8.map((h, i) => (
        <Row key={h} y={380 + i * 180} hgt={160} h={h} name={i in BOOK ? BOOK[i] : undefined} fill={FILL[i]} on={i in FILL ? pr(t, at(i), 0.3, E.arrive) : 0} />
      ))}
    </>
  );
};

const EndCard: React.FC = () => {
  const t = useT();
  const s = shot('s10');
  const btn = pr(t, 1.0, 0.45, E.arrive);
  const press = Math.sin(c01((t - 1.75) / 0.22) * Math.PI);
  return (
    <>
      <DotToLogo src="logo.svg" dotColor={C.accentInk} logoBg={C.paper} at={0.1} size={300} x={540} y={640} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 860, fontFamily: D}}><Track text={s.text[0]} at={0.45} size={200} color={C.accentInk} weight={800} /></div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1170, display: 'flex', justifyContent: 'center', opacity: btn, transform: `translateY(${(1 - btn) * 40}px) scale(${1 - press * 0.05})`}}>
        <div style={{height: 150, padding: '0 70px', borderRadius: 999, background: C.accentInk, color: C.accent, display: 'flex', alignItems: 'center', fontFamily: D, fontWeight: 800, fontSize: 56}}>{s.text[1]}</div>
      </div>
      <Cursor path={[{at: 1.1, x: 920, y: 1700}, {at: 1.75, x: 640, y: 1250, click: true}, {at: 1.95, x: 640, y: 1250}, {at: 2.6, x: 680, y: 1300}]} color={C.accentInk} size={88} />
    </>
  );
};

export const Film = () => (
  <>
    <Shot id="s1" bg={C.bg}>
      <div style={{position: 'absolute', left: 540 - 290, top: 330}}><Scissors size={580} color={C.paper} /></div>
      <Say id="s1" top={1180} role="display" color={C.ink} font={D} />
    </Shot>
    <Shot id="s2" bg={C.red}>
      <Hit at={0.03} amp={16}>
        <Ringing />
        <Say id="s2" top={1150} role="display" color="#fff" font={D} />
      </Hit>
    </Shot>
    <Shot id="s3" bg={C.bg} enter="whipL">
      <Missed />
      <Say id="s3" top={860} role="title" color={C.ink} font={D} />
    </Shot>
    <Shot id="s4" bg={C.accent} enter="iris" at={[540, 490]}>
      <DotToLogo src="logo.svg" dotColor={C.accentInk} logoBg={C.paper} at={0.15} size={300} x={540} y={700} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 920, fontFamily: D}}><Track text={shot('s4').text[0]} at={0.55} size={200} color={C.accentInk} weight={800} /></div>
      <Say id="s4" i={1} at={0.95} top={1240} role="headline" weight={600} color={C.accentInk} font={T} />
    </Shot>
    <Shot id="s5" bg={C.paper} enter="zoomIn">
      <ChatCard />
      <Say id="s5" top={1390} role="title" color={C.accentInk} accent={C.accentDeep} hot={['Turno', 'contesta.']} font={D} />
    </Shot>
    <Shot id="s6" bg={C.wall}>
      <BigChip />
      <Say id="s6" top={1240} role="hero" color="#fff" font={D} />
    </Shot>
    <Shot id="s7" bg={C.paper}>
      <Aparta />
      <Say id="s7" top={1500} role="title" color={C.accentInk} accent={C.accentDeep} hot={['sola']} font={D} />
    </Shot>
    <Shot id="s8" bg={C.bg} enter="whipU">
      <FullDay />
    </Shot>
    <Shot id="s9" bg={C.bg}>
      <Hit at={0.08} amp={8}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 160, display: 'flex', justifyContent: 'center'}}>
          <Squash at={0.08} amount={0.18}><div style={{fontFamily: D, fontWeight: 800, fontSize: 820, lineHeight: 1, color: C.accent, letterSpacing: '-0.06em'}}>0</div></Squash>
        </div>
        <Say id="s9" top={1180} role="title" color={C.ink} font={D} />
      </Hit>
    </Shot>
    <Shot id="s10" bg={C.accent} enter="iris" last>
      <EndCard />
    </Shot>
  </>
);
