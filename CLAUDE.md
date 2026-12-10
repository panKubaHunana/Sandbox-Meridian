# Pokyny pro Clauda – Sandbox Meridian

Uživatel: Jakub (tykat, česky, přehledně v tabulkách/seznamech). Sandbox = PWA rámeček rádia kolem skutečné webové části Meridianu
(repo panKubaHunana/Meridian-407: `index.html` + `assets/` + `fonts/` + `icons/` + `dtc-cs.js`; v rádiu běží uvnitř APK ve WebView).

## Pravidla (Jakubova přání)
- Nic neinstalovat do rádia a nic nenahrávat do `main` Meridian-407 bez Jakubova výslovného souhlasu. Změny rádia jdou přes **návrh ke schválení**.
- Číslování X.Y.Z: Z = detaily, Y = dokončená celá plocha, X = nová verze. Verze sandboxu = vždy stejná jako Meridian v rádiu.
- Changelog: stručně, jedna věta na řádek „Oblast: co je nového“, drobnosti (barvy, zarovnání) neuvádět. 3–5 bodů.
- Repozitáře jsou veřejné: žádná jména, telefonní čísla, adresy ani API klíče (kromě klíče Mapy.com, který už v Meridianu je).
- Rozměry 1:1 s rádiem: obrazovka 768 × 1024, firmware QF dává aplikaci jen okno 768 × 710 (lišty 160 + 154 px), 1 dp = 1 px. Rádio = Android 10 (API 29).
- Při vydání verze vždy záloha (zip do souborů projektu `zalohy/`, větev `zaloha-meridian-X.Y.Z` v Meridian-407).

## Nový návrh (úprava Meridianu)
1. V Meridian-407 vytvoř větev `navrh-X.Y.Z` z main, udělej změny, zvyš `version` ve `version.json` a napiš `notes` (= changelog, který rádio ukáže při aktualizaci) + `CHANGELOG.md`. Push jen té větve – `android.yml` ji zkušebně sestaví (nic nevydá). Počkej na zelenou.
2. Tady: `tools/novy-navrh.sh <cesta k Meridian-407 na větvi navrh-X.Y.Z> "<krátký název>"` → vznikne `navrh/app/` a `navrh/proposal.json` (notes z version.json). Kořen `app/` neměň. Commit + push do main sandboxu.
3. Sandbox Jakubovi ohlásí „Návrh X ke schválení“, náhled je na `./?navrh`. **Schválit a nahrát** → úkol „Schválit návrh X.Y.Z“ v Meridian-407 → `approve.yml` sloučí větev do main a spustí `android.yml` → Release vX.Y.Z → rádio nabídne aktualizaci.
4. `sync.yml` tady pak (do 30 min) zkopíruje main do `app/`, zvýší verzi sandboxu a smaže `navrh/`.
5. Připomínky přijdou jako úkol „Připomínky k návrhu X“ v tomto repu → uprav větev, znovu `tools/novy-navrh.sh` (nové `created`), push.

## Úkoly „Sandbox: …“ (Odeslat změny)
- V těle je seznam změn a JSON: `set` = změněné volby `meridian.set.v1` (klíče jako `SET_DEF` v index.html), `left` = rozložení Diagnostiky v mřížce 24 × `rows`, `page` = plocha.
- Změny promítni do Meridianu přes nový návrh (výchozí hodnoty `SET_DEF`, výchozí Diagnostika `leftDef()`), úkol zavři s odkazem na návrh.

## Změny jen v sandboxu (rámeček, lišta)
- Uprav `sandbox.js` / `sandbox.css`, zvyš `build` ve `version.json` i `SBX_BUILD` v `sandbox.js` a `CACHE` v `sw.js` (`msbx-shell-<verze>-b<build>`); verzi neměň. Do `notes` napiš „Sandbox: …“.
- Rámeček potřebuje v Meridianu režim `?ram=1` a objekt `globalThis.MERIDIAN_SBX` (page, rows, types, set, setDef, layout, leftDef, sim, click, key) – neodstraňovat.

## Kontrola
- Lokálně: `python3 -m http.server` v kořeni sandboxu + Playwright (okno 430 × 932 a 1180 × 820): `MERIDIAN_SBX` existuje, v iframe `innerWidth 768 × innerHeight 710`, `#screen` má `scale(1)`, žádné chyby v konzoli.
- GitHub Pages: https://pankubahunana.github.io/Sandbox-Meridian/ (z kontejneru github.io nemusí být dostupné).
