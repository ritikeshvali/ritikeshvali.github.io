#!/usr/bin/env bash
# usage: sudo reelq-connect <bot token>
# Saves the approval bot token, waits for you to send /start to the bot,
# saves your chat id, starts the service and sends a test message.
set -e
T="$1"; [ -n "$T" ] || { echo "usage: sudo reelq-connect <bot token>"; exit 1; }
sed -i "s|^REELQ_TG_TOKEN=.*|REELQ_TG_TOKEN=$T|" /etc/reelq.env
systemctl stop reelq 2>/dev/null || true
echo "Now open the bot in Telegram and send /start (waiting up to 3 minutes)..."
for i in $(seq 1 36); do
  C=$(curl -s "https://api.telegram.org/bot$T/getUpdates" | jq -r '[.result[] | select(.message.text=="/start") | .message.chat.id] | last // empty')
  [ -n "$C" ] && break; sleep 5; done
[ -n "$C" ] || { echo "No /start received. Run this again."; exit 1; }
sed -i "s|^REELQ_TG_CHAT_ID=.*|REELQ_TG_CHAT_ID=$C|" /etc/reelq.env
systemctl enable --now reelq
curl -s "https://api.telegram.org/bot$T/sendMessage" -d chat_id="$C" -d text="✅ reelq is connected. Drafts will arrive here with Queue / Redo / Drop. Send /status any time." >/dev/null
echo "Connected to chat $C. Service: $(systemctl is-active reelq)"
