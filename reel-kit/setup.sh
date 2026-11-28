#!/usr/bin/env bash
# Reel kit setup for a fresh cloud session. Safe to re-run.
set -e
pip install --break-system-packages -q kokoro-onnx soundfile numpy pillow >/dev/null 2>&1 || pip install --break-system-packages kokoro-onnx soundfile numpy pillow
mkdir -p ~/.cache/kokoro ~/.cache/reelfonts
cd ~/.cache/kokoro
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "$f" ] || curl -sSL --max-time 600 -o "$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
cd ~/.cache/reelfonts
[ -d node_modules/@fontsource/source-serif-4 ] || npm i --silent @fontsource/ibm-plex-sans @fontsource/ibm-plex-mono @fontsource/source-serif-4 >/dev/null 2>&1
python3 -c "import kokoro_onnx, soundfile, playwright; print('reel kit ready')"
ls -la ~/.cache/kokoro
