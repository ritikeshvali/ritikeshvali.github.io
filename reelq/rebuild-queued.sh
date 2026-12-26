#!/usr/bin/env bash
# Moves every queued old-format reel back to the build list, so it is remade in the current format. Run as the reel user.
set -euo pipefail
DATA="${REELQ_HOME:-$HOME/reelq-data}"; mkdir -p "$DATA"; touch "$DATA/new-format.txt"; k=0
while IFS=$'\t' read -r doi status title; do
  [ "$status" = queued ] || continue
  new=0; while read -r id; do [ -n "$id" ] && [[ "${doi,,}" == *"${id,,}"* ]] && new=1; done < "$DATA/new-format.txt"
  [ $new = 1 ] && { echo "keeping (new format): $title"; continue; }
  reelq record "$doi" --title "$title" --status dropped >/dev/null; reelq plan "$doi" --title "$title" >/dev/null; echo "will be rebuilt: $title"; k=$((k+1))
done < <(reelq done)
echo "$k reel(s) moved to the build list"
