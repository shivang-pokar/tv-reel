import {loadFont as anton} from '@remotion/google-fonts/Anton';
import {loadFont as mono} from '@remotion/google-fonts/SpaceMono';
import {loadFont as deva} from '@remotion/google-fonts/NotoSansDevanagari';
import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';

const a = anton('normal', {weights: ['400']});
const m = mono('normal', {weights: ['700']});
const d = deva('normal', {weights: ['800'], subsets: ['devanagari']});

export const WORD_FONT = `${a.fontFamily}, ${d.fontFamily}, "Apple Color Emoji", sans-serif`;
export const MONO_FONT = `${m.fontFamily}, monospace`;

let ready: Promise<void> | null = null;
let loaded = false;
/** Canvas text needs the fonts loaded first. Call inside components that draw text on a canvas. */
export const fontsReady = (): Promise<void> => {
  if (!ready) {
    const h = delayRender('tv-reel fonts');
    ready = Promise.all([a.waitUntilDone(), m.waitUntilDone(), d.waitUntilDone()])
      .then(() => Promise.all([
        document.fonts.load(`80px ${a.fontFamily}`), document.fonts.load(`80px ${m.fontFamily}`),
        document.fonts.load(`800 80px ${d.fontFamily}`, 'नमस्ते'),
      ]))
      .then(() => { loaded = true; continueRender(h); }, () => { loaded = true; continueRender(h); }) as Promise<void>;
  }
  return ready;
};

/** true once the fonts are in; components that cache canvas text redraw when it flips. */
export const useFontsLoaded = (): boolean => {
  const [ok, setOk] = useState(loaded);
  useEffect(() => { if (!ok) fontsReady().then(() => setOk(true)); }, [ok]);
  return ok;
};

// Block rendering until fonts are ready, before any frame draws a screen.
fontsReady();
