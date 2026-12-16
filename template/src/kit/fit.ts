// Text fitting for TV screens: pure functions so they can be unit-tested.
export type Measure = (text: string, px: number) => number;

/** User-perceived characters: Devanagari marks stay with their letter, emoji stay whole. */
export const splitGraphemes = (text: string): string[] =>
  [...new Intl.Segmenter('hi', {granularity: 'grapheme'}).segment(text)].map((x) => x.segment);

const FILL = 0.9;

/** Largest font size (px) at which `text` fits on one line inside 90% of boxW and boxH.
 *  `measureH` (optional) gives the real ink height, for scripts with marks above/below the line. */
export const fitFontSize = (text: string, boxW: number, boxH: number, measure: Measure, measureH?: Measure): number => {
  let lo = 1, hi = Math.floor(boxH);
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(text, mid) <= boxW * FILL && (!measureH || measureH(text, mid) <= boxH * FILL)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
};

/** One line, or two lines split at the most balanced space when that gives a bigger font. */
export const fitLines = (text: string, boxW: number, boxH: number, measure: Measure, measureH?: Measure): {lines: string[]; px: number} => {
  const one = fitFontSize(text, boxW, boxH, measure, measureH);
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return {lines: [text.trim()], px: one};
  let best: {lines: string[]; px: number} = {lines: [text.trim()], px: one};
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const px = Math.min(fitFontSize(a, boxW, boxH / 2.1, measure, measureH), fitFontSize(b, boxW, boxH / 2.1, measure, measureH));
    if (px > best.px) best = {lines: [a, b], px};
  }
  return best;
};
