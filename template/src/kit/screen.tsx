// TV screen content, drawn on a 2D canvas every frame and used as a texture.
import {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {ScreenSpec} from './timeline';
import {Palette, rand} from './palette';
import {fitLines} from './fit';
import {MONO_FONT, WORD_FONT} from './fonts';

export {fitFontSize, fitLines} from './fit';

export const SCREEN_W = 512, SCREEN_H = 384;

let mctx: CanvasRenderingContext2D | null = null;
const ctx = () => (mctx ??= document.createElement('canvas').getContext('2d')!);
const measurer = (font: (px: number) => string) => (s: string, px: number) => { const c = ctx(); c.font = font(px); return c.measureText(s).width; };
/** Real ink height (ascent + descent), so Devanagari marks are never cut off. */
const heightOf = (font: (px: number) => string) => (s: string, px: number) => {
  const c = ctx(); c.font = font(px);
  const m = c.measureText(s);
  return m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
};
const wordFont = (px: number) => `${px}px ${WORD_FONT}`;

const drawStatic = (g: CanvasRenderingContext2D, seed: number, alpha = 1) => {
  const r = rand(seed);
  g.globalAlpha = alpha;
  for (let y = 0; y < SCREEN_H; y += 4) for (let x = 0; x < SCREEN_W; x += 4) {
    const v = Math.floor(r() * 255);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, y, 4, 4);
  }
  g.globalAlpha = 1;
};

const drawText = (g: CanvasRenderingContext2D, text: string, color: string, glitch: number, seed: number) => {
  const {lines, px} = fitLines(text, SCREEN_W, SCREEN_H * 0.78, measurer(wordFont), heightOf(wordFont));
  g.font = wordFont(px);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lh = px * 1.02;
  const y0 = SCREEN_H / 2 - ((lines.length - 1) * lh) / 2 + px * 0.04;
  const r = rand(seed);
  lines.forEach((ln, i) => {
    const y = y0 + i * lh;
    if (glitch > 0) {
      const o = 6 * glitch;
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = '#ff2a2a'; g.fillText(ln, SCREEN_W / 2 - o, y);
      g.fillStyle = '#21d4ff'; g.fillText(ln, SCREEN_W / 2 + o, y + 1);
      g.globalCompositeOperation = 'source-over';
    }
    g.fillStyle = color;
    g.fillText(ln, SCREEN_W / 2, y);
  });
  if (glitch > 0) { // horizontal slice displacement
    for (let k = 0; k < 4; k++) {
      const y = Math.floor(r() * SCREEN_H), h = 6 + Math.floor(r() * 26), dx = (r() - 0.5) * 60 * glitch;
      const strip = g.getImageData(0, y, SCREEN_W, h);
      g.putImageData(strip, dx, y);
    }
  }
};

const crt = (g: CanvasRenderingContext2D, frame: number) => {
  g.fillStyle = 'rgba(0,0,0,0.13)';
  for (let y = (frame % 2); y < SCREEN_H; y += 3) g.fillRect(0, y, SCREEN_W, 1);
  const v = g.createRadialGradient(SCREEN_W / 2, SCREEN_H / 2, SCREEN_H * 0.35, SCREEN_W / 2, SCREEN_H / 2, SCREEN_W * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = v;
  g.fillRect(0, 0, SCREEN_W, SCREEN_H);
};

/**
 * Draw `spec` at time t (s since shot start). `fps` frame index drives flicker/static.
 * Returns a CanvasTexture redrawn on every call with new t.
 */
export const useScreenTexture = (spec: ScreenSpec | undefined, t: number, frame: number, pal: Palette, seed = 1): THREE.CanvasTexture => {
  const ok = true; // fonts are loaded before the first frame (fonts.ts blocks rendering until ready)
  const {canvas, tex} = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = SCREEN_W; c.height = SCREEN_H;
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    return {canvas: c, tex: tx};
  }, []);
  const img = useImage(spec?.kind === 'image' ? spec.src : undefined);

  const g = canvas.getContext('2d', {willReadFrequently: true})!;
  const kind = spec?.kind ?? 'static';
  const text = spec?.text ?? '';
  g.fillStyle = pal.screenBg;
  g.fillRect(0, 0, SCREEN_W, SCREEN_H);
  const glitchOn = spec?.fx === 'glitch' ? Math.max(0, 1 - t / 0.35) + (frame % 23 < 2 ? 0.6 : 0) : 0;
  if (kind === 'static') drawStatic(g, frame * 7 + seed);
  else if (ok && (kind === 'word' || kind === 'letter' || kind === 'emoji')) drawText(g, text, pal.ink, glitchOn, frame + seed);
  else if (ok && kind === 'counter') {
    const to = spec?.to ?? Number(text) ?? 100;
    const n = Math.round(to * Math.min(1, t / 1.2));
    drawText(g, n.toLocaleString('en-IN'), pal.ink, 0, seed);
  } else if (ok && kind === 'typing') {
    g.fillStyle = '#0d0f0d';
    g.fillRect(0, 0, SCREEN_W, SCREEN_H);
    const shown = text.slice(0, Math.floor(t * 18));
    const px = 30;
    g.font = `${px}px ${MONO_FONT}`;
    g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillStyle = '#7dff9a';
    const maxW = SCREEN_W - 56;
    const lines: string[] = [];
    let cur = '';
    for (const ch of shown) { if (g.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ''; } cur += ch; }
    lines.push(cur);
    lines.forEach((ln, i) => g.fillText((i === 0 ? '> ' : '  ') + ln, 22, 40 + i * px * 1.35));
    if (Math.floor(t * 2.5) % 2 === 0) {
      const last = lines[lines.length - 1];
      g.fillRect(22 + g.measureText((lines.length === 1 ? '> ' : '  ') + last).width + 2, 40 + (lines.length - 1) * px * 1.35, 16, px);
    }
  } else if (kind === 'image' && img) {
    const s = Math.max(SCREEN_W / img.width, SCREEN_H / img.height);
    g.drawImage(img, (SCREEN_W - img.width * s) / 2, (SCREEN_H - img.height * s) / 2, img.width * s, img.height * s);
  }
  if (frame % 37 === 0) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, 0, SCREEN_W, SCREEN_H); }
  crt(g, frame);
  tex.needsUpdate = true;
  return tex;
};

const useImage = (src?: string) => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) return;
    const h = delayRender('screen image ' + src);
    const i = new Image();
    i.onload = () => { setImg(i); continueRender(h); };
    i.onerror = () => continueRender(h);
    i.src = staticFile(src);
  }, [src]);
  return img;
};
