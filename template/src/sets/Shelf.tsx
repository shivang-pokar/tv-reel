// Lit shelves of TVs with a neon sign between chevrons in the middle.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SetProps} from '../kit/timeline';
import {paletteOf, ease, rand} from '../kit/palette';
import {RetroTV, roundedBox} from '../kit/tv';
import {staticTex, barsTex} from '../kit/shared';
import {Atmos, Cam, Lights} from '../kit/stage';
import {NeonSign} from '../kit/neon';
import {Glow} from '../kit/glow';

const ShelfBoard: React.FC<{y: number; color: string}> = ({y, color}) => (
  <group position={[0, y, 0]}>
    <mesh geometry={roundedBox(6.2, 0.16, 1.4, 0.05, 0.03)}>
      <meshPhysicalMaterial color="#1c1416" roughness={0.4} metalness={0.4} clearcoat={0.4} />
    </mesh>
    <mesh position={[0, -0.09, 0.66]}>
      <boxGeometry args={[6.1, 0.03, 0.03]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  </group>
);

export const Shelf: React.FC<SetProps> = ({shot, t, dur, beat, tl}) => {
  const pal = paletteOf(tl);
  const frame = useCurrentFrame();
  const p = ease(t / dur);
  const r = rand(shot.i * 37 + 1);
  const rows = [2.55, -2.25];
  const tvs = rows.flatMap((y, ri) => [-1.9, 0, 1.9].map((x, ci) => {
    const k = ri * 3 + ci;
    const own = shot.screen && ri === 0 && ci === 1;
    const casing = pal.casing[Math.floor(r() * pal.casing.length)];
    const pos: [number, number, number] = [x, y + 0.62, 0];
    return own
      ? <RetroTV key={k} pal={pal} screen={shot.screen} t={t} seed={k + 2} casing={casing} scale={0.68} position={pos} antenna={false} legs={false} glow={1.4} />
      : <RetroTV key={k} pal={pal} t={t} map={k % 2 ? barsTex() : staticTex(frame, k % 3)} seed={k + 2} casing={casing} scale={0.68} position={pos} antenna={false} legs={false} rotation={[0, (r() - 0.5) * 0.3, 0]} glow={0.6} />;
  }));
  return (
    <>
      <Atmos pal={pal} near={7} far={24} />
      <Lights pal={pal} keyI={1.8} />
      <Cam pose={{pos: [0.4 - 0.8 * p, 0.2, 10.5 - 1.6 * p], look: [0, 0.15, 0], fov: 46}} t={t} beat={beat} />
      <Glow color={pal.neon} size={[11, 6]} position={[0, 0.2, -1.2]} opacity={0.55} />
      <Glow color={pal.rim} size={[10, 10]} position={[4, 3, -4]} opacity={0.2} />
      {rows.map((y) => <ShelfBoard key={y} y={y - 0.08} color={pal.neon} />)}
      {tvs}
      <NeonSign text={shot.neon ?? shot.screen?.text ?? ''} color={pal.neon} t={t} width={4.0} position={[0, 0.2, 0.3]} chevrons />
    </>
  );
};
