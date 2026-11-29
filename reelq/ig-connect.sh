#!/usr/bin/env bash
# usage: sudo ig-connect <instagram long-lived access token>
# Saves the token, looks up the Instagram account id, turns on auto-posting every 6 hours.
set -e
T="$1"; [ -n "$T" ] || { echo "usage: sudo ig-connect <instagram access token>"; exit 1; }
R=$(curl -s "https://graph.instagram.com/v21.0/me?fields=user_id,username&access_token=$T")
U=$(echo "$R" | jq -r '.user_id // .id // empty'); N=$(echo "$R" | jq -r '.username // empty')
[ -n "$U" ] || { echo "Token rejected: $R"; exit 1; }
for kv in "REELQ_IG_TOKEN=$T" "REELQ_IG_USER_ID=$U" "REELQ_AUTOPOST_EVERY_H=${EVERY_H:-6}" "REELQ_AUTOPOST_ANCHOR=${ANCHOR:-09:00}"; do
  k=${kv%%=*}; sed -i "/^$k=/d" /etc/reelq.env; echo "$kv" >> /etc/reelq.env; done
systemctl restart reelq
echo "Connected to @$N (id $U). Auto-posting every ${EVERY_H:-6} h from ${ANCHOR:-09:00} IST. Service: $(systemctl is-active reelq)"
