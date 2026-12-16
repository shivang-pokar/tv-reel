import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitFontSize, fitLines} from './fit';

const measure = (s: string, px: number) => s.length * px * 0.6;

test('short word fills the box height', () => {
  const px = fitFontSize('TV', 480, 300, measure);
  assert.ok(px <= 300 && px >= 200, `got ${px}`);
});

test('long text shrinks to the width', () => {
  const px = fitFontSize('SUBSCRIBE', 480, 300, measure);
  assert.ok(px <= 480 / (9 * 0.6), `got ${px}`);
  assert.ok(measure('SUBSCRIBE', px) <= 480 * 0.9);
});

test('never overflows 90% of the width', () => {
  for (const w of ['A', 'HELLO', 'नमस्ते', 'SUBSCRIBE KARO NOW', '🔥']) {
    const px = fitFontSize(w, 480, 300, measure);
    assert.ok(measure(w, px) <= 480 * 0.9 + 0.01, `${w}: ${px}`);
  }
});

test('long two-word text wraps to two lines and gets bigger than one line', () => {
  const one = fitFontSize('SUBSCRIBE KARO', 480, 300, measure);
  const {lines, px} = fitLines('SUBSCRIBE KARO', 480, 300, measure);
  assert.deepEqual(lines, ['SUBSCRIBE', 'KARO']);
  assert.ok(px > one, `${px} vs ${one}`);
  assert.ok(lines.length * px * 1.05 <= 300);
});

test('short text stays on one line', () => {
  assert.deepEqual(fitLines('TV', 480, 300, measure).lines, ['TV']);
});

import {splitGraphemes} from './fit';

test('graphemes keep Devanagari marks with their letter', () => {
  const parts = splitGraphemes('नमस्ते');
  assert.ok(parts.length >= 3 && parts.length <= 4, parts.join('|'));
  for (const p of parts) assert.ok(!/^\p{M}/u.test(p), `standalone mark in ${parts.join('|')}`);
});

test('graphemes keep emoji whole', () => {
  assert.deepEqual(splitGraphemes('🔥TV'), ['🔥', 'T', 'V']);
});

test('tall glyphs are limited by their measured height', () => {
  const tall = (_s: string, px: number) => px * 1.5;
  const px = fitFontSize('कुछ', 480, 300, measure, tall);
  assert.ok(tall('कुछ', px) <= 300 * 0.9 + 0.01, `got ${px}`);
});
