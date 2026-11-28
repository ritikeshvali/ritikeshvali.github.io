#!/usr/bin/env bash
# usage: ./new-reel.sh <name>   -> creates ./<name>/ from the attention example, ready to edit
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$1" && cp "$KIT"/examples/attention/{reg.js,paperfn.js,scenes.js,n.json,meta.json} "$1"/
echo "created $1/. Edit reg.js, paperfn.js, scenes.js, n.json, meta.json, then: python3 $KIT/build.py $1"
