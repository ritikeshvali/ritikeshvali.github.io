#!/bin/bash
# Runs on the VM as root (started by update-vm.sh). Installs the latest queue bot and posts once a day at 19:00.
set -e
BIN="${BIN:-/usr/local/bin/reelq}"; ENVF="${ENVF:-/etc/reelq.env}"; SRC="${SRC:-https://raw.githubusercontent.com/ritikeshvali/ritikeshvali.github.io/master/reelq/reelq.py}"
N=$(mktemp); curl -fsSL "$SRC" -o "$N"
/usr/bin/python3 -c "import ast,sys; ast.parse(open(sys.argv[1]).read())" "$N"
grep -q "never keep an older video" "$N" || { echo "STOPPED: the downloaded bot is not the fixed version yet. Try again in 5 minutes."; exit 1; }
cp -p "$BIN" "$BIN.bak"; cp -p "$ENVF" "$ENVF.bak"
install -m 755 "$N" "$BIN"
sed -i '/^REELQ_AUTOPOST_EVERY_H=/d; /^REELQ_AUTOPOST_ANCHOR=/d' "$ENVF"
[ -z "$(tail -c1 "$ENVF")" ] || echo >> "$ENVF"
printf 'REELQ_AUTOPOST_EVERY_H=24\nREELQ_AUTOPOST_ANCHOR=19:00\n' >> "$ENVF"
systemctl restart reelq; sleep 6
if [ "$(systemctl is-active reelq)" = active ]; then echo "DONE: bot updated, posting once a day at 19:00"
else cp -p "$BIN.bak" "$BIN"; cp -p "$ENVF.bak" "$ENVF"; systemctl restart reelq; echo "FAILED: put the old bot back"; journalctl -u reelq -n 15 --no-pager | grep -vi token; fi
echo "Disk:"; df -h / | tail -1
