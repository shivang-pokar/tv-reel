# tv-reel — a Claude Code skill

Type one line. Claude makes a 3D retro-TV motion-graphics reel, entirely in code:

- glossy retro TVs, a TV wall, a film camera, TVs flying through the sky, a TV tunnel, neon signs
- your words flash on the TV screens and cuts land on the beat
- music and sound effects are synthesized by the skill (no stock audio)
- ends on a "COMMENT ___" sign for comment-to-DM reels
- can split one script into a **Part 1 / 2 / 3** series
- vertical 1080×1920 for Reels / Shorts / TikTok

```
/tv-reel 20 second promo for my chai cafe, comment MENU
```

## Install (5 minutes)

You need: Claude Code, Node.js 18+, Python 3, ffmpeg (`brew install ffmpeg` on Mac).

1. Put it in your skills folder, either with git:
   ```
   git clone https://github.com/shivang-pokar/tv-reel ~/.claude/skills/tv-reel
   ```
   or from the zip:
   ```
   unzip tv-reel.zip -d ~/.claude/skills/
   ```
   You should now have `~/.claude/skills/tv-reel/SKILL.md`.
2. Open Claude Code in any folder and paste:
   ```
   I just installed the tv-reel skill. Set up the studio in ./tv-studio,
   render the example reel as a draft to check everything works, then make my first reel:
   /tv-reel <your idea>
   ```

No API key. The first setup downloads Remotion, three.js and a Chrome build for rendering (a few minutes). A 20 s reel then takes about 4 minutes to render on a 2019 MacBook Pro; `--draft` is about 3× faster for checks.

## How it works
Claude writes a beat sheet (which 3D set, which words, how many beats), you OK it, and Claude writes it as a small `reel.json`. The skill turns that into a timeline, synthesizes music at your tempo, and renders real 3D (three.js) frame by frame with Remotion. There are 8 ready-made sets, so a normal reel needs no 3D code. Claude can still add a custom shot when you want something special.

## Next part
```
/tv-reel part 2 of <slug>
```

## Notes
- Claude Code itself needs a Claude plan or API credits.
- Rendering uses WebGL in Chrome for Testing with your GPU. If frames come out black, `render.sh` stops and prints the fix.
- Optional narration uses the macOS `say` command. Everything else works on Windows/Linux too.
- Use only music you have the rights to if you add your own track.

## License
MIT, see [LICENSE](LICENSE).
