// TVs and boxes tumbling through a dusk sky while the camera flies forward. The hero TV rides along in front.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {SetProps} from '../kit/timeline';
import {paletteOf, rand} from '../kit/palette';
import {RetroTV, roundedBox} from '../kit/tv';
import {staticTex, barsTex} from '../kit/shared';
import {Cam, Lights} from '../kit/stage';
import {Glow} from '../kit/glow';

const skyTex = (stops: [string, string, string]) => {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 512;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, stops[0]); gr.addColorStop(0.55, stops[1]); gr.addColorStop(1, stops[2]);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const N = 46, SPAN = 70;

export const FlyThrough: React.FC<SetProps> = ({shot, t, dur, beat, tl}) => {
  const pal = paletteOf(tl);
  const frame = useCurrentFrame();
  const sky = useMemo(() => skyTex(pal.sky), [pal.sky]);
  const speed = 9; // units per second
  const camZ = 6 - t * speed;
  const items = useMemo(() => {
    const r = rand(shot.i * 53 + 11);
    return [...Array(N)].map((_, k) => {
      const ang = r() * Math.PI * 2, rad = 2.4 + r() * 6;
      return {k, x: Math.cos(ang) * rad, y: Math.sin(ang) * rad * 1.5, z: -r() * SPAN, s: 0.35 + r() * 0.55, tv: r() > 0.35,
        rx: (r() - 0.5) * 2, ry: (r() - 0.5) * 2, c: Math.floor(r() * 4), v: Math.floor(r() * 3)};
    });
  }, [shot.i]);
  return (
    <>
      <fog attach="fog" args={[pal.sky[1], 12, 55]} />
      <mesh scale={[-1, 1, 1]} position={[0, 0, camZ]}>
        <sphereGeometry args={[120, 32, 16]} />
        <meshBasicMaterial map={sky} side={THREE.BackSide} fog={false} toneMapped={false} />
      </mesh>
      <Glow color={pal.glow} size={60} position={[0, -12, camZ - 90]} opacity={0.9} />
      <Lights pal={pal} keyI={2.2} />
      <hemisphereLight args={[pal.sky[2], pal.sky[0], 0.8]} />
      <Cam pose={{pos: [Math.sin(t * 0.8) * 0.3, 0.2, camZ], look: [0, 0, camZ - 10], fov: 50}} t={t} beat={beat} />
      {items.map((it) => {
        // wrap so the stream never runs out
        let z = it.z;
        while (z > camZ + 4) z -= SPAN;
        const rot: [number, number, number] = [it.rx * t + it.k, it.ry * t + it.k * 0.5, 0];
        return it.tv
          ? <RetroTV key={it.k} pal={pal} t={t} map={it.v === 0 ? barsTex() : staticTex(frame, it.v)} seed={it.k} casing={pal.casing[it.c]} scale={it.s} position={[it.x, it.y, z]} rotation={rot} glow={0.9} antenna={it.k % 3 === 0} />
          : (
            <mesh key={it.k} geometry={roundedBox(1, 1, 1, 0.14, 0.06)} position={[it.x, it.y, z]} rotation={rot} scale={it.s * 1.1}>
              <meshPhysicalMaterial color={pal.casing[it.c]} roughness={0.3} clearcoat={1} />
            </mesh>
          );
      })}
      <RetroTV pal={pal} screen={shot.screen} t={t} seed={shot.i + 5} position={[0.3, -0.1 + Math.sin(t * 2.2) * 0.08, camZ - 6.2]} rotation={[0.08 * Math.sin(t * 1.3), -0.25 + Math.sin(t * 0.9) * 0.12, 0.05 * Math.sin(t * 1.7)]} glow={1.45} />
    </>
  );
};
