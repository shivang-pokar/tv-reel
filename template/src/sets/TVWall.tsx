// A wall of stacked TVs. `letter` screens spread the word one letter per TV across the middle row(s).
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {SetProps, ScreenSpec} from '../kit/timeline';
import {paletteOf, rand, ease} from '../kit/palette';
import {splitGraphemes} from '../kit/fit';
import {RetroTV} from '../kit/tv';
import {staticTex, barsTex} from '../kit/shared';
import {Atmos, Cam, Lights} from '../kit/stage';
import {NeonSign} from '../kit/neon';
import {Glow} from '../kit/glow';

const COLS = 5, ROWS = 7, DX = 1.42, DY = 1.2, S = 0.56;

export const TVWall: React.FC<SetProps> = ({shot, t, dur, beat, tl}) => {
  const pal = paletteOf(tl);
  const frame = useCurrentFrame();
  const p = ease(t / dur);
  const r = rand(shot.i * 101 + 7);
  const spec = shot.screen;
  const letters = spec?.kind === 'letter' ? splitGraphemes((spec.text ?? '').replace(/\s+/g, '')).slice(0, 9) : [];
  // letters fill the middle row first, then the row below
  const slots: Record<string, ScreenSpec> = {};
  const mid = Math.floor(ROWS / 2);
  const PER = letters.length <= 3 ? letters.length : letters.length === 4 ? 2 : 3;
  const nRows = Math.ceil(letters.length / PER);
  letters.forEach((ch, k) => {
    const row = mid - Math.floor((nRows - 1) / 2) + Math.floor(k / PER);
    const inRow = Math.min(PER, letters.length - Math.floor(k / PER) * PER);
    const col = Math.floor((COLS - inRow) / 2) + (k % PER);
    slots[`${row},${col}`] = {kind: 'word', text: ch};
  });
  if (spec && spec.kind !== 'letter') slots[`${mid},2`] = spec;
  const beatN = Math.floor(t / beat);
  const tvs = [];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
    const key = `${row},${col}`;
    const jitter = (r() - 0.5) * 0.12;
    const casing = pal.casing[Math.floor(r() * pal.casing.length)];
    const variant = Math.floor(r() * 3);
    const big = key === `${mid},2` && spec && spec.kind !== 'letter';
    const pos: [number, number, number] = [(col - (COLS - 1) / 2) * DX, (mid - row) * DY + jitter, (r() - 0.5) * 0.3];
    const flick = (row * 7 + col * 3 + beatN) % 9 === 0;
    if (slots[key]) {
      tvs.push(<RetroTV key={key} pal={pal} screen={slots[key]} t={t} seed={row * COLS + col} casing={casing} scale={big ? S * 1.5 : S} position={big ? [pos[0], pos[1], 0.6] : pos} antenna={false} legs={false} glow={1.4} />);
    } else {
      const map = variant === 0 ? barsTex() : staticTex(frame + (flick ? 5 : 0), variant);
      tvs.push(<RetroTV key={key} pal={pal} t={t} map={map} seed={row * COLS + col} casing={casing} scale={S} position={pos} antenna={false} legs={false} glow={flick ? 1.3 : 0.55} />);
    }
  }
  const x = -0.35 + 0.7 * p;
  return (
    <>
      <Atmos pal={pal} near={7} far={26} />
      <Lights pal={pal} keyI={1.8} />
      <pointLight position={[0, 0, 4]} intensity={8} distance={10} color={pal.glow} />
      <Cam pose={{pos: [x, 0.2, 10.4 - 0.9 * p], look: [x * 0.6, 0.2, 0], fov: 46}} t={t} beat={beat} />
      <Glow color={pal.key} size={[14, 14]} position={[0, 0, -3]} opacity={0.35} />
      {shot.neon && <NeonSign text={shot.neon} color={pal.neon} t={t} width={3.6} position={[0, 2.9, 0.9]} chevrons />}
      {tvs}
    </>
  );
};
