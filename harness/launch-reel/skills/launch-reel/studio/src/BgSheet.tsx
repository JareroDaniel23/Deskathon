import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Background, Palette, presets} from './kit/backgrounds';

/** Hoja de muestras: todos los fondos generados desde una paleta (render con `remotion still`). */
export const BgSheet: React.FC<{palette: Palette}> = ({palette}) => {
  const set = presets(palette);
  const names = Object.keys(set);
  return (
    <AbsoluteFill style={{background: '#111', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, padding: 24}}>
      {names.map((n) => (
        <div key={n} style={{position: 'relative', borderRadius: 18, overflow: 'hidden', aspectRatio: '9 / 16'}}>
          <Background bg={set[n]} />
          <div style={{position: 'absolute', left: 20, bottom: 18, fontFamily: 'system-ui', fontSize: 40, fontWeight: 600, color: '#fff', mixBlendMode: 'difference'}}>{n}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
