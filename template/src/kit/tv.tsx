// The retro CRT television every set is built from. All geometry is made here in code.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {ScreenSpec} from './timeline';
import {Palette} from './palette';
import {useScreenTexture} from './screen';

export const roundedRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};

const cache = new Map<string, THREE.BufferGeometry>();
const memo = (key: string, make: () => THREE.BufferGeometry) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};

export const roundedBox = (w: number, h: number, d: number, r: number, bevel = 0.08) =>
  memo(`rb${w}|${h}|${d}|${r}|${bevel}`, () => {
    const g = new THREE.ExtrudeGeometry(roundedRect(w - 2 * bevel, h - 2 * bevel, Math.max(0.01, r - bevel)), {
      depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 14,
    });
    g.center();
    return g;
  });

/** Slightly bulged screen glass (CRT curve). */
const screenGeo = (w: number, h: number) =>
  memo(`scr${w}|${h}`, () => {
    const g = new THREE.PlaneGeometry(w, h, 24, 18);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2);
      p.setZ(i, 0.07 * (1 - x * x) * (1 - y * y));
    }
    g.computeVertexNormals();
    return g;
  });

export type TVProps = {
  pal: Palette; screen?: ScreenSpec; t: number; casing?: string; seed?: number;
  /** 0..1 power-on progress; 1 = fully on. */
  on?: number; antenna?: boolean; knobs?: boolean; legs?: boolean;
  /** Brightness multiplier of the screen (drives bloom). */
  glow?: number; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number;
  /** Screen content override: a ready texture (e.g. a video texture). */
  map?: THREE.Texture | null;
};

const W = 2.4, H = 1.85, D = 1.5;
const SW = 1.62, SH = 1.22, SX = -0.3;

/** TV whose screen draws `screen` (word, typing, …). Pass `map` instead for a shared texture (cheaper). */
export const RetroTV: React.FC<TVProps> = (p) => (p.map ? <TVBody {...p} map={p.map} /> : <TVDrawn {...p} />);

const TVDrawn: React.FC<TVProps> = (p) => {
  const frame = useCurrentFrame();
  const tex = useScreenTexture(p.screen, p.t, frame, p.pal, p.seed ?? 1);
  return <TVBody {...p} map={tex} />;
};

const TVBody: React.FC<TVProps & {map: THREE.Texture}> = ({pal, t, casing, seed = 1, on = 1, antenna = true, knobs = true, legs = true, glow = 1.25, position, rotation, scale = 1, map}) => {
  const color = casing ?? pal.casing[seed % pal.casing.length];
  const screenColor = useMemo(() => new THREE.Color('#ffffff').multiplyScalar(glow), [glow]);
  const sy = on >= 1 ? 1 : Math.max(0.015, on < 0.5 ? 0.015 : (on - 0.5) * 2);
  const sx = on >= 1 ? 1 : Math.min(1, on * 2);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* casing */}
      <mesh geometry={roundedBox(W, H, D, 0.32)}>
        <meshPhysicalMaterial color={color} roughness={0.28} metalness={0.05} clearcoat={1} clearcoatRoughness={0.12} />
      </mesh>
      {/* dark bezel around the glass */}
      <mesh geometry={roundedBox(SW + 0.22, SH + 0.22, 0.2, 0.2, 0.05)} position={[SX, 0, D / 2 - 0.04]}>
        <meshStandardMaterial color="#141012" roughness={0.55} metalness={0.2} />
      </mesh>
      {/* screen */}
      <mesh geometry={screenGeo(SW, SH)} position={[SX, 0, D / 2 + 0.065]} scale={[sx, sy, 1]}>
        <meshBasicMaterial map={map} color={on > 0 ? screenColor : new THREE.Color('#050505')} toneMapped={false} />
      </mesh>
      {/* control panel */}
      {knobs && (
        <group position={[0.86, 0, D / 2 - 0.02]}>
          <mesh geometry={roundedBox(0.46, 1.42, 0.12, 0.08, 0.03)}>
            <meshStandardMaterial color="#1b1517" roughness={0.6} />
          </mesh>
          {[0.42, 0.02].map((y, k) => (
            <group key={k} position={[0, y, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.15, 0.17, 0.14, 28]} />
                <meshPhysicalMaterial color="#d8d2c8" roughness={0.25} metalness={0.6} clearcoat={0.6} />
              </mesh>
              <mesh position={[0, 0.075, -0.1 + (k ? 0.02 : 0)]} rotation={[0, (seed + k) * 0.9 + t * 0.2 * k, 0]}>
                <boxGeometry args={[0.035, 0.02, 0.2]} />
                <meshStandardMaterial color="#222" />
              </mesh>
            </group>
          ))}
          {[...Array(5)].map((_, k) => (
            <mesh key={k} position={[0, -0.32 - k * 0.075, 0.07]}>
              <boxGeometry args={[0.3, 0.028, 0.02]} />
              <meshStandardMaterial color="#0c0a0b" />
            </mesh>
          ))}
        </group>
      )}
      {/* antenna */}
      {antenna && (
        <group position={[0.15, H / 2, -0.1]}>
          <mesh position={[0, 0.06, 0]}>
            <sphereGeometry args={[0.14, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#1a1517" roughness={0.4} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.36, 0.62, 0]} rotation={[0, 0, -s * 0.55]}>
              <cylinderGeometry args={[0.018, 0.018, 1.3, 8]} />
              <meshStandardMaterial color="#cfcac2" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      )}
      {/* legs */}
      {legs && [-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.85, -H / 2 - 0.16, 0]} rotation={[0, 0, s * 0.18]}>
          <cylinderGeometry args={[0.045, 0.03, 0.36, 10]} />
          <meshStandardMaterial color="#1a1517" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
};

/** Where the screen centre sits in TV-local space (for cameras that fly into it). */
export const TV_SCREEN = {x: SX, y: 0, z: D / 2 + 0.1, w: SW, h: SH};
export const TV_SIZE = {w: W, h: H, d: D};
