# Reel kit: 30 second paper reels

Every Instagram reel for catchinguponai is built this way. Approved by Ritikesh on 26 Dec 2026 with the Cosmos 3 reel. The old 2:30 format (`LONG-FORMAT.md`, `build.py`, `engine.html`, `parts/`, `examples/`) is retired: do not use it for reels.

A viewer who has never read a paper should follow it on mute, and it must be honest: an overview of the whole paper, never clickbait.

## Files
| Path | What |
|---|---|
| `setup.sh` | voice model and fonts, once per machine |
| `short/lib.js` | drawing library, headline, paper page, captions, citation lines, checks. Never edit per paper |
| `short/narrate.py` | `python3 narrate.py <dir>`: format check, voice, word timing |
| `short/render.py` | `python3 render.py <dir> check` then `python3 render.py <dir> film` |
| `short/examples/cosmos-3/` | the approved reference. Read both files before starting |
| `short/examples/jit-worlds/` | second example: one small illustrated world reused in every scene |

## Workflow
1. Read the paper itself (full text, not only the abstract). Write down the exact numbers you will use and where they are.
2. `mkdir -p ~/reels/<name>` and write `script.json` and `scenes.js` there, using the examples as patterns.
3. `python3 ~/reel-kit/short/narrate.py ~/reels/<name>`. Fix `script.json` until it passes. Aim for 28 to 33 s; over 38 s is refused.
4. `python3 ~/reel-kit/short/render.py ~/reels/<name> check`. Fix every PROBLEM, then **look at `check.jpg`** (4 frames per scene, unsafe zones in red). Fix empty frames, drawings that touch red, drawings that overlap, and anything a stranger would not understand.
5. `python3 ~/reel-kit/short/render.py ~/reels/<name> film` writes `<name>.mp4`, `<name>-cover.jpg` and `caption.txt`.

If you change `script.json`, run narrate again before check.

## The story (5 to 7 scenes, 90 to 120 words)
| Scene | Job |
|---|---|
| `hook` | The problem or result in everyday words, then "This paper from X ...", then its name |
| 2 to 4 middle scenes | The one core idea, how it works, and the main result with a real number against a real comparison |
| `catch` | One honest limitation from the paper |
| `end` | One closing sentence, usually starting with "But", saying why it still matters. It should answer the headline |

**Headline** (3 lines, 21 characters each at most, on screen from the first frame): what the paper lets you do, in plain words. A stranger must understand it without the voice. Good: "1 AI model doing / the work of 3 / inside a robot". Bad: "100 custom GPT-3s, 35 TB to 354 GB", because nobody knows why that matters.

**Tone**: a friend explaining it. Short spoken sentences, small questions ("The trick?"), everyday comparisons. Explain or avoid every technical term.

**Never**: "next post", "follow", "link in bio", "swipe", "Recap", "One paper, built piece by piece", hype words, em dashes, a person or avatar on screen.

**Honesty**: every claim must be in the paper. Say "in simulation", "after extra training" or "in their tests" when that is the case. If the headline number and the result come from different versions of the model, say so on screen.

**Who made it** (`cite`): the company if people know it ("NVIDIA, 2026"), otherwise the first author ("Zhang et al., 2024"), or both ("Zhao et al., Tencent, 2026"). The kit shows it from the first frame, on the paper page, under every scene and at the end.

## script.json
`name` (folder and file name), `short`, `title` (exact), `cite`, `arxiv` (e.g. `arXiv 2606.02800`), `headline` (3 lines), `gold` (which line is highlighted, 0 to 2), `scenes` (`id`, `say`). First id `hook`, last id `end`. Write `{shown|spoken}` when the caption and the voice differ: `{40%|forty percent}`, `{3D|three D}`. Spell names the way they sound if the voice gets them wrong: `{LoRA|Lora}`.

## scenes.js
Define `const SCENES = { hook(x, u, p) {...}, <id>(x, u) {...}, ... }`. `x` is seconds since the reel started, `u` seconds since the scene started, `p` how far the paper page has popped up (fade your drawing out with `1 - p`). Everything must be a pure function of time.

- Canvas is 540 x 960. Draw between **x 48 and 440, y 200 and 590** (hook: y 312 to 600). Titles go through `head()`. The kit draws the headline, page, captions and citations itself.
- `at('scene', 'word', n)` gives the time a word is spoken. Tie every reveal to a word.
- Something must be visible and moving within 0.3 s of every scene start, and something should change every 2 to 4 s.
- Pick **one concrete picture** (a robot arm with a cup, a little landscape) and reuse it in several scenes. Prefer drawing the thing itself to boxes with labels. No abstract node graphs.
- Helpers: `A` opacity, `X` move/scale, `R` rounded box, `T` text, `head`, `mark`, `note`, `tile`, `arrow`, `bars`, `squares`, `eo`/`io`/`bk` easing, `sg` progress, `lp` mix, `rnd` stable random. See `lib.js`.
- Colours: `C.vi` the paper's method, `C.co` rivals and problems, `C.am` and `C.cy` parts, `C.gr` finished or good, `C.hl` highlight. Text at least 14 px, normally 20 or more.
- Never draw real logos, brand characters or real people.

Voice is Kokoro `af_heart`, set in `narrate.py`. Do not change it.
