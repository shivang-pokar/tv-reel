import React, {useMemo} from 'react';
import * as THREE from 'three';

const texCache = new Map<string, THREE.Texture>();
/** Soft radial gradient texture (code-made), for haze and halos. */
export const radialTex = (color: string, inner = 0) => {
  const k = `${color}|${inner}`;
  if (!texCache.has(k)) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(128, 128, inner * 128, 128, 128, 128);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(k, t);
  }
  return texCache.get(k)!;
};

export const Glow: React.FC<{color: string; size: number | [number, number]; position?: [number, number, number]; opacity?: number; rotation?: [number, number, number]}> = ({color, size, position, opacity = 1, rotation}) => {
  const tex = useMemo(() => radialTex(color), [color]);
  const [w, h] = Array.isArray(size) ? size : [size, size];
  return (
    <mesh position={position} rotation={rotation} renderOrder={-1}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Fake glossy floor: dark plane that lets a mirrored copy of `children` show through faintly. */
export const MirrorFloor: React.FC<{y: number; color: string; children: React.ReactNode; strength?: number}> = ({y, color, children, strength = 0.9}) => (
  <>
    <group position={[0, 2 * y, 0]} scale={[1, -1, 1]}>{children}</group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} envMapIntensity={0.15} transparent opacity={strength} />
    </mesh>
  </>
);
