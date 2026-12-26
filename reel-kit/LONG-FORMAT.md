# Reel kit, long format (retired 26 Dec 2026)

The old 2:30 format. Kept for reference only. Instagram reels now use `README.md` and `short/`.

Builds a narrated 9:16 explainer reel of a research paper: redrawn paper page, zoom into each part, animated diagram per part, AI voice, word-synced captions, Instagram safe zones. Output: MP4 + cover.

Everything is a single HTML canvas page (`engine.html` plus per-paper scene code), driven by one pure function `render(t)`. The MP4 is made by stepping `render(t)` frame by frame in headless Chrome.

## Requirements
Linux or macOS sandbox with Python 3, Node 18+, ffmpeg, Google Chrome (`/usr/bin/google-chrome`), Playwright for Python, and network access to GitHub and npm (not HuggingFace or Google Fonts).

```
bash setup.sh        # Kokoro voice model + IBM Plex / Source Serif fonts (cached in ~/.cache)
```

## Folder map
| Path | What |
|---|---|
| `engine.html` | Page shell, CSS palette variables, canvas helpers, caption and audio code, export hook. Do not edit per paper. |
| `parts/` | Shared JS: `head.js` (CW, `at()` word-sync helper), `view.js` (camera `viewFor`), `helpers.js` (`bars`, `chip`, `ring`, `mini`), `shared.js` (`lbl`, `box2`) |
| `examples/attention/` | Complete worked example: `reg.js` (zoom regions), `paperfn.js` (redrawn page), `scenes.js` (scenes), `n.json` (narration), `meta.json` |
| `examples/induction-heads/` | Interpretability paper, circuit diagrams |
| `examples/lora/` | Method paper with parameter counts, forward-pass diagram, bar charts |
| `examples/monosemanticity/` | Autoencoder diagram, feature tiles, evaluation bars |
| `build.py` | `python3 build.py <paper_dir>` joins parts + paper files into `<name>-reel.html` |
| `new-reel.sh` | `./new-reel.sh <name>` copies the attention example into a new folder to edit |
| `narrate.py` | `python3 narrate.py <reel.html> <n.json> <aud_dir>`: Kokoro voice, per-word timings, embeds audio and caption cues into the HTML (~2 min) |
| `check.py` | `python3 check.py <reel.html> <grid.png> <scene.frac,...> [zones]`: frame grid with optional safe-zone overlay. `3.5` = scene 3 at 50% |
| `export.py` | `python3 export.py <reel.html> <aud_dir> <out.mp4> [cover.jpg] [cover_time_s]` |

## Workflow
1. `bash setup.sh` (once per sandbox).
2. Read the paper (alphaXiv for arXiv papers, web fetch otherwise). Verify every number you will show.
3. `./new-reel.sh mypaper`, then rewrite `reg.js`, `paperfn.js`, `scenes.js`, `n.json`, `meta.json` for the new paper. Keep the same structure and helper calls as `examples/attention`.
4. `python3 build.py mypaper && node --check mypaper/chk.cjs`
5. `python3 narrate.py mypaper/<name>-reel.html mypaper/n.json mypaper/aud` (rerun after every rebuild: rebuilding resets scene durations).
6. Add up scene durations (printed by narrate.py). Must be **under 2:50**. If not, shorten `n.json` and rerun.
7. `python3 check.py ... g.png 0.5,1.9,2.9,... zones`, look at the grid, fix overlaps, rebuild, narrate again.
8. `rm -rf frames && python3 export.py ...` **in the foreground** (a backgrounded export gets killed when the call ends). Confirm with `ffprobe` that the MP4 is under 180 s.

## Design tokens (fixed)
Dark single look. Colours are semantic per reel, with a legend in the full-system and recap scenes.

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#0a0e18` | page background |
| `--stage` | `#101624` | canvas background |
| `--stage-2` | `#19213a` | panels, boxes |
| `--line` | `#2e3956` | borders |
| `--ink` | `#e9edf5` | main text |
| `--muted` | `#8f9bb5` | secondary text |
| `--paper` / `--paper-2` | `#eef0f4` / `#dde1e9` | redrawn source page |
| `--paper-ink` / `--paper-bar` | `#1b2130` / `#c2c7d2` | page text / grey body-text bars |
| `--hl` | `#f6c744` | highlight, target, goal, current caption word |
| `--mark` | `#e0522e` | highlighter on the page and mini page marker |
| `--online` | `#f0a63a` | amber role |
| `--offline` | `#4cc4dc` | cyan role |
| `--target` | `#b59af2` | violet role |
| `--loss` | `#f2766b` | coral role |

Fonts: Source Serif 4 (titles, `F.d`), IBM Plex Sans (body, `F.b`), IBM Plex Mono (diagram labels, `F.m`).
Pick the four role colours per paper (examples: attention = query amber, key cyan, value violet, score coral). Gold is always highlight/goal.

## Layout rules
- Logical canvas 540 x 960. Scene layer is drawn inside `translate(40,112) scale(0.76)`, so diagrams live in x 0..540, y ~100..580 logical. Diagram text at least 13 px.
- Captions are drawn unscaled: centre x 245, max width 380, baseline 712, at most 2 lines, 34 px weight 600, current word on a gold pill.
- Instagram safe area is x 40..450, y 112..820 on the 540 x 960 frame. Nothing important outside it.
- Header: big short title top-left, sub line, "in the paper" + section name top-right with a mini page and a red mark showing where in the page the scene zooms.

## Scene arc
Front page (redrawn, 7 s zoom in), 4 to 6 concept scenes in dependency order (each opens by zooming to its region on the page for 2.3 s then crossfades to its diagram), optional full-system scene with legend, recap scene that fades back to the page. Always one worked example with small real numbers. Each scene answers: what is it, what goes in and out, why it exists.

## Narration
**Fixed opener (required, checked by build.py):** the first scene is always `paper`, and its narration always starts with exactly `One paper, built piece by piece.` followed by one sentence naming the source, e.g. `One paper, built piece by piece. Google's twenty seventeen paper, Attention Is All You Need, which introduced the Transformer.` The last scene is always `recap` and starts with `Recap.` Concept scenes start with `First,`, `Second,`, ... in order. build.py refuses to build a reel that breaks these rules.

`n.json`: `{"scenes": {id: text}, "min": {id: seconds}}`. Voice Kokoro `am_michael`, speed 1.12, sentence by sentence. Write for the ear, mark caption-vs-speech with `{shown|spoken}`: `{512|five hundred twelve}`, `{0.14|point one four}`, `{HTTP|H T T P}`. No em dashes, no hype words. Scene length = max(min, clip + 0.9 s), so keep `min` low and let narration set the length.
`at(sceneId, shownWord, defaultSeconds, n)` returns when the n-th (0-based) occurrence of a shown word is spoken. Shown words are lowercased and stripped to `[a-z0-9.%+−-]`, so use `'0.14'` for `{0.14|...}` and avoid anchoring on sentence-final words (the period stays). Anchor every reveal to a word.

## Length and caption
Hard cap 2:50 (Instagram limits reach above 3:00). Caption is exactly two lines:
```
<Short name> paper explainer
Paper: "<exact title>", <first author> et al., <year>
```

## Checks that caught real bugs
- Rebuild resets durations: always rerun `narrate.py` after `build.py`.
- `rm -rf frames` before each export.
- Labels collide with arrows and tiles: look at the grid at late fractions of each scene.
- Anchors that do not match fall back to defaults silently: print the cue times and confirm each anchor word is found.
