import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scripts'))
from voice import plan  # noqa: E402


class VoiceTest(unittest.TestCase):
    def test_no_voice(self):
        self.assertEqual(plan({'bpm': 120, 'shots': []}, '/st', 'x'), [])

    def test_lines(self):
        r = {'voice': {'engine': 'say', 'voice': 'Rishi', 'rate': 170, 'lines': [{'text': 'Hello', 'shot': 0}, {'text': 'Bye', 'shot': 2}]}}
        self.assertEqual(plan(r, '/st', 'x'), [
            ('Hello', 'Rishi', 170, '/st/public/reels/x/voice/L0.wav'),
            ('Bye', 'Rishi', 170, '/st/public/reels/x/voice/L1.wav')])

    def test_defaults(self):
        r = {'voice': {'lines': [{'text': 'a', 'shot': 0}]}}
        self.assertEqual(plan(r, '/st', 'x')[0][1:3], ('Samantha', 180))


if __name__ == '__main__':
    unittest.main()
