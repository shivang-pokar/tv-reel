// Rings of TVs; the camera travels down the tunnel. Screens alternate the word and static.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SetProps} from '../kit/timeline';
import {paletteOf, ease} from '../kit/palette';
import {RetroTV} from '../kit/tv';
import {staticTex} from '../kit/shared';
import {Atmos, Cam, Lights} from '../kit/stage';
import {Glow} from '../kit/glow';

const PER = 10, GAP = 4, RINGS = 9, R = 3.3;

export const Tunnel: React.FC<SetProps> = ({shot, t, dur, beat, tl}) => {
  const pal = paletteOf(tl);
  const frame = useCurrentFrame();
  const p = ease(t / dur);
  const camZ = 5 - p * GAP * (RINGS - 3);
  const tvs = [];
  for (let ring = 0; ring < RINGS; ring++) {
    const z = -ring * GAP;
    const twist = ring * 0.3 + t * 0.25 * (ring % 2 ? 1 : -1);
    for (let k = 0; k < PER; k++) {
      const a = (k / PER) * Math.PI * 2 + twist;
      const x = Math.cos(a) * R, y = Math.sin(a) * R * 1.35;
      const word = (ring + k) % 4 === 0 && shot.screen;
      tvs.push(
        <group key={`${ring}-${k}`} position={[x, y, z]} rotation={[0, 0, a - Math.PI / 2]}>
          <group rotation={[0.55, 0, 0]}>
            {word
              ? <RetroTV pal={pal} t={t} screen={shot.screen} seed={ring * PER + k} scale={0.62} antenna={false} legs={false} glow={1.35} />
              : <RetroTV pal={pal} t={t} map={staticTex(frame, (ring + k) % 3)} seed={ring * PER + k} scale={0.62} antenna={false} legs={false} glow={0.55} />}
          </group>
        </group>,
      );
    }
  }
  return (
    <>
      <Atmos pal={pal} near={4} far={30} />
      <Lights pal={pal} keyI={1.5} />
      <pointLight position={[0, 0, camZ - 2]} intensity={10} distance={14} color={pal.glow} />
      <Cam pose={{pos: [0, 0, camZ], look: [0, 0, camZ - 10], fov: 58}} t={t} beat={beat} />
      <Glow color={pal.key} size={14} position={[0, 0, -RINGS * GAP - 2]} opacity={0.9} />
      <Glow color="#ffffff" size={5} position={[0, 0, -RINGS * GAP - 1]} opacity={0.5} />
      {tvs}
      {shot.screen && <RetroTV pal={pal} t={t} screen={shot.screen} seed={shot.i + 7} position={[0, -0.05, camZ - 6.4]} rotation={[0, -0.18, 0]} glow={1.5} antenna={false} />}
    </>
  );
};
