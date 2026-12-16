#!/usr/bin/env python3
"""Exit 3 if an image is (nearly) black — the sign that WebGL/GPU did not start during the render.
usage: check_frame.py <image>"""
import subprocess, sys


def mean_luma(path):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', 'scale=32:32,format=gray', '-f', 'rawvideo', '-'],
                       capture_output=True, check=True)
    return sum(r.stdout) / max(1, len(r.stdout))


FIX = """Frames are black or missing: WebGL/GPU did not start in the render browser.
Try, in order:
  1. Run again (the first launch sometimes downloads Chrome for Testing).
  2. TVREEL_GL=swangle bash render.sh ...   (software WebGL, slower)
  3. TVREEL_BROWSER="/path/to/Google Chrome for Testing" bash render.sh ...  (a full Chrome with GPU)"""


if __name__ == '__main__':
    import os
    y = mean_luma(sys.argv[1]) if os.path.isfile(sys.argv[1]) else 0
    if y < 8:
        print(FIX, file=sys.stderr)
        sys.exit(3)
    print(f'frame ok (mean luma {y:.0f})')
