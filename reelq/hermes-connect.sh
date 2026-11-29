#!/usr/bin/env bash
# usage: sudo hermes-connect <hermes telegram bot token>
# Connects Hermes (running as the reel user) to Telegram, allowlists only your
# chat (the same one reelq uses), and runs the gateway as a service that survives reboots.
set -e
T="$1"; [ -n "$T" ] || { echo "usage: sudo hermes-connect <hermes bot token>"; exit 1; }
. /etc/reelq.env
[ -n "$REELQ_TG_CHAT_ID" ] || { echo "run reelq-connect first"; exit 1; }
E=/home/reel/.hermes/.env; touch $E; chown reel:reel $E; chmod 600 $E
sed -i '/^TELEGRAM_BOT_TOKEN=/d; /^TELEGRAM_ALLOWED_USERS=/d' $E
printf 'TELEGRAM_BOT_TOKEN=%s\nTELEGRAM_ALLOWED_USERS=%s\n' "$T" "$REELQ_TG_CHAT_ID" >> $E
loginctl enable-linger reel
U=$(id -u reel)
sudo -u reel -H env XDG_RUNTIME_DIR=/run/user/$U bash -lc 'hermes gateway install >/dev/null 2>&1 || true; hermes gateway restart 2>/dev/null || hermes gateway start; sleep 8; hermes gateway status 2>&1 | tail -6'
