#!/usr/bin/env bash
# Run as root on a fresh Ubuntu VM: fetches reelq from this repo and runs setup.
set -e
B=https://raw.githubusercontent.com/ritikeshvali/ritikeshvali.github.io/master/reelq
mkdir -p /opt/reelq-src/skill && cd /opt/reelq-src
curl -fsSL "$B/reelq.py" -o reelq.py
curl -fsSL "$B/skill/SKILL.md" -o skill/SKILL.md
curl -fsSL "$B/setup-vm.sh" -o setup-vm.sh
curl -fsSL "$B/reelq-connect.sh" -o reelq-connect.sh
curl -fsSL "$B/ig-connect.sh" -o ig-connect.sh
curl -fsSL "$B/hermes-connect.sh" -o hermes-connect.sh
bash setup-vm.sh > /var/log/reel-setup.log 2>&1
