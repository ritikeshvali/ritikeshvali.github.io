#!/usr/bin/env bash
# One-time VM setup for the catchinguponai reel pipeline. Run as root. Safe to re-run.
set -euxo pipefail
U=reel; H=/home/$U
id $U 2>/dev/null || useradd -m -s /bin/bash $U
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y python3-pip python3-venv ffmpeg git curl jq unzip fonts-noto-core sqlite3
# Node 20
if ! command -v node >/dev/null || [ "$(node -v | cut -c2-3)" -lt 18 ]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y nodejs; fi
# Google Chrome
if ! command -v google-chrome >/dev/null; then
  curl -fsSL -o /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  apt-get install -y /tmp/chrome.deb; fi
# swap (B2s has 4 GB; export uses 4 Chrome pages)
[ -f /swapfile ] || { fallocate -l 4G /swapfile; chmod 600 /swapfile; mkswap /swapfile; swapon /swapfile; echo '/swapfile none swap sw 0 0' >> /etc/fstab; }
python3 -m pip install -q -U pip
pip3 install --break-system-packages -q azure-identity azure-storage-blob playwright requests kokoro-onnx soundfile numpy pillow 2>/dev/null || pip3 install -q azure-identity azure-storage-blob playwright requests kokoro-onnx soundfile numpy pillow
# reel kit + reelq, as the reel user
sudo -u $U -H bash -lc '
  set -e
  [ -d ~/site ] || git clone --depth 1 https://github.com/ritikeshvali/ritikeshvali.github.io ~/site
  (cd ~/site && git pull -q) ; ln -sfn ~/site/reel-kit ~/reel-kit
  mkdir -p ~/reels ~/reelq-data ~/.hermes/skills/catchinguponai-reels
  bash ~/reel-kit/setup.sh
'
install -m 755 /opt/reelq-src/reelq.py /usr/local/bin/reelq
for f in reelq-connect ig-connect hermes-connect; do [ -f /opt/reelq-src/$f.sh ] && install -m 755 /opt/reelq-src/$f.sh /usr/local/bin/$f; done
cp /opt/reelq-src/skill/SKILL.md $H/.hermes/skills/catchinguponai-reels/SKILL.md; chown -R $U:$U $H/.hermes
# env file (tokens filled in later by Ritikesh)
[ -f /etc/reelq.env ] || cat > /etc/reelq.env <<EOV
REELQ_HOME=$H/reelq-data
REELQ_TZ=Asia/Kolkata
REELQ_TG_TOKEN=
REELQ_TG_CHAT_ID=
EOV
chmod 640 /etc/reelq.env; chgrp $U /etc/reelq.env
grep -q REELQ_HOME $H/.bashrc || echo "set -a; . /etc/reelq.env; set +a" >> $H/.bashrc
cat > /etc/systemd/system/reelq.service <<EOS
[Unit]
Description=reelq approval bot and posting scheduler
After=network-online.target
[Service]
User=$U
EnvironmentFile=/etc/reelq.env
ExecStart=/usr/bin/python3 /usr/local/bin/reelq run
Restart=always
KillMode=process
RestartSec=15
[Install]
WantedBy=multi-user.target
EOS
systemctl daemon-reload
# Hermes (installs under the reel user, no sudo needed)
sudo -u $U -H bash -lc 'command -v hermes >/dev/null || ~/.local/bin/hermes --version >/dev/null 2>&1 || (curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash -s -- --skip-setup || curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash </dev/null) || true'
echo SETUP_DONE
