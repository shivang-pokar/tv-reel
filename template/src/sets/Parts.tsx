// Series cards. mode "next": PART 1 / 2 / 3 stacked, the current one lit, neon "PART n+1 →".
// mode "intro": the current part's TV alone, full frame.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SetProps} from '../kit/timeline';
import {paletteOf, ease} from '../kit/palette';
import {RetroTV} from '../kit/tv';
import {staticTex} from '../kit/shared';
import {Atmos, Cam, Lights} from '../kit/stage';
import {NeonSign} from '../kit/neon';
import {Glow} from '../kit/glow';

export const Parts: React.FC<SetProps> = ({shot, t, dur, beat, tl}) => {
  const pal = paletteOf(tl);
  const frame = useCurrentFrame();
  const cur = shot.current ?? tl.part;
  const of = Math.max(tl.of, cur + (shot.mode === 'next' ? 1 : 0), 3);
  const p = ease(t / dur);
  const pulse = 1 + 0.25 * Math.exp(-((t % beat) / beat) * 6);
  if (shot.mode === 'intro') {
    return (
      <>
        <Atmos pal={pal} />
        <Lights pal={pal} />
        <Cam pose={{pos: [-0.15, 0.2, 7.8 - 0.8 * p], look: [-0.15, 0.05, 0]}} t={t} beat={beat} />
        <Glow color={pal.key} size={[16, 12]} position={[0, 1, -6]} opacity={0.6} />
        <RetroTV pal={pal} t={t} screen={{kind: 'word', text: `PART ${cur}`, fx: 'glitch'}} seed={cur} on={Math.min(1, t / 0.12)} glow={1.5} rotation={[0, -0.12, 0]} />
      </>
    );
  }
  const n = Math.min(of, 3);
  const first = Math.max(1, Math.min(cur, of - n + 1));
  const ys = [1.6, -0.4, -2.4];
  return (
    <>
      <Atmos pal={pal} />
      <Lights pal={pal} />
      <Cam pose={{pos: [0.4 - 0.8 * p, 0.5, 11.6 - 0.8 * p], look: [0, 0.5, 0], fov: 46}} t={t} beat={beat} />
      <Glow color={pal.key} size={[14, 16]} position={[0, 0, -5]} opacity={0.45} />
      {[...Array(n)].map((_, k) => {
        const num = first + k;
        const lit = num === cur;
        const next = num === cur + 1;
        return (
          <RetroTV key={k} pal={pal} t={t} seed={num + 2} scale={lit ? 0.82 * pulse ** 0.3 : 0.68}
            position={[k % 2 ? 0.9 : -0.9, ys[k], lit ? 0.5 : 0]} rotation={[0, k % 2 ? -0.25 : 0.25, 0]} antenna={false} legs={false}
            {...(lit || next ? {screen: {kind: 'word' as const, text: `PART ${num}`}, glow: lit ? 1.5 * pulse : 0.85} : {map: staticTex(frame, k), glow: 0.45})} />
        );
      })}
      <NeonSign text={`PART ${cur + 1} →`} color={pal.neon} t={Math.max(0, t - beat)} on={t > beat ? 1 : 0} width={3.8} position={[0, 3.5, 0.6]} />
    </>
  );
};
