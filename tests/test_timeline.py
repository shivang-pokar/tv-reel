import os, sys, tempfile, unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scripts'))
from build_timeline import build, ReelError  # noqa: E402


def reel(**kw):
    r = {'title': 'T', 'bpm': 120, 'shots': [
        {'set': 'hero-tv', 'beats': 4, 'screen': {'kind': 'word', 'text': 'HI'}},
        {'set': 'tv-wall', 'beats': 2, 'screen': {'kind': 'letter', 'text': 'AB'}},
    ]}
    r.update(kw)
    return r


class Studio:
    def __enter__(self):
        self.d = tempfile.TemporaryDirectory()
        os.makedirs(os.path.join(self.d.name, 'public', 'music'))
        return self.d.name

    def __exit__(self, *a):
        self.d.cleanup()


def b(r, **kw):
    with Studio() as st:
        return build(r, 'x', st, **kw)


class TimelineTest(unittest.TestCase):
    def test_beats_to_seconds(self):
        tl = b(reel())
        self.assertEqual([s['start'] for s in tl['shots']], [0, 2.0])
        self.assertEqual([s['dur'] for s in tl['shots']], [2.0, 1.0])
        self.assertEqual(tl['total'], 3.0)
        self.assertEqual((tl['fps'], tl['width'], tl['height']), (30, 1080, 1920))

    def test_sec_overrides_beats(self):
        r = reel()
        r['shots'][0]['sec'] = 1.3
        self.assertEqual(b(r)['shots'][0]['dur'], 1.3)

    def test_part_cards(self):
        sets = lambda tl: [(s['set'], s.get('mode'), s.get('current')) for s in tl['shots'] if s['set'] == 'parts']
        tl = b(reel(part=1, of=3))
        self.assertEqual(sets(tl), [('parts', 'next', 1)])
        self.assertEqual(tl['shots'][-1]['beats'], 4)
        tl = b(reel(part=2, of=3))
        self.assertEqual(sets(tl), [('parts', 'intro', 2), ('parts', 'next', 2)])
        self.assertEqual(tl['shots'][0]['beats'], 2)
        self.assertEqual(sets(b(reel(part=3, of=3))), [('parts', 'intro', 3)])
        self.assertEqual(sets(b(reel())), [])

    def test_cut_sfx(self):
        r = reel()
        r['shots'].append({'set': 'cta', 'beats': 4, 'keyword': 'TV'})
        r['shots'].append({'set': 'hero-tv', 'beats': 2, 'screen': {'kind': 'typing', 'text': '/tv-reel'}})
        tl = b(r)
        sfx = tl['sfx']
        self.assertNotIn(0, [x['at'] for x in sfx if x['src'] == 'sfx/static.wav'])
        self.assertIn({'src': 'sfx/static.wav', 'at': 2.0, 'vol': 0.35}, sfx)
        self.assertIn({'src': 'sfx/impact.wav', 'at': 3.5, 'vol': 0.8}, sfx)
        self.assertIn({'src': 'sfx/typing.wav', 'at': 5.0, 'vol': 0.6}, sfx)

    def test_unknown_set(self):
        r = reel()
        r['shots'][0]['set'] = 'spaceship'
        with self.assertRaises(ReelError) as e:
            b(r)
        self.assertIn('spaceship', str(e.exception))
        self.assertIn('hero-tv', str(e.exception))

    def test_custom_needs_tsx(self):
        r = reel()
        r['shots'][0] = {'set': 'custom', 'beats': 4}
        with self.assertRaises(ReelError):
            b(r)
        r['shots'][0]['tsx'] = 'MyShot'
        self.assertEqual(b(r)['shots'][0]['tsx'], 'MyShot')

    def test_word_needs_text(self):
        for kind in ('word', 'letter', 'typing'):
            r = reel()
            r['shots'][1]['screen'] = {'kind': kind, 'text': ' '}
            with self.assertRaises(ReelError) as e:
                b(r)
            self.assertIn('shot 1', str(e.exception))

    def test_bpm_range(self):
        for bad in (40, None, 200):
            r = reel(bpm=bad)
            if bad is None:
                del r['bpm']
            with self.assertRaises(ReelError) as e:
                b(r)
            self.assertIn('bpm', str(e.exception))

    def test_music_file_missing(self):
        with self.assertRaises(ReelError) as e:
            b(reel(music='song.mp3'))
        self.assertIn('public/music/song.mp3', str(e.exception))

    def test_music_file_present(self):
        with Studio() as st:
            open(os.path.join(st, 'public', 'music', 'song.mp3'), 'wb').close()
            tl = build(reel(music='song.mp3', music_vol=0.5), 'x', st)
        self.assertEqual(tl['music'], {'src': 'music/song.mp3', 'vol': 0.5})

    def test_synth_music_default(self):
        tl = b(reel())
        self.assertEqual(tl['music'], {'src': 'music/bed_drive_120_3.wav', 'vol': 0.7})

    def test_voice_too_long(self):
        r = reel(voice={'engine': 'say', 'voice': 'Rishi', 'lines': [{'text': 'hello there', 'shot': 1}]})
        with self.assertRaises(ReelError) as e:
            b(r, voice_durs=[2.6])
        self.assertIn('shot 1', str(e.exception))
        self.assertIn('needs at least 6 beats', str(e.exception))

    def test_voice_lines_placed(self):
        r = reel(voice={'engine': 'say', 'voice': 'Rishi', 'lines': [
            {'text': 'a', 'shot': 0}, {'text': 'b', 'shot': 1}]})
        tl = b(r, voice_durs=[1.5, 0.8])
        self.assertEqual(tl['voice'], [
            {'src': 'reels/x/voice/L0.wav', 'at': 0.05, 'dur': 1.5, 'text': 'a'},
            {'src': 'reels/x/voice/L1.wav', 'at': 2.05, 'dur': 0.8, 'text': 'b'}])

    def test_total_cap(self):
        r = reel()
        r['shots'] = [{'set': 'hero-tv', 'beats': 64, 'screen': {'kind': 'static'}}] * 3
        with self.assertRaises(ReelError):
            b(r)

    def test_letter_limit(self):
        r = reel()
        r['shots'][1]['screen'] = {'kind': 'letter', 'text': 'SUBSCRIBE!!'}
        with self.assertRaises(ReelError) as e:
            b(r)
        self.assertIn('9', str(e.exception))
        r['shots'][1]['screen'] = {'kind': 'letter', 'text': 'नमस्ते दोस्त'}
        b(r)  # 6 letters once marks join their letter

    def test_force_clean(self):
        self.assertTrue(b(reel(handle='@x'), force_clean=True)['clean'])

    def test_defaults(self):
        tl = b(reel())
        self.assertEqual((tl['palette'], tl['part'], tl['of'], tl['clean'], tl['handle']), ('ember', 1, 1, False, None))
        self.assertEqual(tl['beat'], 0.5)


if __name__ == '__main__':
    unittest.main()
