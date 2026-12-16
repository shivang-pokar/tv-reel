#!/usr/bin/env python3
"""Synthesize music beds and sound effects (stdlib only, deterministic).
usage: make_audio.py sfx <out_dir>
       make_audio.py bed <drive|dark|bright> <bpm> <seconds> <out.wav>"""
import array, math, os, random, sys, wave

SR = 48000
TAU = 2 * math.pi
SFX = ('static', 'whoosh', 'impact', 'glitch', 'riser', 'click', 'typing', 'ding', 'power_on')


class Mix:
    def __init__(self, seconds):
        self.n = int(round(seconds * SR))
        self.L = array.array('d', bytes(8 * self.n))
        self.R = array.array('d', bytes(8 * self.n))

    def add(self, at, sig, gain=1.0, pan=0.0):
        s0 = int(at * SR)
        gl, gr = gain * math.cos((pan + 1) * math.pi / 4) * 1.414, gain * math.sin((pan + 1) * math.pi / 4) * 1.414
        L, R, n = self.L, self.R, self.n
        for i, v in enumerate(sig):
            j = s0 + i
            if j >= n:
                break
            if j >= 0:
                L[j] += v * gl
                R[j] += v * gr

    def write(self, path, fade=0.5, peak_db=-1.0):
        L, R, n = self.L, self.R, self.n
        for i in range(n):  # soft clip
            L[i] = math.tanh(L[i]); R[i] = math.tanh(R[i])
        fn = int(fade * SR)
        for i in range(max(0, n - fn), n):
            g = (n - i) / fn
            L[i] *= g; R[i] *= g
        pk = max(max(map(abs, L), default=0), max(map(abs, R), default=0)) or 1.0
        k = (10 ** (peak_db / 20)) / pk * 32767
        out = array.array('h', bytes(4 * n))
        for i in range(n):
            out[2 * i] = int(L[i] * k); out[2 * i + 1] = int(R[i] * k)
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        with wave.open(path, 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes(out.tobytes())


# ---------- voices ----------
def kick(dur=0.32, f0=130, f1=42):
    out, ph = [], 0.0
    for i in range(int(dur * SR)):
        t = i / SR
        f = f1 + (f0 - f1) * math.exp(-t * 28)
        ph += TAU * f / SR
        out.append(math.sin(ph) * math.exp(-t * 9) + (0.4 * math.exp(-t * 400)))
    return out


def noise_hit(rng, dur, decay, hp=True, gain=1.0):
    out, prev = [], 0.0
    for i in range(int(dur * SR)):
        x = rng.uniform(-1, 1)
        v = (x - prev) if hp else x
        prev = x
        out.append(v * math.exp(-i / SR * decay) * gain)
    return out


def saw(freq, dur, att=0.005, dec=6.0, cutoff=0.15):
    out, ph, y = [], 0.0, 0.0
    for i in range(int(dur * SR)):
        t = i / SR
        ph = (ph + freq / SR) % 1.0
        x = 2 * ph - 1
        y += cutoff * (x - y)  # one-pole low-pass
        env = min(1.0, t / att) * math.exp(-t * dec)
        out.append(y * env)
    return out


def sine(freq, dur, dec=4.0, att=0.003):
    return [math.sin(TAU * freq * i / SR) * min(1.0, i / SR / att) * math.exp(-i / SR * dec) for i in range(int(dur * SR))]


def tri(freq, dur, dec=8.0):
    out = []
    for i in range(int(dur * SR)):
        p = (freq * i / SR) % 1.0
        out.append((4 * abs(p - 0.5) - 1) * math.exp(-i / SR * dec))
    return out


def note(m):
    return 440.0 * 2 ** ((m - 69) / 12)


# ---------- beds ----------
def make_bed(style, bpm, seconds, path):
    rng = random.Random(7)
    beat = 60.0 / bpm
    mix = Mix(seconds)
    nbeats = int(seconds / beat) + 1
    K = kick()
    if style == 'drive':
        prog = [45, 45, 41, 43]  # A A F G (minor feel)
        for b in range(nbeats):
            t = b * beat
            mix.add(t, K, 0.95)
            mix.add(t + beat / 2, noise_hit(rng, 0.06, 70), 0.22, pan=0.3)
            root = prog[(b // 8) % 4]
            for e in range(2):
                mix.add(t + e * beat / 2 + 0.02, saw(note(root), beat / 2 - 0.02, dec=5), 0.28)
            if b % 8 == 0:
                for m, p in zip((root + 24, root + 27, root + 31), (-0.5, 0, 0.5)):
                    mix.add(t + 0.03, saw(note(m) * 1.003, beat * 1.5, dec=2.2, cutoff=0.3), 0.12, pan=p)
            if b % 4 == 2:
                mix.add(t + 0.02, noise_hit(rng, 0.18, 22, gain=0.8), 0.3)
    elif style == 'dark':
        for b in range(nbeats):
            t = b * beat
            if b % 2 == 0:
                mix.add(t, kick(0.5, 110, 36), 1.0)
            if b % 4 == 3:
                for f in (311, 467, 739, 1131):
                    mix.add(t + 0.02, sine(f, 0.9, dec=5), 0.07, pan=rng.uniform(-0.6, 0.6))
            if b % 8 == 0:
                mix.add(t + 0.03, sine(note(33), beat * 8, dec=0.25, att=0.4), 0.35)
                mix.add(t + 0.03, sine(note(40) * 1.004, beat * 8, dec=0.3, att=0.6), 0.12)
    elif style == 'bright':
        scale = [60, 64, 67, 72, 69, 67, 64, 62]
        for b in range(nbeats):
            t = b * beat
            mix.add(t, K, 0.9)
            if b % 2 == 1:
                mix.add(t + 0.01, noise_hit(rng, 0.2, 18, gain=0.9), 0.32)
            for e in range(2):
                m = scale[(2 * b + e) % len(scale)] + (12 if (b // 4) % 2 else 0)
                mix.add(t + e * beat / 2 + 0.01, tri(note(m), beat / 2, dec=7), 0.18, pan=0.4 if e else -0.4)
            if b % 4 == 0:
                mix.add(t + 0.02, saw(note(36 + (0, 5, 7, 3)[(b // 4) % 4]), beat * 2, dec=1.5), 0.3)
    else:
        raise ValueError(f'unknown bed style {style!r}')
    mix.write(path)


# ---------- sfx ----------
def make_sfx(out_dir):
    rng = random.Random(11)
    os.makedirs(out_dir, exist_ok=True)
    made = []

    def save(name, seconds, build, fade=0.03):
        m = Mix(seconds)
        build(m)
        p = os.path.join(out_dir, f'{name}.wav')
        m.write(p, fade=fade, peak_db=-1.0)
        made.append(p)

    save('static', 0.28, lambda m: m.add(0, [v * (0.6 + 0.4 * (rng.random() > 0.7)) for v in noise_hit(rng, 0.28, 9, hp=False)], 0.8))
    save('click', 0.07, lambda m: m.add(0, noise_hit(rng, 0.06, 120), 1.0))

    def whoosh(m):
        n, y, out = int(0.6 * SR), 0.0, []
        for i in range(n):
            c = 0.02 + 0.25 * math.sin(math.pi * i / n)
            y += c * (rng.uniform(-1, 1) - y)
            out.append(y * math.sin(math.pi * i / n))
        m.add(0, out, 1.0)
    save('whoosh', 0.62, whoosh)

    def impact(m):
        m.add(0, kick(1.1, 90, 30), 1.0)
        m.add(0, noise_hit(rng, 0.7, 7, hp=False), 0.35)
    save('impact', 1.2, impact, fade=0.2)

    def glitch(m):
        t = 0.0
        while t < 0.28:
            d = rng.choice((0.012, 0.02, 0.035))
            f = rng.choice((180, 440, 1250, 2600))
            m.add(t, [1.0 if (i * f / SR) % 1 < 0.5 else -1.0 for i in range(int(d * SR))], 0.35)
            t += d * rng.choice((1, 1.5, 2))
    save('glitch', 0.32, glitch)

    def riser(m):
        n, ph, out = int(1.5 * SR), 0.0, []
        for i in range(n):
            t = i / n
            ph += TAU * (200 + 1800 * t * t) / SR
            out.append((math.sin(ph) * 0.5 + rng.uniform(-1, 1) * 0.3 * t) * t)
        m.add(0, out, 1.0)
    save('riser', 1.55, riser, fade=0.02)

    def typing(m):
        t = 0.0
        while t < 1.1:
            m.add(t, noise_hit(rng, 0.03, 160), rng.uniform(0.5, 1.0), pan=rng.uniform(-0.3, 0.3))
            t += rng.uniform(0.06, 0.13)
    save('typing', 1.25, typing)

    save('ding', 1.0, lambda m: (m.add(0, sine(1320, 1.0, dec=4), 0.7), m.add(0, sine(2640, 1.0, dec=7), 0.25)), fade=0.1)

    def power_on(m):
        n, ph, out = int(0.6 * SR), 0.0, []
        for i in range(n):
            t = i / n
            ph += TAU * (3000 + 12000 * t) / SR
            out.append(math.sin(ph) * 0.15 * (1 - t))
        m.add(0, out, 1.0)
        m.add(0.02, kick(0.3, 160, 60), 0.8)
    save('power_on', 0.62, power_on)
    return made


def main():
    a = sys.argv[1:]
    if a[:1] == ['sfx'] and len(a) == 2:
        print('\n'.join(make_sfx(a[1])))
    elif a[:1] == ['bed'] and len(a) == 5:
        make_bed(a[1], float(a[2]), float(a[3]), a[4]); print(a[4])
    else:
        print(__doc__); sys.exit(1)


if __name__ == '__main__':
    main()
