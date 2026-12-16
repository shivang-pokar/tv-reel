// Neon tube text: glowing text on a transparent plane (bloom does the glow), on a dark backing panel.
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {WORD_FONT, useFontsLoaded} from './fonts';
import {fitFontSize} from './fit';
import {roundedBox} from './tv';
import {rand} from './palette';

const texFor = (text: string, color: string, chevrons: boolean) => {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const g = c.getContext('2d')!;
  const full = chevrons ? `»  ${text}  «` : text;
  const m = (s: string, px: number) => { g.font = `${px}px ${WORD_FONT}`; return g.measureText(s).width; };
  const px = fitFontSize(full, 1024, 200, m);
  g.font = `${px}px ${WORD_FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = 28;
  g.fillStyle = color;
  g.fillText(full, 512, 134);
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.font = `${px}px ${WORD_FONT}`;
  g.globalAlpha = 0.55;
  g.fillText(full, 512, 134); // hot white core
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const NeonSign: React.FC<{text: string; color: string; t: number; width?: number; position?: [number, number, number]; rotation?: [number, number, number]; flicker?: boolean; chevrons?: boolean; panel?: boolean; on?: number}> = ({text, color, t, width = 4, position, rotation, flicker = true, chevrons = false, panel = true, on = 1}) => {
  const fonts = useFontsLoaded();
  const tex = useMemo(() => texFor(text, color, chevrons), [text, color, chevrons, fonts]);
  useEffect(() => () => tex.dispose(), [tex]);
  const r = rand(Math.floor(t * 30) + text.length);
  const fl = flicker && t < 0.5 ? (r() > 0.45 ? 1 : 0.15) : flicker && r() > 0.97 ? 0.55 : 1;
  const bright = new THREE.Color('#ffffff').multiplyScalar(2.4 * fl * on);
  const h = width / 4;
  return (
    <group position={position} rotation={rotation}>
      {panel && (
        <mesh geometry={roundedBox(width * 1.04, h * 1.08, 0.14, 0.12, 0.04)} position={[0, 0, -0.1]}>
          <meshStandardMaterial color="#0d0a0c" roughness={0.45} metalness={0.5} />
        </mesh>
      )}
      <mesh>
        <planeGeometry args={[width, h]} />
        <meshBasicMaterial map={tex} color={bright} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};
