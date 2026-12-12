// Sonido del video: la voz en off (public/vo.mp3, la genera el estudio con ElevenLabs) y efectos con causa.
// Los efectos salen del paquete del estudio: `node scripts/sfx.mjs pick <p> <rol>` los copia a public/sfx/.
import React from 'react';
import {Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import story from '../story.json';

/** La narración completa, en su lugar. Va una sola vez, en la raíz de Film (fuera de los <Shot>). */
export const Voice: React.FC<{volume?: number}> = ({volume = 1}) => {
  const file = (story as any).voice?.file;
  return file ? <Audio src={staticFile(file)} volume={volume} /> : null;
};

/** Un efecto en el segundo `at` (relativo a donde esté: dentro de un <Shot>, el segundo del plano).
 *  `peak` (ms, de `sfx.mjs`) adelanta el sonido para que su golpe caiga justo en `at`.
 *  Los efectos vienen a -20 LUFS y la voz a -16: debajo de 0.5 casi no se oyen. */
export const Sfx: React.FC<{id: string; at: number; peak?: number; volume?: number}> = ({id, at, peak = 0, volume = 0.8}) => {
  const {fps} = useVideoConfig();
  const from = Math.max(0, Math.round((at - peak / 1000) * fps));
  return (
    <Sequence from={from} layout="none" name={`sfx ${id}`}>
      <Audio src={staticFile(`sfx/${id}.mp3`)} volume={volume} />
    </Sequence>
  );
};
