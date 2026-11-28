---
name: catchinguponai-reels
description: Suggest research papers and build narrated Instagram explainer reels for catchinguponai, then hand each finished reel to the reelq approval queue.
---

# catchinguponai reels

Ritikesh's Instagram page catchinguponai posts one narrated 9:16 paper explainer reel per day.
Two tools on this machine:
- `reel-kit` at `~/reel-kit` (cloned from github.com/ritikeshvali/ritikeshvali.github.io, folder reel-kit). Read `~/reel-kit/README.md` before building anything and follow it exactly: same palette, fonts, layout, captions, scene arc, voice, and the 2:50 hard cap.
- `reelq` (command on PATH) owns the queue. Never edit its database. It keys papers by DOI so nothing is made twice.

## Suggesting papers
When asked for papers (or by the daily job):
1. Run `reelq done` to see every paper already handled.
2. Propose 5 to 8 papers not in that list, grouped by field (RL, interpretability, world models, LLM training, systems...), one line each on why it matters. Use the arXiv ID when there is one.
3. For each one you list, check `reelq seen <arxiv id or DOI>`; exit code 0 means already handled, so drop it and pick another.
4. When he picks some, run `reelq suggest <id> --title "<short name>"` for each, then build them one at a time.

## Building one reel
1. Read the paper (arXiv PDF or HTML). Verify every number you will show.
2. `cd ~/reels && ~/reel-kit/new-reel.sh <name>` and rewrite reg.js, paperfn.js, scenes.js, n.json, meta.json using `~/reel-kit/examples/*` as patterns.
3. `python3 ~/reel-kit/build.py <name> && node --check <name>/chk.cjs`
4. `python3 ~/reel-kit/narrate.py <name>/<name>-reel.html <name>/n.json <name>/aud`; total of the printed durations must be under 170 s, else shorten n.json and rerun.
5. `python3 ~/reel-kit/check.py <name>/<name>-reel.html <name>/g.png 0.5,1.9,2.9,3.9,4.9,5.9 zones`, look at the image, fix overlaps (rebuild, narrate again).
6. `cd <name> && rm -rf frames && python3 ~/reel-kit/export.py <name>-reel.html aud <name>.mp4 <name>-cover.jpg 3.2`; check with ffprobe that it is under 180 s.
7. Write the caption file, exactly two lines:
   ```
   <Short name> paper explainer
   Paper: "<exact title>", <first author> et al., <year>
   ```
8. `reelq draft <id> --title "<short name>" --mp4 <name>.mp4 --cover <name>-cover.jpg --caption-file caption.txt`
   This sends the reel to his approval bot with Queue / Redo / Drop buttons. Do not post anything yourself.

## Redo
If asked to redo a paper with a note, change only what the note asks, rebuild, and run `reelq draft` again for the same id.
