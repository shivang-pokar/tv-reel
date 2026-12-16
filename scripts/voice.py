#!/usr/bin/env python3
"""Voice the optional narration lines of a reel with free macOS `say` voices.
usage: voice.py <studio> <slug>
Reads  <studio>/src/reels/<slug>/reel.json  ("voice": {"engine": "say", "voice": "Rishi", "rate": 180, "lines": [{"text", "shot"}]})
Writes <studio>/public/reels/<slug>/voice/L<n>.wav (48 kHz). Does nothing when "voice" is null or missing."""
import json, os, shutil, subprocess, sys, tempfile


def plan(reel, studio, slug):
    v = reel.get('voice') or {}
    out = os.path.join(studio, 'public', 'reels', slug, 'voice')
    return [(ln['text'], v.get('voice', 'Samantha'), int(v.get('rate', 180)), os.path.join(out, f'L{n}.wav'))
            for n, ln in enumerate(v.get('lines') or [])]


def speak(text, voice, rate, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        aiff = os.path.join(td, 'x.aiff')
        subprocess.run(['say', '-v', voice, '-r', str(rate), '-o', aiff, text], check=True)
        af = ('silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
              'silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-2')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', aiff, '-af', af, '-ar', '48000', '-ac', '2', path], check=True)


def main():
    studio, slug = sys.argv[1], sys.argv[2]
    reel = json.load(open(os.path.join(studio, 'src', 'reels', slug, 'reel.json')))
    jobs = plan(reel, studio, slug)
    if not jobs:
        return
    if not shutil.which('say'):
        sys.exit('Voice uses the macOS `say` command, which is not on this computer. Set "voice": null in reel.json.')
    if not shutil.which('ffmpeg'):
        sys.exit('ffmpeg not found on PATH (brew install ffmpeg)')
    for text, voice, rate, path in jobs:
        speak(text, voice, rate, path)
    print(f'voice: {len(jobs)} line(s)')


if __name__ == '__main__':
    main()
