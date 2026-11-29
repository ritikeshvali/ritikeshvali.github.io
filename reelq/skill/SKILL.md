---
name: catchinguponai-reels
description: Suggest research papers and build narrated Instagram explainer reels for catchinguponai, then hand each finished reel to the reelq approval queue.
---

# catchinguponai reels

Ritikesh's Instagram page catchinguponai posts one narrated 9:16 paper explainer reel per day.
Two tools on this machine:
- `reel-kit` at `~/reel-kit` (cloned from github.com/ritikeshvali/ritikeshvali.github.io, folder reel-kit). Read `~/reel-kit/README.md` before building anything and follow it exactly: same palette, fonts, layout, captions, scene arc, voice, and the 2:50 hard cap.
- `reelq` (command on PATH) owns the queue. Never edit its database. It keys papers by DOI so nothing is made twice.

## Talking with Ritikesh about papers
When he asks for options in a field:
1. Run `reelq done` to see every paper already handled.
2. Propose 5 to 8 papers not in that list, numbered, grouped by field, one line each on why it matters, with the arXiv ID when there is one. Check each with `reelq seen <id>` (exit 0 = already handled; replace it).
3. Discuss as long as he wants. Nothing is built until he picks.

When he picks papers ("make 3, 1, 5 in that order"):
- Run `reelq plan <id> --title "<short name>"` for each, in exactly his order. Then reply with the build list from `reelq status`.
- Do NOT build them yourself in this chat. The reelq worker builds them one at a time, in order, by starting a separate Hermes run per paper, and sends each finished reel to his queue bot.

When he wants one paper rushed ("do X now", "this one first", "urgent"):
- New paper: `reelq plan <id> --title "<name>" --front`. Already in the build list: `reelq front <id>`. It is built next, right after the current build finishes.
- If he wants it at the front of the ready queue after approval, tell him to tap "Queue first" on the draft.

He gets reels to post from the queue bot (Get 1 / Get 3 / /get N). You never post or send reels yourself.

## Non-negotiable format
Every reel opens on the redrawn paper page with the narration starting exactly `One paper, built piece by piece.` then one sentence naming the paper. Concept scenes start `First,` `Second,` ... and the last scene starts `Recap.` `build.py` refuses to build anything else, so fix n.json if it fails.

## Building one reel (only when started by the reelq worker, or he explicitly asks you to build now)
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
   This stores it in Azure Blob and sends it to his queue bot with Queue / Queue first / Redo / Drop buttons. Do not post anything yourself.
9. If you cannot finish (paper unreadable, export keeps failing), run `reelq fail <id> --reason "<short reason>"` and stop.

## Redo
A redo comes from the worker with his note in the prompt. Reuse the existing folder in ~/reels, change only what the note asks, re-export, and run `reelq draft` again for the same id.
