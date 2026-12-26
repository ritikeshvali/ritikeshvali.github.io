---
name: catchinguponai-reels
description: Suggest research papers and build narrated Instagram explainer reels for catchinguponai, then hand each finished reel to the reelq approval queue.
---

# catchinguponai reels

Ritikesh's Instagram page catchinguponai posts narrated 9:16 paper reels of about 30 seconds.
Two tools on this machine:
- `reel-kit` at `~/reel-kit` (cloned from github.com/ritikeshvali/ritikeshvali.github.io). Read `~/reel-kit/README.md` before building anything and follow it exactly.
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

The queue bot posts approved reels on its own schedule. You never post reels yourself.

## Building one reel (only when started by the reelq worker, or he explicitly asks you to build now)
1. Read `~/reel-kit/README.md`, then `script.json` and `scenes.js` in both folders under `~/reel-kit/short/examples/`.
2. Read the paper's full text (arXiv HTML or PDF). Note every number you will use and where it is in the paper.
3. Write `~/reels/<name>/script.json` and `~/reels/<name>/scenes.js`.
4. `python3 ~/reel-kit/short/narrate.py ~/reels/<name>` until it passes.
5. `python3 ~/reel-kit/short/render.py ~/reels/<name> check` until it prints CHECK OK. Then open `~/reels/<name>/check.jpg` and look at it: fix empty frames, overlaps and anything unclear.
6. `python3 ~/reel-kit/short/render.py ~/reels/<name> film`
7. `cd ~/reels/<name> && reelq draft <id> --title "<short name>" --mp4 <name>.mp4 --cover <name>-cover.jpg --caption-file caption.txt && echo <id> >> ~/reelq-data/new-format.txt`
   This sends it to his queue bot with Queue / Queue first / Redo / Drop. Never post anything yourself.
8. If you cannot finish, run `reelq fail <id> --reason "<short reason>"` and stop.

## Ready-made reels
When he says "load the ready reels": `git -C ~/site pull -q --ff-only && bash ~/site/reelq/ready/load.sh`. It sends reels that were already made elsewhere to his queue bot for approval. Tell him what it printed.

## Old-format reels
When he says "rebuild the old queue": `git -C ~/site pull -q --ff-only && bash ~/site/reelq/rebuild-queued.sh`. Add a number at the end to do only that many ("rebuild 1 old reel" is `rebuild-queued.sh 1`). It takes queued reels in the old 2:30 format out of the queue and puts the papers back on the build list, so they are remade in the current format. Only run it when he asks. Tell him what it printed.

## Redo
A redo comes from the worker with his note in the prompt. Reuse the existing folder in ~/reels, change only what the note asks, run narrate, check and film again, and run `reelq draft` again for the same id.
