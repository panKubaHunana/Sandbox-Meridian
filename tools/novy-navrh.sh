#!/bin/bash
# Vytvoří návrh ke schválení: navrh/app = webová část Meridianu z větve navrh-<verze> v Meridian-407.
# Použití: tools/novy-navrh.sh <cesta k Meridian-407 na větvi navrh-X.Y.Z> "<krátký název>"
# Novinky (notes) se převezmou z version.json návrhu.
set -e
SRC="$1"; TITLE="$2"
cd "$(dirname "$0")/.."
tools/kopie-aplikace.sh "$SRC" navrh/app
VER=$(jq -r .version navrh/app/version.json)
python3 - "$VER" "${TITLE:-Návrh $VER}" <<'PY'
import json, sys, datetime
ver, title = sys.argv[1], sys.argv[2]
now = datetime.datetime.now().astimezone().isoformat(timespec='seconds')
notes = json.load(open('navrh/app/version.json')).get('notes', [])
json.dump({"version": ver, "branch": "navrh-" + ver, "title": title, "created": now, "notes": notes},
          open('navrh/proposal.json', 'w'), ensure_ascii=False, indent=2)
PY
echo "Hotovo: navrh/ = Meridian $VER (větev navrh-$VER). Zkontroluj navrh/proposal.json a pushni do main sandboxu."
