#!/bin/bash
# Zkopíruje webovou část Meridianu (to, co běží v rádiu uvnitř APK) z pracovní kopie repa Meridian-407.
# Použití: tools/kopie-aplikace.sh <cesta k Meridian-407> <cílová složka>   (app = stav rádia, navrh/app = návrh)
set -e
SRC="$1"; DST="$2"
[ -f "$SRC/index.html" ] && [ -f "$SRC/version.json" ] || { echo "V $SRC není Meridian (chybí index.html / version.json)"; exit 1; }
[ -n "$DST" ] || { echo "Chybí cílová složka"; exit 1; }
cd "$(dirname "$0")/.."
rm -rf "$DST" && mkdir -p "$DST"
cp -r "$SRC/index.html" "$SRC/dtc-cs.js" "$SRC/manifest.webmanifest" "$SRC/sw.js" "$SRC/version.json" "$SRC/assets" "$SRC/fonts" "$SRC/icons" "$DST/"
# Offline mezipaměť aplikace v sandboxu má vlastní název, aby si stav rádia a návrh navzájem nemazaly paměť.
TAG=$( [ "$DST" = app ] && echo app || echo navrh )
sed -i "s#'meridian-#'msbx-$TAG-#g" "$DST/sw.js"
grep -q 'MERIDIAN_SBX' "$DST/index.html" || echo "POZOR: tahle verze Meridianu ještě neumí rámeček sandboxu (?ram=1) – zobrazí se zmenšená."
echo "Zkopírován Meridian $(jq -r .version "$DST/version.json") do $DST/"
