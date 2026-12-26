#!/usr/bin/env bash
# usage: rebuild-queued.sh [how many]   (default: all)
# Moves queued old-format reels back to the build list, so they are remade in the current format. Run as the reel user.
set -euo pipefail
MAX="${1:-9999}"
DATA="${REELQ_HOME:-$HOME/reelq-data}"; mkdir -p "$DATA"; touch "$DATA/new-format.txt"; k=0
while IFS=$'\t' read -r doi status title; do
  [ "$status" = queued ] || continue
  [ "$k" -lt "$MAX" ] || continue
  new=0; while read -r id; do [ -n "$id" ] && [[ "${doi,,}" == *"${id,,}"* ]] && new=1; done < "$DATA/new-format.txt"
  [ $new = 1 ] && { echo "keeping (new format): $title"; continue; }
  python3 "$(dirname "$0")/forget-old-video.py" "$doi" >/dev/null   # or the bot would post the old copy
  reelq record "$doi" --title "$title" --status dropped >/dev/null; reelq plan "$doi" --title "$title" >/dev/null; echo "will be rebuilt: $title"; k=$((k+1))
done < <(reelq done)
echo "$k reel(s) moved to the build list"
