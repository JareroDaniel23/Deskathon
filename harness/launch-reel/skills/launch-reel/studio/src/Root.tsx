import {Composition} from 'remotion';
import {Master} from './Master';
import {BgSheet} from './BgSheet';
import {FPS, TOTAL_S} from './copy';

export const RemotionRoot = () => (
  <>
    <Composition id="Film" component={Master} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(TOTAL_S * FPS)} />
    <Composition id="BgSheet" component={BgSheet} width={2160} height={1980} fps={30} durationInFrames={60}
      defaultProps={{palette: {bg: '#0a0a0a', surface: '#141414', ink: '#ededed', accent: '#c6f135', brand: '#1a1830', brand2: '#e4e2f7'}}} />
  </>
);
