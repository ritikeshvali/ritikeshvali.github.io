#!/usr/bin/env bash
# Sends every reel in this folder to the queue bot for approval, once each. Run as the reel user.
set -euo pipefail
# Hermes chat does not carry the bot settings, so load them here (same file the reelq service uses)
if [ -r "${REELQ_ENV:-/etc/reelq.env}" ]; then set -a; . "${REELQ_ENV:-/etc/reelq.env}"; set +a; fi
if [ -z "${REELQ_TG_TOKEN:-}" ] || [ -z "${REELQ_TG_CHAT_ID:-}" ]; then echo "STOPPED: could not read the queue bot settings in /etc/reelq.env. Nothing was sent."; exit 1; fi
HERE="$(cd "$(dirname "$0")" && pwd)"; DATA="${REELQ_HOME:-$HOME/reelq-data}"; mkdir -p "$DATA"; touch "$DATA/ready-sent.txt" "$DATA/new-format.txt"
for d in "$HERE"/*/; do
  n="$(basename "$d")"; IFS='|' read -r id title < "$d/id"
  if grep -qxF "$n" "$DATA/ready-sent.txt"; then echo "already sent: $title"; continue; fi
  w="$HOME/reels/ready-$n"; mkdir -p "$w"; cp "$d"/reel.mp4 "$d"/cover.jpg "$d"/caption.txt "$w"/
  out="$(reelq draft "$id" --title "$title" --mp4 "$w/reel.mp4" --cover "$w/cover.jpg" --caption-file "$w/caption.txt" 2>&1)" || { echo "FAILED: $title"; echo "$out"; exit 1; }
  if grep -q 'tg stub' <<< "$out"; then echo "FAILED: $title did not reach Telegram"; exit 1; fi
  echo "$n" >> "$DATA/ready-sent.txt"; grep -qxF "$id" "$DATA/new-format.txt" || echo "$id" >> "$DATA/new-format.txt"; echo "in your queue bot now: $title"
done
