import array, os, sys, tempfile, unittest, wave

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scripts'))
from make_audio import make_bed, make_sfx, SFX  # noqa: E402


def read(path):
    with wave.open(path) as w:
        assert w.getframerate() == 48000 and w.getsampwidth() == 2 and w.getnchannels() == 2
        a = array.array('h', w.readframes(w.getnframes()))
    return [abs(a[i]) for i in range(0, len(a), 2)]  # left channel


class AudioTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.bed = os.path.join(cls.tmp.name, 'bed.wav')
        make_bed('drive', 120, 10, cls.bed)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_bed_length(self):
        with wave.open(self.bed) as w:
            self.assertAlmostEqual(w.getnframes(), 480000, delta=48)

    def test_kick_on_beats(self):
        x = read(self.bed)
        win = 480  # 10 ms
        env = [sum(x[i:i + win]) / win for i in range(0, len(x) - win, win)]
        for k in range(8):  # beats at 0, 0.5, ... 3.5 s
            lo, hi = max(0, k * 50 - 2), k * 50 + 3
            seg = env[k * 50 - 20 if k else 0: k * 50 + 20]
            local_peak = max(env[lo:hi])
            self.assertGreaterEqual(local_peak, 0.9 * max(seg), f'beat {k}: loudest 10 ms is not on the beat')

    def test_deterministic(self):
        other = os.path.join(self.tmp.name, 'bed2.wav')
        make_bed('drive', 120, 10, other)
        with open(self.bed, 'rb') as a, open(other, 'rb') as b:
            self.assertEqual(a.read(), b.read())

    def test_other_styles(self):
        for style in ('dark', 'bright'):
            p = os.path.join(self.tmp.name, f'{style}.wav')
            make_bed(style, 100, 3, p)
            self.assertGreater(max(read(p)), 3000)

    def test_sfx_set(self):
        d = os.path.join(self.tmp.name, 'sfx')
        files = make_sfx(d)
        self.assertEqual(sorted(os.path.basename(f) for f in files), sorted(f'{n}.wav' for n in SFX))
        self.assertEqual(set(SFX), {'static', 'whoosh', 'impact', 'glitch', 'riser', 'click', 'typing', 'ding', 'power_on'})
        for f in files:
            with wave.open(f) as w:
                dur = w.getnframes() / w.getframerate()
            self.assertTrue(0.05 <= dur <= 3, f'{f}: {dur}')
            self.assertGreater(max(read(f)), 3276, f'{f} is silent')


if __name__ == '__main__':
    unittest.main()
