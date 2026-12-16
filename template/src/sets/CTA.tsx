// The ending: "COMMENT" neon on top, a big TV showing the keyword's first letter, then the whole keyword.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SetProps} from '../kit/timeline';
import {paletteOf, ease, easeOut} from '../kit/palette';
import {RetroTV} from '../kit/tv';
import {staticTex} from '../kit/shared';
import {Atmos, Cam, Lights} from '../kit/stage';
import {NeonSign} from '../kit/neon';
import {Glow, MirrorFloor} from '../kit/glow';

export const CTA: React.FC<SetProps> = ({shot, t, dur, beat, tl}) => {
  const pal = paletteOf(tl);
  const frame = useCurrentFrame();
  const kw = (shot.keyword ?? 'YES').toUpperCase();
  const reveal = t >= beat;
  const pop = reveal ? 1 + 0.12 * Math.exp(-(t - beat) * 9) : 1;
  const p = ease(t / dur);
  const side = (x: number, k: number) => (
    <RetroTV pal={pal} t={t} map={staticTex(frame, k)} seed={k + 9} scale={0.5} position={[x, -2.05, -1.2]} rotation={[0, -x * 0.12, 0]} antenna={false} glow={0.6} />
  );
  const center = (
    <RetroTV pal={pal} t={t} screen={{kind: 'word', text: reveal ? kw : [...kw][0], fx: reveal && t < beat + 0.3 ? 'glitch' : 'none'}} seed={4} scale={1.25 * pop} position={[0, -0.2, 0.3]} glow={1.5} antenna />
  );
  return (
    <>
      <Atmos pal={pal} near={7} far={26} />
      <Lights pal={pal} />
      <pointLight position={[0, 0, 3]} intensity={7} distance={8} color={pal.glow} />
      <Cam pose={{pos: [0, 0.6 - 0.3 * p, 10.8 - 1.2 * p], look: [0, 0.6, 0], fov: 44}} t={t} beat={beat} />
      <Glow color={pal.key} size={[16, 14]} position={[0, 1.5, -5]} opacity={0.5 + 0.25 * easeOut(t / 0.3)} />
      <NeonSign text="COMMENT" color={pal.neon} t={t} width={3.9} position={[0, 3.1, 0.2]} chevrons />
      <MirrorFloor y={-2.62} color={pal.bg}>
        {center}
        {side(-1.8, 1)}
        {side(1.8, 2)}
      </MirrorFloor>
      {center}
      {side(-1.8, 1)}
      {side(1.8, 2)}
    </>
  );
};
