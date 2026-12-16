// Mirrors scripts/build_timeline.py output exactly.
export type ScreenKind = 'word' | 'letter' | 'typing' | 'counter' | 'emoji' | 'image' | 'video' | 'static';
export type ScreenSpec = {kind: ScreenKind; text?: string; fx?: 'glitch' | 'none'; src?: string; to?: number};
export type PaletteName = 'ember' | 'neon' | 'mono';

export type Shot = {
  i: number; set: string; start: number; dur: number; beats: number;
  screen?: ScreenSpec; neon?: string; camera?: 'push' | 'orbit' | 'fly' | 'static';
  keyword?: string; current?: number; mode?: 'intro' | 'next'; tsx?: string;
};

export type Timeline = {
  fps: number; width: number; height: number; bpm: number; beat: number; total: number;
  palette: PaletteName; accent: string | null; title: string; handle: string | null;
  part: number; of: number; clean: boolean;
  music: {src: string; vol: number};
  sfx: {src: string; at: number; vol: number}[];
  voice: {src: string; at: number; dur: number; text: string}[];
  shots: Shot[];
};

export type SetProps = {shot: Shot; t: number; dur: number; beat: number; tl: Timeline; slug: string};
