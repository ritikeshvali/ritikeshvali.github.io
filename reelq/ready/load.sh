#!/usr/bin/env bash
# Sends every reel in this folder to the queue bot for approval, once each. Run as the reel user.
# usage: load.sh [name]   (a folder name, e.g. cosmos-3, sends that one again even if it was sent before)
set -euo pipefail
# Hermes chat does not carry the bot settings, so load them here (same file the reelq service uses)
if [ -r "${REELQ_ENV:-/etc/reelq.env}" ]; then set -a; . "${REELQ_ENV:-/etc/reelq.env}"; set +a; fi
if [ -z "${REELQ_TG_TOKEN:-}" ] || [ -z "${REELQ_TG_CHAT_ID:-}" ]; then echo "STOPPED: could not read the queue bot settings in /etc/reelq.env. Nothing was sent."; exit 1; fi
HERE="$(cd "$(dirname "$0")" && pwd)"; DATA="${REELQ_HOME:-$HOME/reelq-data}"; mkdir -p "$DATA"; touch "$DATA/ready-sent2.txt" "$DATA/new-format.txt"
ONLY="${1:-}"
for d in "$HERE"/*/; do
  n="$(basename "$d")"; if [ -n "$ONLY" ] && [ "$n" != "$ONLY" ]; then continue; fi
  IFS='|' read -r id title < "$d/id"
  if [ -z "$ONLY" ] && grep -qxF "$n" "$DATA/ready-sent2.txt"; then echo "already sent: $title"; continue; fi
  w="$HOME/reels/ready-$n"; mkdir -p "$w"; cp "$d"/reel.mp4 "$d"/cover.jpg "$d"/caption.txt "$w"/
  python3 "$HERE/../forget-old-video.py" "$id" >/dev/null   # or the bot would post the old copy
  out="$(reelq draft "$id" --title "$title" --mp4 "$w/reel.mp4" --cover "$w/cover.jpg" --caption-file "$w/caption.txt" 2>&1)" || { echo "FAILED: $title"; echo "$out"; exit 1; }
  grep -i "blob" <<< "$out" || echo "(video will be uploaded when it is posted)"
  if grep -q 'tg stub' <<< "$out"; then echo "FAILED: $title did not reach Telegram"; exit 1; fi
  echo "$n" >> "$DATA/ready-sent2.txt"; grep -qxF "$id" "$DATA/new-format.txt" || echo "$id" >> "$DATA/new-format.txt"; echo "in your queue bot now: $title"
done
