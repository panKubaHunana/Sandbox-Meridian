# Sandbox Meridian

Zkušební kopie aplikace **Meridian** z autorádia Peugeot 407 SW (Hizpo, 768 × 1024) jako PWA pro iPhone a iPad.
Na rozdíl od sandboxu Dash 407 tady běží **přímo skutečná aplikace** (stejné soubory jako uvnitř APK v rádiu), jen kolem ní je rámeček rádia.

## Co sandbox kopíruje

| Oblast | V sandboxu |
|---|---|
| Obrazovka | 768 × 1024 px, lišty výrobce nahoře 160 px a dole 154 px (firmware QF), okno Meridianu 768 × 710 – přesně jako v autě |
| Aplikace | složka `app/` = webová část Meridianu z repa [Meridian-407](https://github.com/panKubaHunana/Meridian-407) (main), srovnává se sama každých 30 min |
| Plochy | Domů, Navigace, Diagnostika, Kniha vozu, Klimatizace, Nastavení – všechno, co umí Meridian |
| Úpravy | Upravit plochu (Diagnostika), Nastavení, Kniha vozu – ukládá se v prohlížeči |
| Lišta výrobce | tlačítka Domů a Zpět fungují jako v rádiu; ostatní ikony jsou jen obrázek |
| Data | ukázková data a simulace jízdy (tlačítko *Simulace*), GPS a počasí telefonu |

Co sandbox **neumí** (jen v rádiu): CAN box, OBD přes Bluetooth, spouštění aplikací rádia, plovoucí okno Mapy.com, hlasitost a jas rádia, uložení Excelu do rádia.

## Instalace na iPhone / iPad

1. V Safari otevři **https://pankubahunana.github.io/Sandbox-Meridian/**
2. Sdílet → **Přidat na plochu** → Přidat.
3. Spusť z plochy (celá obrazovka, funguje i offline).

## Lišta pod obrazovkou

| Tlačítko | Co udělá |
|---|---|
| **Návrh X ke schválení** | objeví se, když Claude připraví novou verzi – náhled, schválení, připomínky |
| **Odeslat změny** | seznam tvých změn proti výchozímu stavu (Nastavení, rozložení Diagnostiky) + poznámka → úkol na GitHubu / Sdílet / Kopírovat |
| **Aktualizace** | kontrola nové verze sandboxu a posledního vydání pro rádio |
| **Simulace** | přepíná ukázková data (jízda, stání…) |
| **Upravit plochu** | režim úprav widgetů (jako dlouhé podržení v rádiu) |
| **Lišty rádia** | skryje lišty výrobce – Meridian bude na telefonu větší (okno zůstává 768 × 710) |
| **Stav rádia** | vrátí Nastavení a rozložení na výchozí stav (jízdy, tankování a servis zůstanou) |

## Návrhy ke schválení

1. Claude připraví novou verzi Meridianu ve větvi `navrh-X.Y.Z` (GitHub ji zkušebně sestaví, nic nevydá) a nahraje ji sem do složky `navrh/`.
2. Sandbox ohlásí **Návrh X ke schválení**. V náhledu je žlutý pruh *NÁHLED NÁVRHU*.
3. **Schválit a nahrát** otevře předvyplněný úkol v Meridian-407 – klepneš na *Create* a dál se vše udělá samo:
   návrh se sloučí, sestaví se APK, vznikne vydání na GitHubu a **rádio při startu nabídne aktualizaci** s changelogem.
4. **Připomínky** pošlou návrh zpět Claudovi (úkol v tomto repu), do rádia se nic nenahraje.
5. Do 30 minut po vydání se sandbox sám přepne na novou verzi (`navrh/` zmizí).

## Aktualizace

Při spuštění (a každých 30 min) se sandbox podívá na `version.json`. Když je novější, nabídne **Stáhnout a nainstalovat**
a po restartu ukáže *Co je nového*. Verze sandboxu je vždy stejná jako verze Meridianu v rádiu; změny jen v sandboxu zvyšují skryté sestavení.

## Soubory

| Soubor | Účel |
|---|---|
| `index.html`, `sandbox.css`, `sandbox.js` | rámeček rádia a lišta sandboxu |
| `app/` | Meridian = stav rádia (kopie z Meridian-407, nic tu ručně neupravovat) |
| `navrh/` | návrh ke schválení: `navrh/app/` + `navrh/proposal.json` (jen když nějaký čeká) |
| `version.json` | verze sandboxu (= Meridian), sestavení, novinky |
| `tools/kopie-aplikace.sh`, `tools/novy-navrh.sh` | kopie aplikace a příprava návrhu |
| `.github/workflows/sync.yml` | každých 30 min srovná `app/` s Meridianem a po vydání smaže `navrh/` |
| `sw.js` | offline režim |

Písma Roboto a Material Icons (Apache 2.0), Inter (SIL OFL). Mapy © Mapy.com / Seznam.cz, počasí Open-Meteo.
