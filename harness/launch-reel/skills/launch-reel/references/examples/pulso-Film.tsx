// Pulso (producto de ejemplo) · camino «Del código al producto» · pitch de 18.6 s por planos.
// 3:12 a.m. → 502 → te enteras por un cliente → Pulso → una línea de código → esa línea se vuelve el monitor
// → 5 regiones revisan → se cae: aviso en 12 s → volvió → cierre.
// Transición con causa: el rectángulo de la línea de código se transforma en la tarjeta del monitor.
import React from 'react';
import {staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Cursor} from './kit';
import {Track} from './kit/camera';
import {c01, DotToLogo, E, lerp, pr} from './kit/motion';
import {Morph, Squash, Stamp} from './kit/energy';
import {Hit, Say, Shot, useT} from './pitch';
import {shot} from './copy';

loadFont({family: 'Pulso Text', url: staticFile('fonts/text.woff2'), weight: '100 900'});
loadFont({family: 'Pulso Mono', url: staticFile('fonts/mono.woff2'), weight: '100 800'});

const C = {
  deep: '#06060b', bg: '#0e0e16', editor: '#0b0b12', surface: '#191a27', line: '#2a2c40', ink: '#eef0ff', mute: '#9a9dbb',
  accent: '#8b93ff', on: '#0b0c1a', red: '#ff5a6e', redBg: '#2a0d14', green: '#3ddc97',
};
const S = '"Pulso Text", system-ui, sans-serif';
const M = '"Pulso Mono", ui-monospace, monospace';

const Clock: React.FC = () => {
  const t = useT();
  const blink = Math.floor(t * 2.4) % 2 === 0;
  const dot = t > 1.2 ? C.red : C.green;
  return (
    <>
      <div style={{position: 'absolute', left: 90, top: 140, display: 'flex', alignItems: 'center', gap: 22, fontFamily: M, fontSize: 44, color: C.mute}}>
        <div style={{width: 28, height: 28, borderRadius: 14, background: dot, transform: `scale(${t > 1.2 ? 1 + Math.abs(Math.sin(t * 10)) * 0.25 : 1})`}} />
        api.tuapp.com
      </div>
      <Say id="s1" top={700} size={190} weight={700} color={C.ink} font={M} pad={20} />
      <div style={{position: 'absolute', left: 540 - 22, top: 980, width: 44, height: 90, background: C.accent, opacity: blink ? 1 : 0}} />
    </>
  );
};

// 502 con fallas: copias desfasadas en rojo y violeta que tiemblan los primeros instantes.
const Error502: React.FC = () => {
  const t = useT();
  const g = t < 0.7 ? 1 : 0.15;
  const j = (k: number) => Math.sin(t * 73 + k * 11) * 18 * g;
  const style = (color: string, dx: number, dy: number, o = 1): React.CSSProperties => ({position: 'absolute', left: 0, right: 0, top: 240, textAlign: 'center', fontFamily: M, fontWeight: 800, fontSize: 470, lineHeight: 1, color, opacity: o, transform: `translate(${dx}px, ${dy}px)`, letterSpacing: '-0.06em'});
  return (
    <>
      <div style={style(C.accent, j(1), j(2) * 0.4, 0.7)}>502</div>
      <div style={style('#000', j(3), j(4) * 0.4, 0.5)}>502</div>
      <div style={style('#fff', 0, 0)}>502</div>
      {/* franjas de falla */}
      {[0, 1, 2].map((k) => (
        <div key={k} style={{position: 'absolute', left: 0, right: 0, top: 300 + k * 140 + j(k) * 2, height: 18, background: C.red, opacity: t < 0.7 ? 0.9 : 0, transform: `translateX(${j(k + 5) * 4}px)`}} />
      ))}
    </>
  );
};

const Notice: React.FC = () => {
  const t = useT();
  const p = pr(t, 0.25, 0.45, E.arrive);
  return (
    <>
      <div style={{position: 'absolute', left: 0, right: 0, top: 170, textAlign: 'center', fontFamily: S, fontWeight: 300, fontSize: 230, color: C.ink, letterSpacing: '-0.04em'}}>6:47</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 430, textAlign: 'center', fontFamily: S, fontSize: 48, color: C.mute}}>3 horas después</div>
      <div style={{position: 'absolute', left: 70, right: 70, top: 640, borderRadius: 44, background: 'rgba(238,240,255,.1)', padding: '36px 40px', fontFamily: S, transform: `translateY(${(1 - p) * -260}px)`, opacity: p}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 40, color: C.mute}}><span>WhatsApp · Cliente</span><span>ahora</span></div>
        <div style={{marginTop: 18, fontSize: 60, fontWeight: 500, color: C.ink, lineHeight: 1.15}}>¿Ya no funciona tu página? No me deja pagar</div>
      </div>
    </>
  );
};

const PulseLogo: React.FC = () => {
  const t = useT();
  const d = pr(t, 0.15, 0.6, E.arrive);
  return (
    <>
      <svg width={900} height={300} viewBox="0 0 300 100" style={{position: 'absolute', left: 90, top: 460}}>
        <path d="M0 50h90l20-40 40 80 20-40h130" fill="none" stroke={C.on} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={420} strokeDashoffset={420 * (1 - d)} />
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 860, fontFamily: S}}><Track text={shot('s4').text[0]} at={0.5} size={240} color={C.on} weight={800} /></div>
      <Say id="s4" i={1} at={0.9} top={1170} size={74} weight={600} color={C.on} font={S} />
    </>
  );
};

const CODE = 'pulso.watch("api.tuapp.com")';
const Editor: React.FC = () => {
  const t = useT();
  const n = Math.floor(CODE.length * c01((t - 0.3) / 1.1));
  const blink = Math.floor(t * 2.4) % 2 === 0 || n < CODE.length;
  const tok = (s: string) => {
    // resaltado simple: objeto, método, cadena
    const parts: [string, string][] = [];
    const i1 = s.indexOf('.'), i2 = s.indexOf('(');
    const a = s.slice(0, i1 < 0 ? s.length : i1);
    parts.push([a, C.ink]);
    if (i1 >= 0) parts.push([s.slice(i1, i2 < 0 ? s.length : i2), C.accent]);
    if (i2 >= 0) parts.push([s.slice(i2), C.green]);
    return parts;
  };
  return (
    <>
      <div style={{position: 'absolute', left: 60, right: 60, top: 300, fontFamily: M, fontSize: 46, lineHeight: '96px'}}>
        <div style={{display: 'flex', gap: 34, color: C.mute}}><span style={{opacity: 0.4}}>1</span><span>import {'{'} pulso {'}'} from "pulso"</span></div>
        <div style={{display: 'flex', gap: 34}}><span style={{color: C.mute, opacity: 0.4}}>2</span></div>
      </div>
      {/* la línea protagonista, grande */}
      <div style={{position: 'absolute', left: 60, right: 60, top: 760, height: 130, borderRadius: 18, background: 'rgba(139,147,255,.1)', display: 'flex', alignItems: 'center', padding: '0 30px', fontFamily: M, fontSize: 54, whiteSpace: 'nowrap'}}>
        <span style={{color: C.mute, opacity: 0.4, marginRight: 30, fontSize: 46}}>3</span>
        {tok(CODE.slice(0, n)).map(([s, c], i) => <span key={i} style={{color: c}}>{s}</span>)}
        <span style={{display: 'inline-block', width: 28, height: 66, background: C.accent, marginLeft: 4, opacity: blink ? 1 : 0}} />
      </div>
    </>
  );
};

const Spark: React.FC<{w: number; h: number; color: string; t: number; down?: number; up?: number}> = ({w, h, color, t, down = 1e9, up = 1e9}) => {
  const pts: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const x = (i / 60) * w;
    const tt = t - (60 - i) * 0.03;
    const isDown = tt > down && tt < up;
    const y = isDown ? h - 8 : h * 0.35 + Math.sin(tt * 9 + i) * h * 0.12 + (i % 7 === 0 ? -h * 0.18 : 0);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return <svg width={w} height={h} style={{display: 'block'}}><polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" /></svg>;
};

const Monitor: React.FC = () => {
  const t = useT();
  const m = pr(t, 0, 0.5, E.whip);
  const inner = pr(t, 0.4, 0.4);
  return (
    <>
      <Morph keys={[{t: 0, x: 540, y: 825, w: 960, h: 130, r: 18, bg: '#1d1f33'}, {t: 0.5, x: 540, y: 720, w: 960, h: 760, r: 48, bg: C.surface, ease: 'snap'}]}>
        <div style={{padding: '50px 54px', opacity: inner, fontFamily: S}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 20, fontFamily: M, fontSize: 46, color: C.mute}}>
            <div style={{width: 26, height: 26, borderRadius: 13, background: C.green}} />api.tuapp.com
          </div>
          <div style={{marginTop: 30, fontWeight: 800, fontSize: 230, color: C.ink, letterSpacing: '-0.05em', lineHeight: 1}}>99.98<span style={{fontSize: 120, color: C.mute}}>%</span></div>
          <div style={{marginTop: 50}}><Spark w={850} h={220} color={C.accent} t={t} /></div>
        </div>
      </Morph>
      <div style={{position: 'absolute', left: 60, top: 300 - lerp(0, 40, m), fontFamily: M, fontSize: 46, color: C.mute, opacity: 1 - m}}>import {'{'} pulso {'}'} from "pulso"</div>
    </>
  );
};

const REG = ['MEX', 'USA', 'BRA', 'ESP', 'JPN'];
const Regions: React.FC = () => {
  const t = useT();
  const cx = 540, cy = 740, R = 360;
  return (
    <>
      <svg width={1080} height={1500} style={{position: 'absolute', left: 0, top: 0}}>
        {REG.map((_, i) => {
          const a = -Math.PI / 2 + (i / REG.length) * Math.PI * 2;
          const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
          const d = pr(t, 0.1 + i * 0.08, 0.35);
          return <line key={i} x1={cx} y1={cy} x2={lerp(cx, x, d)} y2={lerp(cy, y, d)} stroke={C.line} strokeWidth={6} strokeDasharray="4 18" strokeLinecap="round" />;
        })}
      </svg>
      {REG.map((r, i) => {
        const a = -Math.PI / 2 + (i / REG.length) * Math.PI * 2;
        const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        const ping = ((t - 0.5 - i * 0.07) % 0.9) / 0.9;
        const px = lerp(cx, x, c01(ping)), py = lerp(cy, y, c01(ping));
        const ok = pr(t, 0.6 + i * 0.12, 0.3, E.pop);
        return (
          <React.Fragment key={r}>
            {t > 0.5 ? <div style={{position: 'absolute', left: px - 12, top: py - 12, width: 24, height: 24, borderRadius: 12, background: C.accent}} /> : null}
            <div style={{position: 'absolute', left: x - 90, top: y - 90, width: 180, height: 180, borderRadius: 90, background: C.surface, border: `5px solid ${ok > 0.5 ? C.green : C.line}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: M, fontSize: 42, color: C.ink}}>
              {r}
              <svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" style={{transform: `scale(${ok})`}}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </div>
          </React.Fragment>
        );
      })}
      <div style={{position: 'absolute', left: cx - 70, top: cy - 70, width: 140, height: 140, borderRadius: 34, background: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <svg width={100} height={100} viewBox="0 0 24 24" fill="none" stroke={C.on} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l2.5-6 5 12 2.5-6h4" /></svg>
      </div>
    </>
  );
};

const Alert: React.FC = () => {
  const t = useT();
  return (
    <>
      <div style={{position: 'absolute', left: 70, right: 70, top: 300}}>
        <Stamp at={0.08} rot={-4}>
          <div style={{borderRadius: 48, background: C.red, padding: '48px 54px', fontFamily: S, color: '#fff'}}>
            <div style={{fontFamily: M, fontSize: 46, opacity: 0.85}}>api.tuapp.com</div>
            <div style={{marginTop: 14, fontWeight: 800, fontSize: 150, letterSpacing: '-0.04em', lineHeight: 1}}>Caído</div>
            <div style={{marginTop: 24, display: 'flex', alignItems: 'baseline', gap: 18}}>
              <span style={{fontFamily: M, fontWeight: 800, fontSize: 120}}>hace 12 s</span>
            </div>
          </div>
        </Stamp>
      </div>
      <div style={{position: 'absolute', left: 90, right: 90, top: 880, display: 'flex', gap: 20, fontFamily: M, fontSize: 40, color: C.mute, opacity: pr(t, 0.5, 0.3)}}>
        <span style={{color: C.red}}>●</span> 3 de 5 regiones sin respuesta
      </div>
    </>
  );
};

const Back: React.FC = () => {
  const t = useT();
  const chip = pr(t, 0.75, 0.35, E.pop);
  return (
    <>
      <div style={{position: 'absolute', left: 60, top: 300, width: 960, height: 520, borderRadius: 48, background: C.surface, padding: 54, boxSizing: 'border-box'}}>
        <div style={{fontFamily: M, fontSize: 46, color: C.mute}}>api.tuapp.com</div>
        <div style={{marginTop: 50}}><Spark w={850} h={300} color={t > 0.55 ? C.green : C.red} t={t + 2} down={1} up={2.55} /></div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', justifyContent: 'center', transform: `scale(${chip})`}}>
        <div style={{borderRadius: 999, background: C.green, color: C.on, padding: '26px 50px', fontFamily: S, fontWeight: 700, fontSize: 60}}>Volvió · caído 4 min</div>
      </div>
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
      <DotToLogo src="logo.svg" dotColor={C.on} logoBg={C.ink} at={0.1} size={300} x={540} y={640} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 860, fontFamily: S}}><Track text={s.text[0]} at={0.45} size={220} color={C.on} weight={800} /></div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1170, display: 'flex', justifyContent: 'center', opacity: btn, transform: `translateY(${(1 - btn) * 40}px) scale(${1 - press * 0.05})`}}>
        <div style={{height: 150, padding: '0 70px', borderRadius: 999, background: C.on, color: C.accent, display: 'flex', alignItems: 'center', fontFamily: S, fontWeight: 700, fontSize: 64}}>{s.text[1]}</div>
      </div>
      <Cursor path={[{at: 1.1, x: 920, y: 1700}, {at: 1.75, x: 640, y: 1250, click: true}, {at: 1.95, x: 640, y: 1250}, {at: 2.6, x: 680, y: 1300}]} color={C.on} size={96} />
    </>
  );
};

export const Film = () => (
  <>
    <Shot id="s1" bg={C.deep}><Clock /></Shot>
    <Shot id="s2" bg={C.redBg}>
      <Hit at={0.02} amp={18}>
        <Error502 />
        <Say id="s2" top={1150} size={140} color="#fff" font={S} />
      </Hit>
    </Shot>
    <Shot id="s3" bg={C.bg} enter="whipD">
      <Notice />
      <Say id="s3" top={1300} size={120} color={C.ink} accent={C.red} hot={['cliente.']} font={S} />
    </Shot>
    <Shot id="s4" bg={C.accent} enter="wipe"><PulseLogo /></Shot>
    <Shot id="s5" bg={C.editor} enter="zoomIn">
      <Editor />
      <Say id="s5" top={1250} size={130} color={C.ink} accent={C.accent} hot={['línea']} font={S} />
    </Shot>
    <Shot id="s6" bg={C.editor}>
      <Monitor />
      <Say id="s6" top={1360} size={120} color={C.ink} accent={C.accent} hot={['monitor.']} font={S} />
    </Shot>
    <Shot id="s7" bg={C.deep} enter="whipL">
      <Regions />
      <Say id="s7" top={1330} size={116} color={C.ink} font={S} />
    </Shot>
    <Shot id="s8" bg={C.redBg}>
      <Hit at={0.1} amp={14}>
        <Alert />
        <Say id="s8" top={1180} size={120} color="#fff" accent={C.red} hot={['12', 's.']} font={S} />
      </Hit>
    </Shot>
    <Shot id="s9" bg={C.bg} enter="flip">
      <Back />
      <Say id="s9" top={1200} size={120} color={C.ink} accent={C.green} hot={['vuelve,']} font={S} />
    </Shot>
    <Shot id="s10" bg={C.accent} enter="iris" last><EndCard /></Shot>
  </>
);
