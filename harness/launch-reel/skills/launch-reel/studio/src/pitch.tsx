// Piezas de un pitch por planos: cada plano es una Sequence con su propia entrada (corte, latigazo, iris, zoom…).
// El plano anterior sigue debajo 0.6 s para que la entrada del siguiente lo cubra en vez de dejar un hueco.
import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {Transit, EnterKind, Slam, shakeAt} from './kit/energy';
import {shot} from './copy';
import {TYPE, ZONE, SAFE, type TypeRole} from './kit/scale';

export const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return f / fps;
};

export const Shot: React.FC<{id: string; bg: string; enter?: EnterKind; at?: [number, number]; inDur?: number; last?: boolean; children: React.ReactNode}> = ({id, bg, enter = 'cut', at, inDur = 0.42, last, children}) => {
  const {fps} = useVideoConfig();
  const s = shot(id);
  return (
    <Sequence from={Math.round(s.from * fps)} durationInFrames={Math.round((s.dur + (last ? 0.2 : 0.6)) * fps)} layout="none">
      <Transit enter={enter} dur={99} at={at} inDur={inDur}>
        <AbsoluteFill style={{background: bg, overflow: 'hidden'}}>{children}</AbsoluteFill>
      </Transit>
    </Sequence>
  );
};

/** La frase del plano, grande. Sale de story.json (la única fuente del texto).
 *  Tamaño y peso salen del rol (kit/scale.ts): hero, display, title (por defecto) o headline.
 *  top: una zona ('top' | 'center' | 'bottom') o px. */
export const Say: React.FC<{id: string; i?: number; at?: number; top: number | keyof typeof ZONE; role?: TypeRole; size?: number; color: string; accent?: string; hot?: string[]; font: string; align?: 'left' | 'center'; weight?: number; pad?: number}> = ({id, i = 0, at = 0.1, top, role = 'title', size, color, accent, hot, font, align = 'center', weight, pad = SAFE.x}) => (
  <div style={{position: 'absolute', left: pad, right: pad, top: typeof top === 'number' ? top : ZONE[top]}}>
    <Slam text={shot(id).text[i]} at={at} size={size ?? TYPE[role][0]} weight={weight ?? TYPE[role][2]} color={color} accent={accent} hot={hot} font={font} align={align} stagger={0.06} />
  </div>
);

/** Golpe de cámara con causa (algo cae, algo se rompe). */
export const Hit: React.FC<{at: number; amp?: number; children: React.ReactNode}> = ({at, amp = 10, children}) => {
  const t = useT();
  const s = shakeAt(t, [{at, amp}]);
  return <AbsoluteFill style={{transform: `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg)`}}>{children}</AbsoluteFill>;
};
