// One big retro TV, camera pushing in (or orbiting). The word lives on its screen.
import React from 'react';
import {SetProps} from '../kit/timeline';
import {paletteOf, ease} from '../kit/palette';
import {RetroTV} from '../kit/tv';
import {Atmos, Cam, Lights} from '../kit/stage';
import {Glow, MirrorFloor} from '../kit/glow';

export const HeroTV: React.FC<SetProps> = ({shot, t, dur, beat, tl}) => {
  const pal = paletteOf(tl);
  const p = ease(t / dur);
  const orbit = shot.camera === 'orbit';
  const a = orbit ? -0.45 + 0.9 * p : 0;
  const dist = orbit ? 6.6 : 8.4 - 2.2 * p;
  const pos: [number, number, number] = [Math.sin(a) * dist, 0.55 - 0.25 * p, Math.cos(a) * dist];
  const tv = (
    <RetroTV pal={pal} screen={shot.screen} t={t} seed={shot.i + 1} on={Math.min(1, t / 0.15)} rotation={[0, orbit ? 0 : -0.22 + 0.16 * p, 0]} />
  );
  return (
    <>
      <Atmos pal={pal} near={6} far={30} />
      <Lights pal={pal} />
      <pointLight position={[-0.3, 0, 2.2]} intensity={6} distance={6} color={pal.glow} />
      <Cam pose={{pos, look: [0, 0.05, 0]}} t={t} beat={beat} kick={shot.camera === 'static' ? 0 : 1} />
      <Glow color={pal.key} size={[16, 12]} position={[0, 1.2, -6]} opacity={0.55} />
      <Glow color={pal.rim} size={[10, 8]} position={[5, -1, -7]} opacity={0.25} />
      <MirrorFloor y={-1.27} color={pal.bg}>{tv}</MirrorFloor>
      {tv}
    </>
  );
};
