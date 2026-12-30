#!/usr/bin/env bash
# Hammasini qayta yasash: yozuv rasmlari -> Blender (manba/ papkasidagi suratlar bilan) -> js/models.js
# Ishga tushirish (Git Bash):  bash korzinka/blender/yasash.sh
set -e
cd "$(dirname "$0")"
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
EDGE="${EDGE:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
B="${BUILD_DIR:-$PWD/build}"; mkdir -p "$B"; B="$(cygpath -m "$B")"

shot() { "$EDGE" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --user-data-dir="$B/edge-$1" --window-size="$2,$3" --screenshot="$B/$1.png" "file:///$B/$1.html" >/dev/null 2>&1; }
if [ "$1" != "faqat-blender" ]; then
  node textures.mjs "$B"
  shot signs 2048 3072 & shot floor 1024 1024 & shot wood 512 512 & shot street 2048 768 & wait
  rm -rf "$B"/edge-*
fi
"$BLENDER" --background --factory-startup --python yasash.py -- "$B" 2>&1 | grep -E "^(OK|XATO|Error|Traceback|  File|\w*Error)|Warning: .*color" || true
node -e '
const fs=require("fs"),g=fs.readFileSync(process.argv[1]+"/dokon.glb");
fs.writeFileSync("../js/models.js","// Blenderdan avtomatik yasalgan fayl (blender/yasash.sh). Qo\u0027lda tahrirlanmaydi.\nwindow.DOKON_GLB=\""+g.toString("base64")+"\";\n");
fs.copyFileSync(process.argv[1]+"/korzinka.blend","korzinka.blend");
console.log("dokon.glb:",(g.length/1e6).toFixed(2),"MB");' "$B"
