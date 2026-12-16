// 2D overlay on top of the 3D: a static/glitch flash on each cut, optional handle badge.
import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {rand} from './palette';
import {MONO_FONT} from './fonts';

const NoiseFlash: React.FC<{strength: number; seed: number}> = ({strength, seed}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d')!;
    const r = rand(seed);
    const img = g.createImageData(c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // a few bright horizontal tear lines
    for (let k = 0; k < 6; k++) {
      g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.5})`;
      g.fillRect(0, r() * c.height, c.width, 2 + r() * 10);
    }
  }, [seed]);
  return <canvas ref={ref} width={270} height={480} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated', opacity: strength, mixBlendMode: 'screen'}} />;
};

/** `cutFrames`: frame numbers (relative to the composition) where shots start. */
export const Fx2D: React.FC<{cutFrames: number[]; handle: string | null; clean: boolean}> = ({cutFrames, handle, clean}) => {
  const f = useCurrentFrame();
  const since = Math.min(...cutFrames.map((c) => (f >= c ? f - c : 1e9)));
  const strength = since === 0 ? 0.75 : since === 1 ? 0.45 : since === 2 ? 0.18 : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {strength > 0 && <NoiseFlash strength={strength} seed={f * 13 + 5} />}
      {!clean && handle && (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 120, textAlign: 'center', fontFamily: MONO_FONT, fontSize: 34, color: 'rgba(255,255,255,0.82)', letterSpacing: 2, textShadow: '0 2px 12px rgba(0,0,0,0.7)'}}>
          {handle}
        </div>
      )}
    </AbsoluteFill>
  );
};
