---
name: tv-reel
description: Turn a topic or a few lines into a finished 9:16 3D retro-TV motion-graphics reel, made entirely in code. Glossy retro TVs, a TV wall, a film camera, flying TVs, a TV tunnel, neon signs, bold words on the screens, cuts on the beat, synthesized music and sound effects, and a "comment KEYWORD" ending. It can also split one script into a Part 1 / 2 / 3 series. Built on React + three.js with Remotion. Free to run, no API key. USE WHEN /tv-reel, 3D TV reel, retro TV promo, motion graphics reel, TV wall video, skill promo reel, comment-keyword reel, product promo reel, Part 1 2 3 series reel, next part of my tv reel.
---

# /tv-reel

One topic in → one finished reel out: `<studio>/out/<slug>.mp4` (1080×1920, 30 fps) + `<slug>_thumb.jpg`.

```
/tv-reel 20 second promo for my chai cafe, Hinglish, comment MENU
/tv-reel 3 part series: 3 AI tools jo kaam aasaan kar dein, comment AI
```

Skill folder: `~/.claude/skills/tv-reel` (`$SK` below).

## 0. Studio (once)
- Studio folder: the user's choice; default `./tv-studio`.
- Create / repair: `bash $SK/scripts/init.sh <studio>`. Copies `template/`, runs `npm install` (Remotion 4.0.547 + three.js), synthesizes the sound effects, and adds the example reel `tech-tips`.
- Needs Node 18+, Python 3, ffmpeg. No API key. Voice (optional) needs macOS `say`.
- Test a fresh install: `bash $SK/scripts/render.sh <studio> tech-tips --draft`.

## 1. Beat sheet → user says OK
Ask only for what is missing: length (default 20 s), language (English / Hindi / Hinglish), comment keyword (optional), parts (1 or 3), voice (default none: music + words is the style).

Writing rules:
- **The words on the screens ARE the script.** 1–3 words per shot, max ~14 characters (longer text shrinks; two words wrap onto two lines). Punchy, all caps.
- **Hook in shot 1:** a question or a contradiction ("EDIT?" → "NAHI.").
- Change the set on almost every cut. Never use the same set twice in a row.
- 20 s at 120 bpm = 40 beats ≈ 8–10 shots of 4 beats (2-beat shots for fast hits, 6 beats for the camera fly-in and the ending).
- End with `cta` when there's a keyword. With parts, the skill adds the "PART n+1 →" card itself.

**Show the beat sheet as a table** (shot · set · words on screen · beats) and wait for OK. Then write `reel.json`.

## 2. `reel.json` → `<studio>/src/reels/<slug>/reel.json`
`<slug>` = short kebab-case (`chai-promo`; parts: `chai-p1`, `chai-p2`, …).
```json
{
  "title": "Chai Cafe", "bpm": 120, "palette": "ember", "music": "synth:drive", "music_vol": 0.7,
  "handle": "@yourhandle", "part": 1, "of": 1, "clean": false, "voice": null,
  "shots": [
    {"set": "hero-tv", "beats": 4, "screen": {"kind": "word", "text": "NAYA?", "fx": "glitch"}},
    {"set": "tv-wall", "beats": 4, "screen": {"kind": "letter", "text": "CHAI"}, "neon": "SIRF ₹10"},
    {"set": "cta", "beats": 6, "keyword": "MENU"}
  ]
}
```
Top level:
- `bpm` (60–180, required): everything lands on this beat. 110–128 feels right for most reels.
- `palette`: `ember` (orange/red + teal, default) · `neon` (cyan/magenta) · `mono`. `accent` overrides the neon/key colour.
- `music`: `synth:drive` (default, four-on-the-floor) · `synth:dark` · `synth:bright`, or a file in `public/music/` (only tracks the user has the rights to; set `bpm` to its tempo).
- `handle`: shown small at the bottom. `clean: true` hides it (or `render.sh --clean`).
- `part` / `of`: series numbering (see Parts).
- `voice`: `null`, or `{"engine": "say", "voice": "Rishi", "rate": 175, "lines": [{"text": "…", "shot": 0}]}`. Each line plays at the start of its shot, and music ducks under it. A line longer than its shot is an error that says how many beats the shot needs.

Shot keys: `set`, `beats` (default 4), `sec` (override in seconds), `screen` `{kind, text, fx}`, `neon`, `camera`, `keyword`.
- Screen `kind`: `word` (big bold text; Hindi in Devanagari works) · `letter` (tv-wall: one letter per TV) · `typing` (a command typed with a cursor) · `counter` (`text`/`to` = number, counts up) · `emoji` · `image` (`src` in `public/`) · `static`. `fx: "glitch"` = RGB split + tears at the start.
- `camera`: `push` (default) · `orbit` (hero-tv) · `static` (no beat punch).

**Sets** (all 3D, built in code):
| set | what you see | uses |
|---|---|---|
| `hero-tv` | one big CRT on a glossy floor, camera pushing in or orbiting | `screen`, `camera` |
| `studio-camera` | vintage film camera; word on its gold side panel; camera flies into the lens → white flash | `screen` (6 beats looks best) |
| `tv-wall` | 5×7 wall of TVs (static, colour bars), neon sign on top | `screen` (`letter` spreads the word, 3 per row), `neon` |
| `shelf` | lit shelves of TVs, neon sign between chevrons in the middle | `neon` (or `screen.text`) |
| `fly-through` | TVs and boxes tumbling past in a dusk sky; hero TV rides along | `screen` |
| `tunnel` | rings of TVs; camera travels down the tunnel | `screen` |
| `cta` | "COMMENT" neon, big TV shows the keyword's first letter, then the whole keyword | `keyword` (6 beats) |
| `parts` | added automatically for series (PART cards) | — |

Need something the sets can't do? Add `{"set": "custom", "tsx": "MyShot", "beats": 4}` and write `src/reels/<slug>/MyShot.tsx` exporting a default `React.FC<SetProps>` (see `src/sets/HeroTV.tsx`; `RetroTV`, `Cam`, `Lights`, `Atmos`, `NeonSign`, `Glow` are in `src/kit/`). Every value must come from `t` (seconds since shot start), never a clock.

## 3. Render + check
```
bash $SK/scripts/render.sh <studio> <slug> --draft      # half size, no bloom: check layout and timing
bash $SK/scripts/render.sh <studio> <slug>              # final
bash $SK/scripts/still.sh <studio> <slug> <seconds>     # one frame to look at
```
After the draft, look at a still from the middle of every shot (shot starts are in `public/reels/<slug>/timeline.json`). Check:
- every word is readable at phone size, nothing cut off at the edges
- two neighbouring shots never use the same set
- the ending keyword is big and obvious

Render time on a 2019 MacBook Pro: about 12 s of render per 1 s of reel (20 s reel ≈ 4 min). If render.sh says the frames are black, follow the fix it prints (GPU/WebGL didn't start).

## Parts
For a series, write `<slug>-p1`, `-p2`, `-p3` with the same `title`, `palette`, `bpm` and `"part": N, "of": 3`. Part 1 ends on a "PART 2 →" card; parts 2 and 3 open on a "PART N" TV. Continue an old series later with `/tv-reel part 2 of <slug>`: read its `reel.json` first and keep its look.

## Not on a Mac?
Everything works except voice (`say`). Keep `"voice": null`.
