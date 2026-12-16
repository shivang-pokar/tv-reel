// A vintage film camera on a tripod. The word sits on its gold side panel; the camera flies into the lens at the end.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {SetProps} from '../kit/timeline';
import {paletteOf, ease} from '../kit/palette';
import {roundedBox} from '../kit/tv';
import {useScreenTexture} from '../kit/screen';
import {Atmos, Cam, Lights} from '../kit/stage';
import {Glow, MirrorFloor} from '../kit/glow';

const Reel: React.FC<{z: number; r?: number; spin: number}> = ({z, r = 0.62, spin}) => (
  <group position={[0, 0.7 + r, z]} scale={r / 0.62} rotation={[0, Math.PI / 2, 0]}>
    <group rotation={[0, 0, spin]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.16, 40]} />
        <meshPhysicalMaterial color="#d2612a" metalness={0.35} roughness={0.3} clearcoat={0.8} envMapIntensity={0.4} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <mesh key={k} position={[Math.cos((k * Math.PI) / 3) * 0.33, Math.sin((k * Math.PI) / 3) * 0.33, 0.09]}>
          <circleGeometry args={[0.13, 20]} />
          <meshStandardMaterial color="#120c0a" />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.1]}>
        <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
        <meshStandardMaterial color="#222" metalness={0.8} />
      </mesh>
    </group>
  </group>
);

export const StudioCamera: React.FC<SetProps> = ({shot, t, dur, beat, tl}) => {
  const pal = paletteOf(tl);
  const frame = useCurrentFrame();
  const gold = useMemo(() => ({...pal, screenBg: '#f0b93a', ink: '#1a0f05'}), [pal]);
  const tex = useScreenTexture(shot.screen, t, frame, gold, shot.i + 3);
  const p = t / dur;
  const fly = ease((p - 0.68) / 0.32);
  const start: [number, number, number] = [5.6, 1.3, 4.6];
  const front: [number, number, number] = [0, 0.05, 4.4];
  const inside: [number, number, number] = [0, 0.05, 1.8];
  const orbit = 0.25 * ease(p / 0.68);
  const s0: [number, number, number] = [start[0] - orbit * 1.2, start[1] - 0.3 * ease(p / 0.68), start[2] + orbit * 1.4];
  const lerp3 = (u: [number, number, number], v: [number, number, number], k: number): [number, number, number] => [THREE.MathUtils.lerp(u[0], v[0], k), THREE.MathUtils.lerp(u[1], v[1], k), THREE.MathUtils.lerp(u[2], v[2], k)];
  const a1 = ease(fly / 0.55), a2 = ease((fly - 0.55) / 0.45);
  const pos = fly <= 0 ? s0 : fly < 0.55 ? lerp3(s0, front, a1) : lerp3(front, inside, a2);
  const look: [number, number, number] = [0, 0.2 - 0.15 * a1, 0];
  const spin = -t * (Math.PI * 2) / (beat * 4);
  const lensGlow = new THREE.Color(pal.glow).multiplyScalar(0.6 + 6 * fly * fly);
  const body = (
    <group>
      <mesh geometry={roundedBox(1.5, 1.35, 2.3, 0.18)} position={[0, 0, -0.3]}>
        <meshPhysicalMaterial color="#17120f" roughness={0.35} metalness={0.3} clearcoat={0.8} clearcoatRoughness={0.2} />
      </mesh>
      {/* gold side panel with the word */}
      <mesh position={[0.81, 0, -0.3]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.95, 1.1]} />
        <meshBasicMaterial map={tex} color={new THREE.Color('#ffffff').multiplyScalar(1.15)} toneMapped={false} />
      </mesh>
      <mesh position={[0.765, 0, -0.3]} rotation={[0, Math.PI / 2, 0]} geometry={roundedBox(2.1, 1.25, 0.04, 0.08, 0.015)}>
        <meshPhysicalMaterial color="#c8962e" metalness={0.6} roughness={0.3} envMapIntensity={0.4} />
      </mesh>
      <Reel z={0.35} r={0.55} spin={spin} />
      <Reel z={-1.0} r={0.7} spin={spin * 0.8} />
      {/* lens barrel */}
      {[[0.48, 0.3, 0.95], [0.42, 0.35, 1.25], [0.36, 0.3, 1.55]].map(([r, l, z], k) => (
        <mesh key={k} position={[0, 0.05, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[r, r * 1.05, l, 40]} />
          <meshPhysicalMaterial color={k === 1 ? '#c8962e' : '#1a1512'} metalness={k === 1 ? 0.6 : 0.5} roughness={0.3} clearcoat={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, 1.71]}>
        <circleGeometry args={[0.3, 40]} />
        <meshBasicMaterial color={lensGlow} toneMapped={false} />
      </mesh>
      {/* tripod */}
      {[0, 1, 2].map((k) => {
        const a = (k / 3) * Math.PI * 2 + 0.5;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.55, -1.75, Math.sin(a) * 0.55 - 0.3]} rotation={[Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]}>
            <cylinderGeometry args={[0.05, 0.035, 2.4, 10]} />
            <meshStandardMaterial color="#2a2320" metalness={0.6} roughness={0.35} />
          </mesh>
        );
      })}
      <mesh position={[0, -0.75, -0.3]}>
        <cylinderGeometry args={[0.18, 0.22, 0.25, 20]} />
        <meshStandardMaterial color="#2a2320" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
  return (
    <>
      <Atmos pal={pal} near={6} far={28} />
      <Lights pal={pal} />
      <spotLight position={[3, 5, 4]} angle={0.5} penumbra={0.6} intensity={60} color="#ffd9a0" />
      <Cam pose={{pos, look, fov: 40}} t={t} beat={beat} kick={fly > 0 ? 0 : 1} />
      <Glow color={pal.key} size={[14, 12]} position={[-1, 1.5, -7]} opacity={0.5} />
      <Glow color={pal.rim} size={[8, 8]} position={[-5, -1, -5]} opacity={0.2} />
      {fly > 0.5 && <Glow color="#ffffff" size={2.5 * fly} position={[0, 0.05, 1.75]} opacity={fly} />}
      <MirrorFloor y={-2.95} color={pal.bg}>{body}</MirrorFloor>
      {body}
    </>
  );
};
