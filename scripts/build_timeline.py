#!/usr/bin/env python3
"""Compile <studio>/src/reels/<slug>/reel.json into <studio>/public/reels/<slug>/timeline.json.
usage: build_timeline.py <studio> <slug> [--clean]"""
import json, math, os, sys, unicodedata, wave

HERE = os.path.dirname(os.path.abspath(__file__))
SETS = json.load(open(os.path.join(HERE, 'sets.json')))
PALETTES = ('ember', 'neon', 'mono')
BEDS = ('drive', 'dark', 'bright')
TEXT_KINDS = ('word', 'letter', 'typing')
MAX_TOTAL = 90.0
FPS, W, H = 30, 1080, 1920


class ReelError(Exception):
    pass


def _r(x):
    return round(x, 4)


def _shots(reel):
    shots = [dict(s) for s in reel.get('shots') or []]
    if not shots:
        raise ReelError('reel.json has no shots')
    part, of = int(reel.get('part', 1)), int(reel.get('of', 1))
    if not (1 <= part <= of):
        raise ReelError(f'part {part} of {of} is not valid')
    if of > 1 and part > 1:
        shots.insert(0, {'set': 'parts', 'beats': 2, 'mode': 'intro', 'current': part})
    if of > 1 and part < of:
        shots.append({'set': 'parts', 'beats': 4, 'mode': 'next', 'current': part})
    return shots


def build(reel, slug, studio, voice_durs=None, force_clean=False):
    bpm = reel.get('bpm')
    if not isinstance(bpm, (int, float)) or not (60 <= bpm <= 180):
        raise ReelError(f'bpm must be a number from 60 to 180 (got {bpm!r})')
    beat = 60.0 / bpm
    palette = reel.get('palette', 'ember')
    if palette not in PALETTES:
        raise ReelError(f'palette must be one of {", ".join(PALETTES)} (got {palette!r})')

    shots, t = [], 0.0
    for i, s in enumerate(_shots(reel)):
        name = s.get('set')
        if name == 'custom':
            if not s.get('tsx'):
                raise ReelError(f'shot {i}: a custom shot needs "tsx" (the component file name in the reel folder)')
        elif name not in SETS:
            raise ReelError(f'shot {i}: unknown set {name!r}. Valid sets: {", ".join(SETS)}, custom')
        scr = s.get('screen')
        if scr and scr.get('kind') in TEXT_KINDS and not str(scr.get('text', '')).strip():
            raise ReelError(f'shot {i}: screen kind {scr["kind"]!r} needs text')
        if scr and scr.get('kind') == 'letter':
            n = sum(1 for ch in str(scr.get('text', '')) if not ch.isspace() and not unicodedata.category(ch).startswith('M'))
            if n > 9:
                raise ReelError(f'shot {i}: a "letter" screen fits at most 9 letters on the TV wall (got {n}). Use kind "word" for longer text.')
        beats = s.get('beats', 4)
        dur = float(s['sec']) if s.get('sec') else beats * beat
        shots.append({**s, 'i': i, 'beats': beats, 'start': _r(t), 'dur': _r(dur)})
        t += dur
    total = _r(t)
    if total > MAX_TOTAL:
        raise ReelError(f'reel is {total:.1f} s long; the limit is {MAX_TOTAL:.0f} s. Split it into parts.')

    sfx = []
    for s in shots:
        if s['i'] > 0:
            sfx.append({'src': 'sfx/static.wav', 'at': s['start'], 'vol': 0.35})
        if s['set'] == 'cta':
            sfx.append({'src': 'sfx/impact.wav', 'at': _r(s['start'] + beat), 'vol': 0.8})
        if (s.get('screen') or {}).get('kind') == 'typing':
            sfx.append({'src': 'sfx/typing.wav', 'at': s['start'], 'vol': 0.6})

    music = reel.get('music', 'synth:drive')
    vol = reel.get('music_vol', 0.7)
    if music.startswith('synth:'):
        style = music[6:]
        if style not in BEDS:
            raise ReelError(f'music synth style must be one of {", ".join(BEDS)} (got {style!r})')
        src = f'music/bed_{style}_{int(bpm)}_{math.ceil(total)}.wav'
    else:
        if not os.path.isfile(os.path.join(studio, 'public', 'music', music)):
            raise ReelError(f'music file not found: public/music/{music} (put the track there, and set "bpm" to its tempo)')
        src = f'music/{music}'

    voice = []
    v = reel.get('voice')
    if v:
        lines = v.get('lines') or []
        if voice_durs is None:
            voice_durs = [_wav_dur(os.path.join(studio, 'public', 'reels', slug, 'voice', f'L{n}.wav')) for n in range(len(lines))]
        offset = 1 if (int(reel.get('of', 1)) > 1 and int(reel.get('part', 1)) > 1) else 0
        for n, (ln, d) in enumerate(zip(lines, voice_durs)):
            si = ln['shot'] + offset
            if not (0 <= si < len(shots)):
                raise ReelError(f'voice line {n}: shot {ln["shot"]} does not exist')
            s = shots[si]
            at = _r(s['start'] + 0.05)
            if at + d > s['start'] + s['dur'] + 0.25:
                need = math.ceil((d + 0.05) / beat)
                raise ReelError(f'voice line {n} is {d:.2f} s but shot {ln["shot"]} is {s["dur"]:.2f} s: the shot needs at least {need} beats')
            voice.append({'src': f'reels/{slug}/voice/L{n}.wav', 'at': at, 'dur': _r(d), 'text': ln['text']})

    return {'fps': FPS, 'width': W, 'height': H, 'bpm': bpm, 'beat': _r(beat), 'total': total,
            'palette': palette, 'accent': reel.get('accent'), 'title': reel.get('title', ''),
            'handle': reel.get('handle'), 'part': int(reel.get('part', 1)), 'of': int(reel.get('of', 1)),
            'clean': force_clean or bool(reel.get('clean', False)), 'music': {'src': src, 'vol': vol},
            'sfx': sfx, 'voice': voice, 'shots': shots}


def _wav_dur(path):
    if not os.path.isfile(path):
        raise ReelError(f'voice file missing: {path} (run scripts/voice.py first)')
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()


def main():
    studio, slug = sys.argv[1], sys.argv[2]
    src = os.path.join(studio, 'src', 'reels', slug, 'reel.json')
    if not os.path.isfile(src):
        print(f'reel.json not found: {src}', file=sys.stderr)
        sys.exit(2)
    try:
        tl = build(json.load(open(src)), slug, studio, force_clean='--clean' in sys.argv[3:])
    except ReelError as e:
        print(f'reel.json error: {e}', file=sys.stderr)
        sys.exit(2)
    out = os.path.join(studio, 'public', 'reels', slug)
    os.makedirs(out, exist_ok=True)
    json.dump(tl, open(os.path.join(out, 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
    print(f'timeline: {len(tl["shots"])} shots, {tl["total"]:.2f} s')


if __name__ == '__main__':
    main()
