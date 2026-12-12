// El video final = imagen (Film, del animador) + voz (estudio) + efectos (Sound, del subagente "sonido").
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Film} from './Film';
import {Sound} from './Sound';
import {Voice} from './kit/audio';

export const Master: React.FC = () => (
  <AbsoluteFill>
    <Film />
    <Voice />
    <Sound />
  </AbsoluteFill>
);
