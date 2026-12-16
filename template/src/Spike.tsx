// Dev-only: one glossy TV-ish box with bloom, used to check that 3D renders on this machine.
import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Post} from './kit/stage';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

const roundedRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};

const Scene: React.FC<{f: number}> = ({f}) => {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(roundedRect(2.4, 1.9, 0.35), {depth: 1.4, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 6, curveSegments: 16});
    g.center();
    return g;
  }, []);
  const z = interpolate(f, [0, 59], [7, 4.6]);
  const cam = useThree((st) => st.camera);
  cam.position.set(0, 0.2, z);
  cam.lookAt(0, 0, 0);
  return (
    <>
      <color attach="background" args={['#120608']} />
      <ambientLight intensity={0.15} />
      <directionalLight position={[-3, 3, 4]} intensity={2.4} color="#ff5a3c" />
      <directionalLight position={[4, 1, -2]} intensity={3} color="#2de0d0" />
      <group rotation={[0, interpolate(f, [0, 59], [-0.35, 0.2]), 0]}>
        <mesh geometry={geo}>
          <meshPhysicalMaterial color="#e2541f" roughness={0.32} clearcoat={1} clearcoatRoughness={0.08} />
        </mesh>
        <mesh position={[-0.25, 0, 0.83]}>
          <planeGeometry args={[1.5, 1.2]} />
          <meshBasicMaterial color={new THREE.Color('#ffd9b0').multiplyScalar(2.2)} toneMapped={false} />
        </mesh>
      </group>
      <Post />
    </>
  );
};

export const Spike: React.FC = () => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <ThreeCanvas gl={{preserveDrawingBuffer: true}} width={width} height={height} camera={{fov: 40, position: [0, 0.2, interpolate(f, [0, 59], [7, 4.6])]}}>
      <Scene f={f} />
    </ThreeCanvas>
  );
};
