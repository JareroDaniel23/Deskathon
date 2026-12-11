// Lote (producto de ejemplo) · camino «Hecho en público» · pitch de 17 s por planos.
// Empezó en una hoja (primer commit) → 133 commits → 27 días → una función nueva cada semana
// → escaneas → ya sabes qué falta → pides en un toque → hoy lo lanzamos → cierre.
// Transición con causa: la hoja del cuaderno se voltea y del otro lado está la app.
import React from 'react';
import {staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Cursor} from './kit';
import {Track} from './kit/camera';
import {c01, DotToLogo, E, lerp, pr} from './kit/motion';
import {Jelly, Odometer, Squash, Stamp} from './kit/energy';
import {Hit, Say, Shot, useT} from './pitch';
import {shot} from './copy';

loadFont({family: 'Lote Display', url: staticFile('fonts/display.woff2'), weight: '700'});
loadFont({family: 'Lote Text', url: staticFile('fonts/text.woff2'), weight: '400'});
loadFont({family: 'Lote UI', url: staticFile('fonts/figtree.woff2'), weight: '300 900'});
loadFont({family: 'Lote Mono', url: staticFile('fonts/mono.woff2'), weight: '100 800'});

const C = {
  paper: '#f4f1e8', sheet: '#fbf9f2', paper2: '#e7e2d3', ink: '#1d2a22', mute: '#5f6b62', line: '#d3ccb9', rule: '#c9d7e6', margin: '#e3a59a',
  green: '#1f7a52', greenDeep: '#145a3b', greenSoft: '#cfe5d8', red: '#c8432f', amber: '#d99a1e',
};
const D = '"Lote Display", "Helvetica Neue", Arial, sans-serif';
const U = '"Lote UI", system-ui, sans-serif';
const M = '"Lote Mono", ui-monospace, monospace';

const ITEMS: [string, string][] = [['Refrescos', '4'], ['Galletas', '12'], ['Jabón', '2'], ['Tortillas', '?']];
// Página de cuaderno con la lista escrita a mano (se escribe renglón por renglón).
const Notebook: React.FC<{write?: boolean}> = ({write = true}) => {
  const t = useT();
  return (
    <div style={{position: 'absolute', left: 90, top: 170, width: 900, height: 1000, borderRadius: 14, background: C.sheet, boxShadow: '0 30px 60px rgba(29,42,34,.12)', overflow: 'hidden', transform: 'rotate(-2.5deg)'}}>
      {Array.from({length: 11}).map((_, i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, top: 160 + i * 84, height: 3, background: C.rule}} />)}
      <div style={{position: 'absolute', left: 120, top: 0, bottom: 0, width: 4, background: C.margin}} />
      <div style={{position: 'absolute', left: 160, top: 70, fontFamily: U, fontWeight: 700, fontSize: 64, color: C.ink, fontStyle: 'italic'}}>Inventario</div>
      {ITEMS.map(([n, q], i) => {
        const p = write ? c01((t - 0.2 - i * 0.28) / 0.35) : 1;
        return (
          <div key={n} style={{position: 'absolute', left: 160, right: 70, top: 178 + (i + 1) * 168 - 120, display: 'flex', justifyContent: 'space-between', fontFamily: U, fontStyle: 'italic', fontSize: 66, color: '#2b3f8c', width: `${p * 100}%`, overflow: 'hidden', whiteSpace: 'nowrap'}}>
            <span>{n}</span><span>{q}</span>
          </div>
        );
      })}
    </div>
  );
};

const FirstCommit: React.FC = () => {
  const t = useT();
  const p = pr(t, 1.0, 0.4, E.pop);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top: 1200, display: 'flex', justifyContent: 'center', transform: `scale(${p})`}}>
      <div style={{borderRadius: 18, background: C.ink, color: C.paper, padding: '22px 34px', fontFamily: M, fontSize: 40, lineHeight: 1.35, textAlign: 'center'}}>
        <span style={{color: '#8fd3ae'}}>14 nov · primer commit</span><br />chore: lista de productos en una hoja
      </div>
    </div>
  );
};

const Commits: React.FC = () => {
  const t = useT();
  const v = 133 * pr(t, 0.1, 1.15, E.arrive);
  return (
    <>
      <div style={{position: 'absolute', left: 0, right: 0, top: 380, display: 'flex', justifyContent: 'center'}}>
        <Squash at={1.25} amount={0.08}><Odometer value={v} digits={3} size={400} color={C.paper} font={D} weight={700} /></Squash>
      </div>
      {/* rastro de commits que pasan */}
      {Array.from({length: 9}).map((_, i) => {
        const y = 1400 + ((i * 130 - t * 900) % 1170 + 1170) % 1170 - 300;
        return <div key={i} style={{position: 'absolute', left: 120 + (i % 3) * 20, right: 120, top: y, fontFamily: M, fontSize: 40, color: 'rgba(244,241,232,.35)', whiteSpace: 'nowrap'}}>{['feat', 'fix', 'chore'][i % 3]}: {['escáner más rápido', 'conteo con decimales', 'ajusta colores', 'avisos por WhatsApp', 'lista por proveedor', 'exporta a Excel', 'modo sin internet', 'corrige el total', 'botón Pedir más'][i]}</div>;
      })}
    </>
  );
};

const Days: React.FC = () => {
  const t = useT();
  const lvl = [2, 1, 3, 0, 2, 3, 1, 1, 2, 3, 3, 0, 2, 1, 3, 2, 1, 2, 3, 0, 2, 3, 3, 2, 1, 3, 3];
  const cols = ['#e3ddcd', C.greenSoft, '#7fbf9c', C.green];
  const v = 27 * pr(t, 0.1, 1.0, E.arrive);
  return (
    <>
      <div style={{position: 'absolute', left: 105, top: 230, display: 'grid', gridTemplateColumns: 'repeat(7, 110px)', gap: 16}}>
        {lvl.map((l, i) => {
          const p = pr(t, 0.1 + i * 0.035, 0.25, E.pop);
          return <div key={i} style={{width: 110, height: 110, borderRadius: 22, background: p > 0.4 ? cols[l] : '#e3ddcd', transform: `scale(${lerp(0.6, 1, p)})`}} />;
        })}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 30}}>
        <Odometer value={v} digits={2} size={300} color={C.green} font={D} weight={700} />
        <div style={{position: 'relative', width: 420, height: 230}}><Say id="s3" top={20} pad={0} size={190} weight={700} color={C.ink} font={D} align="left" /></div>
      </div>
    </>
  );
};

const MILES: [string, string][] = [['21 nov', 'feat: escanear con la cámara'], ['29 nov', 'feat: avisos de lo que falta'], ['6 dic', 'feat: pedir al proveedor']];
const Timeline: React.FC = () => {
  const t = useT();
  const line = pr(t, 0.05, 1.3, E.drift);
  return (
    <>
      <div style={{position: 'absolute', left: 150, top: 230, width: 8, height: 1050 * line, borderRadius: 4, background: C.green}} />
      {MILES.map(([d, m], i) => {
        const at = 0.25 + i * 0.4;
        const p = pr(t, at, 0.4, E.pop);
        const y = 270 + i * 360;
        return (
          <React.Fragment key={d}>
            <div style={{position: 'absolute', left: 154 - 34, top: y - 34 + 60, width: 68, height: 68, borderRadius: 34, background: C.green, border: `10px solid ${C.paper2}`, boxSizing: 'border-box', transform: `scale(${p})`}} />
            <div style={{position: 'absolute', left: 230, right: 60, top: y, opacity: c01(p * 2), transform: `translateX(${(1 - p) * 80}px)`}}>
              <div style={{fontFamily: D, fontWeight: 700, fontSize: 80, color: C.ink}}>{d}</div>
              <div style={{marginTop: 8, fontFamily: M, fontSize: 40, color: C.greenDeep}}>{m}</div>
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

const Barcode: React.FC<{w: number; h: number}> = ({w, h}) => {
  const bars = [3, 1, 2, 1, 1, 3, 2, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 1, 3];
  const unit = w / bars.reduce((a, b) => a + b + 1, 0);
  let x = 0;
  return (
    <svg width={w} height={h}>
      {bars.map((b, i) => { const r = <rect key={i} x={x} y={0} width={b * unit} height={h} fill={C.ink} />; x += (b + 1) * unit; return r; })}
    </svg>
  );
};

// Del otro lado de la hoja: la app escaneando.
const Scan: React.FC = () => {
  const t = useT();
  const sweep = c01((t - 0.2) / 0.7);
  const found = pr(t, 0.95, 0.35, E.pop);
  return (
    <div style={{position: 'absolute', left: 140, top: 140, width: 800, height: 1220, borderRadius: 90, background: C.ink, padding: 24, boxSizing: 'border-box'}}>
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 68, background: '#2a3a31', overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 110, top: 300, width: 532, height: 360, borderRadius: 20, background: '#f7f4ec', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Barcode w={440} h={250} /></div>
        {/* marco de escaneo */}
        {[[80, 270, 0], [662, 270, 90], [662, 690, 180], [80, 690, 270]].map(([x, y, r], i) => (
          <div key={i} style={{position: 'absolute', left: x - 10, top: y - 10, width: 80, height: 80, borderTop: `10px solid ${C.paper}`, borderLeft: `10px solid ${C.paper}`, borderRadius: '24px 0 0 0', transform: `rotate(${r}deg)`, transformOrigin: '10px 10px'}} />
        ))}
        <div style={{position: 'absolute', left: 90, right: 90, top: lerp(290, 670, sweep), height: 8, borderRadius: 4, background: C.red, opacity: found > 0.1 ? 0 : 1}} />
        <div style={{position: 'absolute', left: 50, right: 50, bottom: 70, borderRadius: 40, background: C.paper, padding: '34px 40px', fontFamily: U, transform: `translateY(${(1 - found) * 300}px)`}}>
          <div style={{fontSize: 42, color: C.mute}}>Encontrado</div>
          <div style={{marginTop: 6, fontWeight: 800, fontSize: 70, color: C.ink}}>Refrescos 600 ml</div>
        </div>
      </div>
    </div>
  );
};

const Stock: React.FC = () => {
  const t = useT();
  const level = lerp(1, 0.17, pr(t, 0.15, 0.9, E.arrive));
  const warn = pr(t, 0.95, 0.35, E.pop);
  const n = Math.round(lerp(24, 4, pr(t, 0.15, 0.9, E.arrive)));
  return (
    <>
      <div style={{position: 'absolute', left: 70, right: 70, top: 260, borderRadius: 56, background: C.sheet, padding: 60, boxShadow: '0 30px 60px rgba(29,42,34,.1)', fontFamily: U}}>
        <div style={{fontWeight: 800, fontSize: 96, color: C.ink}}>Refrescos</div>
        <div style={{marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 20}}>
          <span style={{fontFamily: D, fontWeight: 700, fontSize: 200, color: level < 0.3 ? C.red : C.ink, fontVariantNumeric: 'tabular-nums', lineHeight: 1}}>{n}</span>
          <span style={{fontSize: 60, color: C.mute}}>quedan</span>
        </div>
        <div style={{marginTop: 40, height: 44, borderRadius: 22, background: C.paper2, overflow: 'hidden'}}>
          <div style={{width: `${level * 100}%`, height: '100%', borderRadius: 22, background: level < 0.3 ? C.red : C.green}} />
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 930, display: 'flex', justifyContent: 'center', transform: `scale(${warn})`}}>
        <Jelly at={1.0} amount={6}>
          <div style={{borderRadius: 999, background: C.amber, color: C.ink, padding: '26px 50px', fontFamily: U, fontWeight: 800, fontSize: 60}}>Se están acabando</div>
        </Jelly>
      </div>
    </>
  );
};

const Order: React.FC = () => {
  const t = useT();
  const press = Math.sin(c01((t - 0.55) / 0.2) * Math.PI);
  const done = pr(t, 0.75, 0.35, E.pop);
  return (
    <>
      <div style={{position: 'absolute', left: 140, right: 140, top: 520, height: 230}}>
        <Squash at={0.7} amount={0.12} origin="50% 50%">
          <div style={{height: 230, borderRadius: 999, background: done > 0.5 ? C.paper : C.paper, color: C.green, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 30, fontFamily: D, fontWeight: 700, fontSize: 104, transform: `scale(${1 - press * 0.06})`}}>
            {done > 0.5 ? (
              <svg width={110} height={110} viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{transform: `scale(${done})`}}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            ) : null}
            {done > 0.5 ? 'Pedido' : 'Pedir más'}
          </div>
        </Squash>
      </div>
      <Cursor path={[{at: 0, x: 900, y: 1300}, {at: 0.55, x: 600, y: 650, click: true}, {at: 0.8, x: 600, y: 650}, {at: 1.6, x: 760, y: 900}]} color={C.ink} size={120} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontFamily: U, fontSize: 52, color: C.greenSoft, opacity: done}}>Le llegó a tu proveedor por WhatsApp</div>
    </>
  );
};

const EndCard: React.FC = () => {
  const t = useT();
  const s = shot('s9');
  const btn = pr(t, 1.0, 0.45, E.arrive);
  const press = Math.sin(c01((t - 1.75) / 0.22) * Math.PI);
  return (
    <>
      <DotToLogo src="logo.svg" dotColor={C.paper} logoBg={C.ink} at={0.1} size={300} x={540} y={640} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 860, fontFamily: D}}><Track text={s.text[0]} at={0.45} size={230} color={C.paper} weight={700} /></div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1170, display: 'flex', justifyContent: 'center', opacity: btn, transform: `translateY(${(1 - btn) * 40}px) scale(${1 - press * 0.05})`}}>
        <div style={{height: 150, padding: '0 70px', borderRadius: 999, background: C.paper, color: C.green, display: 'flex', alignItems: 'center', fontFamily: D, fontWeight: 700, fontSize: 64}}>{s.text[1]}</div>
      </div>
      <Cursor path={[{at: 1.1, x: 920, y: 1700}, {at: 1.75, x: 640, y: 1250, click: true}, {at: 1.95, x: 640, y: 1250}, {at: 2.6, x: 680, y: 1300}]} color={C.ink} size={96} />
    </>
  );
};

export const Film = () => (
  <>
    <Shot id="s1" bg={C.paper}>
      <Notebook />
      <FirstCommit />
      <Say id="s1" top={1470} size={130} weight={700} color={C.ink} accent={C.green} hot={['hoja.']} font={D} />
    </Shot>
    <Shot id="s2" bg={C.green} enter="whipU">
      <Commits />
      <Say id="s2" top={850} size={170} weight={700} color={C.paper} font={D} />
    </Shot>
    <Shot id="s3" bg={C.paper}><Days /></Shot>
    <Shot id="s4" bg={C.paper2} enter="whipL">
      <Timeline />
      <Say id="s4" top={1440} size={110} weight={700} color={C.ink} accent={C.green} hot={['nuevo.']} font={D} />
    </Shot>
    <Shot id="s5" bg={C.paper} enter="flip">
      <Scan />
      <Say id="s5" top={1460} size={170} weight={700} color={C.ink} font={D} />
    </Shot>
    <Shot id="s6" bg={C.paper}>
      <Stock />
      <Say id="s6" top={1250} size={120} weight={700} color={C.ink} accent={C.red} hot={['falta.']} font={D} />
    </Shot>
    <Shot id="s7" bg={C.green} enter="wipe">
      <Order />
      <Say id="s7" top={1200} size={130} weight={700} color={C.paper} font={D} />
    </Shot>
    <Shot id="s8" bg={C.paper}>
      <Hit at={0.55} amp={9}>
        <Say id="s8" top={420} size={210} weight={700} color={C.ink} accent={C.green} hot={['lanzamos.']} font={D} align="left" />
        <div style={{position: 'absolute', left: 560, top: 1080, width: 400, height: 400}}>
          <Stamp at={0.5} rot={-12}>
            <div style={{width: 400, height: 400, borderRadius: 200, border: `18px solid ${C.green}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: D, fontWeight: 700, fontSize: 140, color: C.green}}>v1.0</div>
          </Stamp>
        </div>
      </Hit>
    </Shot>
    <Shot id="s9" bg={C.green} enter="iris" last><EndCard /></Shot>
  </>
);
