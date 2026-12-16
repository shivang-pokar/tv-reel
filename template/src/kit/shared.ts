// Textures shared by many TVs at once (static noise, colour bars), redrawn once per frame.
import * as THREE from 'three';
import {rand} from './palette';

const W = 256, H = 192;
const mk = () => {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return {c, t, frame: -1};
};

const statics = new Map<number, ReturnType<typeof mk>>();
/** Static noise; `variant` gives a few different-looking channels. */
export const staticTex = (frame: number, variant = 0) => {
  if (!statics.has(variant)) statics.set(variant, mk());
  const s = statics.get(variant)!;
  if (s.frame !== frame) {
    const g = s.c.getContext('2d')!;
    const img = g.createImageData(W, H);
    const r = rand(frame * 31 + variant * 977);
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      const v = (r() * 230) | 0;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const i = ((y + dy) * W + x + dx) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(0, ((frame * 9 + variant * 40) % (H + 30)) - 15, W, 8);
    s.t.needsUpdate = true;
    s.frame = frame;
  }
  return s.t;
};

let bars: ReturnType<typeof mk> | null = null;
export const barsTex = () => {
  if (!bars) {
    bars = mk();
    const g = bars.c.getContext('2d')!;
    const cols = ['#e8e8e8', '#e8e23a', '#3ae8e2', '#3ae84a', '#e83ae2', '#e83a3a', '#3a3ae8'];
    cols.forEach((c, i) => { g.fillStyle = c; g.fillRect((i * W) / 7, 0, W / 7 + 1, H * 0.72); });
    g.fillStyle = '#111'; g.fillRect(0, H * 0.72, W, H);
    bars.t.needsUpdate = true;
  }
  return bars.t;
};

const blanks = new Map<string, THREE.Texture>();
export const solidTex = (color: string) => {
  if (!blanks.has(color)) {
    const m = mk();
    const g = m.c.getContext('2d')!;
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    m.t.needsUpdate = true;
    blanks.set(color, m.t);
  }
  return blanks.get(color)!;
};
