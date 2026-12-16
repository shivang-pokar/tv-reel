import {PaletteName, Timeline} from './timeline';

export type Palette = {
  bg: string; fog: string; key: string; rim: string; casing: string[]; glow: string; ink: string; screenBg: string; neon: string; sky: [string, string, string];
};

export const PALETTES: Record<PaletteName, Palette> = {
  ember: {bg: '#12070a', fog: '#2a0d10', key: '#ff4b2e', rim: '#22d3c5', casing: ['#e2541f', '#c7371d', '#f08a2b', '#b42a24'], glow: '#ffb070', ink: '#120a0a', screenBg: '#f3e9dc', neon: '#ff3b2f', sky: ['#1b0b1e', '#7a2b3a', '#f19a5c']},
  neon: {bg: '#06060f', fog: '#110a26', key: '#ff2fb4', rim: '#29e6ff', casing: ['#2a2f45', '#3b2d63', '#1f4f6b', '#55305e'], glow: '#7df9ff', ink: '#0a0618', screenBg: '#e8f7ff', neon: '#29e6ff', sky: ['#05030f', '#2b0f4d', '#c42f8f']},
  mono: {bg: '#0b0b0b', fog: '#1a1a1a', key: '#ffffff', rim: '#9aa4b2', casing: ['#d9d6cf', '#bdb9b0', '#8f8b84', '#ece9e2'], glow: '#ffffff', ink: '#101010', screenBg: '#f2f2f2', neon: '#ffffff', sky: ['#0b0b0b', '#3a3a3a', '#9a9a9a']},
};

export const paletteOf = (tl: Timeline): Palette => {
  const p = PALETTES[tl.palette] ?? PALETTES.ember;
  return tl.accent ? {...p, neon: tl.accent, key: tl.accent} : p;
};

/** Seeded random, so every render of a frame is identical. */
export const rand = (seed: number) => {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
};

export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const easeOut = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
