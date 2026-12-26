#!/usr/bin/env bash
# Sends every reel in this folder to the queue bot for approval, once each. Run as the reel user.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; DATA="${REELQ_HOME:-$HOME/reelq-data}"; mkdir -p "$DATA"; touch "$DATA/ready-loaded.txt" "$DATA/new-format.txt"
for d in "$HERE"/*/; do
  n="$(basename "$d")"; IFS='|' read -r id title < "$d/id"
  if grep -qxF "$n" "$DATA/ready-loaded.txt"; then echo "already loaded: $title"; continue; fi
  w="$HOME/reels/ready-$n"; mkdir -p "$w"; cp "$d"/reel.mp4 "$d"/cover.jpg "$d"/caption.txt "$w"/
  reelq draft "$id" --title "$title" --mp4 "$w/reel.mp4" --cover "$w/cover.jpg" --caption-file "$w/caption.txt"
  echo "$n" >> "$DATA/ready-loaded.txt"; echo "$id" >> "$DATA/new-format.txt"; echo "sent for approval: $title"
done
