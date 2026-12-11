import {Sequence, useVideoConfig} from 'remotion';
import {Line, Stage} from './kit';
import {SHOTS} from './copy';

// Plantilla mínima: Opus reescribe este archivo por video.
export const Film = () => {
  const {fps} = useVideoConfig();
  return (
    <Stage bg="#0a0a0a">
      {SHOTS.map((s) => (
        <Sequence key={s.id} from={Math.round(s.from * fps)} durationInFrames={Math.round(s.dur * fps)}>
          <Stage bg="#0a0a0a" style={{justifyContent: 'center', padding: 96, color: '#ededed'}}>
            {s.text.map((t, i) => <Line key={i} at={0.1 + i * 0.3}>{t}</Line>)}
          </Stage>
        </Sequence>
      ))}
    </Stage>
  );
};
