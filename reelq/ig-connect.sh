#!/usr/bin/env bash
# usage: sudo ig-connect <access token> [instagram account id]
# Works with an Instagram-login token (graph.instagram.com) or a system-user token
# from the Unified login setup (graph.facebook.com). Turns on auto-posting every 6 h.
set -e
T="$1"; ID="$2"; [ -n "$T" ] || { echo "usage: sudo ig-connect <token> [instagram account id]"; exit 1; }
API=""; U=""; N=""
R=$(curl -s "https://graph.instagram.com/v21.0/me?fields=user_id,username&access_token=$T")
U=$(echo "$R" | jq -r '.user_id // empty'); N=$(echo "$R" | jq -r '.username // empty')
[ -n "$U" ] && API="https://graph.instagram.com/v21.0"
if [ -z "$API" ]; then
  FB="https://graph.facebook.com/v21.0"
  if [ -z "$ID" ]; then   # find the Instagram account through the token's pages / business
    ID=$(curl -s "$FB/me/accounts?fields=instagram_business_account&access_token=$T" | jq -r '[.data[]?.instagram_business_account.id // empty][0] // empty')
  fi
  if [ -z "$ID" ]; then
    BIZ=$(curl -s "$FB/me/businesses?access_token=$T" | jq -r '.data[0].id // empty')
    [ -n "$BIZ" ] && ID=$(curl -s "$FB/$BIZ/owned_instagram_accounts?access_token=$T" | jq -r '.data[0].id // empty')
  fi
  [ -n "$ID" ] || { echo "Could not find the Instagram account id. Run again as: ig-connect <token> <instagram account id>"; exit 1; }
  R=$(curl -s "$FB/$ID?fields=username&access_token=$T"); N=$(echo "$R" | jq -r '.username // empty')
  [ -n "$N" ] || { echo "Token or id rejected: $R"; exit 1; }
  U=$ID; API=$FB
fi
for kv in "REELQ_IG_TOKEN=$T" "REELQ_IG_USER_ID=$U" "REELQ_IG_API=$API" "REELQ_AUTOPOST_EVERY_H=${EVERY_H:-6}" "REELQ_AUTOPOST_ANCHOR=${ANCHOR:-09:00}"; do
  k=${kv%%=*}; sed -i "/^$k=/d" /etc/reelq.env; echo "$kv" >> /etc/reelq.env; done
systemctl restart reelq
echo "Connected to @$N (id $U) via $API. Auto-posting every ${EVERY_H:-6} h from ${ANCHOR:-09:00} IST. Service: $(systemctl is-active reelq)"
