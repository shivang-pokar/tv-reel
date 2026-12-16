import os, subprocess, sys, tempfile, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scripts'))
from check_frame import mean_luma  # noqa: E402


def img(color, path):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'color=c={color}:s=108x192', '-frames:v', '1', path], check=True)


class CheckFrameTest(unittest.TestCase):
    def test_black_is_dark(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'b.jpg'); img('black', p)
            self.assertLess(mean_luma(p), 8)

    def test_scene_is_not_dark(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'o.jpg'); img('0x7a2b3a', p)
            self.assertGreater(mean_luma(p), 20)

    def test_cli_exit_code(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'b.jpg'); img('black', p)
            r = subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), '..', 'scripts', 'check_frame.py'), p], capture_output=True, text=True)
            self.assertEqual(r.returncode, 3)
            self.assertIn('black', r.stdout + r.stderr)


    def test_missing_frame_exit_code(self):
        r = subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), '..', 'scripts', 'check_frame.py'), '/nonexistent/x.jpg'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 3)
        self.assertIn('WebGL', r.stderr)


if __name__ == '__main__':
    unittest.main()
