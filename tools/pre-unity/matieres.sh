#!/bin/sh
# Exports the pictures of the portable materials with Material Maker 1.8 (MIT, https://github.com/RodZill4/material-maker/releases/tag/1.8), then sorts them (matieres.py).
# MM=<material_maker.x86_64> sh tools/pre-unity/matieres.sh      needs Vulkan (a graphics card, or mesa-vulkan-drivers) and a screen (or xvfb), python3 with numpy and pillow.
# --target in full: Godot keeps -t for itself. Material Maker sometimes stays open when it has finished: it is closed once its last file is written.
set -e; cd "$(dirname "$0")/../.."; O=${BRUT:-$(mktemp -d)}; mkdir -p "$O"; [ -n "$DISPLAY" ] || { Xvfb :87 -screen 0 800x600x24 >/dev/null 2>&1 & S=$!; trap 'kill $S' EXIT; export DISPLAY=:87; sleep 2; }
for f in assets-portables/matieres/sources/*.ptex; do k=$(basename "$f" .ptex); rm -f "$O/$k".tres; timeout ${DUREE:-150} "$MM" --export-material --target "Godot/Godot 4 ORM" --output-dir "$O" --size 1024 "$PWD/$f" > "$O/$k.log" 2>&1 & p=$!
  i=0; while [ ! -s "$O/$k.tres" ] && [ $i -lt ${DUREE:-150} ]; do sleep 1; i=$((i+1)); done; sleep 1; kill $p 2>/dev/null || true; wait $p 2>/dev/null || true; [ -s "$O/$k.tres" ] && echo "$k ok" || { echo "$k: nothing written"; tail -5 "$O/$k.log"; exit 1; }; done
${PYTHON:-python3} tools/pre-unity/matieres.py "$O"
