import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Timeline, Shot} from './kit/timeline';
import {Fx2D} from './kit/fx2d';
import {Post, Env} from './kit/stage';
import {SETS} from './sets';
import {CUSTOM} from './reels/registry';
import './kit/fonts';

export type ReelProps = {slug: string; draft: boolean; tl: Timeline | null};

const ShotView: React.FC<{shot: Shot; tl: Timeline; slug: string; draft: boolean}> = ({shot, tl, slug, draft}) => {
  const f = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = f / fps;
  const Comp = shot.set === 'custom' ? CUSTOM[slug]?.[shot.tsx ?? ''] : SETS[shot.set];
  if (!Comp) throw new Error(`no component for shot ${shot.i} (${shot.set} ${shot.tsx ?? ''})`);
  return (
    <ThreeCanvas width={width} height={height} gl={{antialias: !draft, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05}} camera={{fov: 42, position: [0, 0, 8]}}>
      <Env />
      <Comp shot={shot} t={t} dur={shot.dur} beat={tl.beat} tl={tl} slug={slug} />
      <Post draft={draft} />
    </ThreeCanvas>
  );
};

/** Music ducks under voice lines (to 35%, 40 ms ramps). */
const musicVolume = (tl: Timeline, fps: number) => (f: number) => {
  const t = f / fps;
  let g = 1;
  for (const v of tl.voice) {
    const inV = interpolate(t, [v.at - 0.04, v.at, v.at + v.dur, v.at + v.dur + 0.04], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    g = Math.min(g, 1 - 0.65 * inV);
  }
  return tl.music.vol * g;
};

export const Reel: React.FC<ReelProps> = ({slug, draft, tl}) => {
  const {fps} = useVideoConfig();
  if (!tl) return null;
  const fr = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {tl.shots.map((s) => (
        <Sequence key={s.i} from={fr(s.start)} durationInFrames={Math.max(1, fr(s.start + s.dur) - fr(s.start))} name={`${s.i} ${s.set}`}>
          <ShotView shot={s} tl={tl} slug={slug} draft={draft} />
        </Sequence>
      ))}
      <Fx2D cutFrames={tl.shots.slice(1).map((s) => fr(s.start))} handle={tl.handle} clean={tl.clean} />
      <Audio src={staticFile(tl.music.src)} volume={musicVolume(tl, fps)} />
      {tl.sfx.map((x, k) => (
        <Sequence key={`s${k}`} from={fr(x.at)} durationInFrames={fps * 4}>
          <Audio src={staticFile(x.src)} volume={x.vol} />
        </Sequence>
      ))}
      {tl.voice.map((v, k) => (
        <Sequence key={`v${k}`} from={fr(v.at)} durationInFrames={fr(v.dur) + 2}>
          <Audio src={staticFile(v.src)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
