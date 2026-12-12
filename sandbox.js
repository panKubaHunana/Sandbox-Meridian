'use strict';
/* Sandbox Meridian: rámeček rádia kolem skutečné aplikace Meridian (složka app/ = stav rádia, navrh/app/ = návrh ke schválení),
   lišta sandboxu, odeslání změn Claudovi, aktualizace a schválení návrhu. Vzor: Sandbox Dash 407. */

const SBX_VERSION = '5.4.1';   // vždy stejné číslo jako Meridian v rádiu
const SBX_BUILD = 2;           // skryté sestavení: zvýšit při změně jen v sandboxu (spolu s build ve version.json)
const SANDBOX_REPO = 'panKubaHunana/Sandbox-Meridian';
const RADIO_REPO = 'panKubaHunana/Meridian-407';
const SCREEN_W = 768, SCREEN_H = 1024, WIN_H = 710, TOP_BAR = 160, BOTTOM_BAR = 154;
const IS_PROPOSAL = new URLSearchParams(location.search).has('navrh');
const APP_DIR = IS_PROPOSAL ? 'navrh/app/' : 'app/';

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const prefs = Object.assign({ bars: true }, (() => { try { return JSON.parse(localStorage.getItem('msbx.prefs')) || {}; } catch (e) { return {}; } })());
const savePrefs = () => { try { localStorage.setItem('msbx.prefs', JSON.stringify(prefs)); } catch (e) { /* plné úložiště */ } };
const api = () => { try { return $('app').contentWindow.MERIDIAN_SBX || null; } catch (e) { return null; } };
let appVer = null; // verze Meridianu ve složce app/ (nebo navrh/app/)

function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function cmpVer(a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; } return 0; }
function copyText(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => toast('Zkopírováno – vlož do chatu s Claudem'), () => fallbackCopy(t));
  else fallbackCopy(t);
}
function fallbackCopy(t) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast('Zkopírováno'); } catch (e) { /* bez schránky */ } a.remove(); }
function openIssue(repo, title, body) {
  let url = `https://github.com/${repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  if (url.length > 7800) { copyText(body); url = `https://github.com/${repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent('(Text je ve schránce – vlož ho sem.)')}`; alert('Text je dlouhý, zkopíroval se do schránky. Na GitHubu ho vlož do popisu úkolu.'); }
  window.open(url, '_blank');
}

/* ---------- Měřítko: obrazovka rádia se vejde do telefonu / iPadu ---------- */
function layoutStage() {
  const st = $('stage'), wrap = $('radioWrap'), r = $('radio'), bar = $('sbx');
  const sh = prefs.bars ? SCREEN_H : WIN_H;
  const vw = innerWidth, vh = innerHeight, landscape = vw > vh * 1.05;
  st.className = landscape ? 'landscape' : 'portrait';
  const cs = getComputedStyle(st);
  const padV = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), padH = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  let sc;
  if (landscape) sc = Math.min((vh - padV - 8) / sh, (vw - padH - 240) / SCREEN_W);
  else sc = Math.min((vw - padH - 8) / SCREEN_W, (vh - padV - Math.max(bar.offsetHeight, 96) - 20) / sh);
  sc = Math.max(0.2, Math.min(sc, 1.5));
  wrap.style.width = SCREEN_W * sc + 'px'; wrap.style.height = sh * sc + 'px';
  wrap.style.marginTop = landscape ? '0' : '6px';
  r.style.transform = `scale(${sc})`;
}

/* ---------- Lišty výrobce (firmware QF – Meridian je neovládá, jen tlačítka Domů / Zpět posílají událost) ---------- */
// 5.3.0: od této verze kreslí horní lištu Meridian sám (služba přístupnosti, BarService.kt) – 6 tlačítek ve stylu Domů,
// pozadí podle Nastavení › Vzhled aplikace › Pozadí, tapeta navazuje na obrazovku pod lištou (stejný výpočet jako v BarService).
const MBAR = [['apps', '#B07CFF', '<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>', 'Aplikace'], ['home', '#C9D2DD', '<path d="M4 11.5L12 4.5l8 7M6.5 9.5V19h11V9.5"/>', 'Domů'],
  ['prev', '#FF4E8A', '<path d="M6 5v14M18 5l-9 7 9 7z"/>', 'Předchozí skladba'], ['next', '#FF4E8A', '<path d="M18 5v14M6 5l9 7-9 7z"/>', 'Další skladba'],
  ['aset', '#2ED3C9', '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>', 'Nastavení Androidu'],
  ['back', '#4FA3FF', '<path d="M10 5L4 11l6 6M4 11h11a5 5 0 010 10h-3"/>', 'Zpět']];
function renderMeridianBar(tb) {
  if (tb.dataset.m !== '1') {
    tb.dataset.m = '1';
    tb.innerHTML = '<div class="mbar">' + MBAR.map(([k, c, ic, n]) => `<button class="mdk" type="button" data-mk="${k}" style="--c:${c}" title="${n}" aria-label="${n}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic}</svg></button>`).join('') + '</div>';
    tb.onclick = e => {
      const b = e.target.closest('[data-mk]'); if (!b) return; const k = b.dataset.mk, M = api();
      if (k === 'apps' || k === 'home' || k === 'back') { if (M) M.key(k); }
      else toast({ prev: 'V autě: předchozí skladba (YouTube Music)', next: 'V autě: další skladba (YouTube Music)', aset: 'V autě: otevře Nastavení Androidu' }[k]);
    };
  }
  const M = api(), bg = (M && M.set && M.set().bg) || 'kov';
  tb.className = 'mb-' + bg + (cmpVer(appVer, '5.3.1') >= 0 ? ' v531' : '') + (cmpVer(appVer, '5.4.2') >= 0 ? ' v542' : ''); // 5.4.2: 6 tlačítek rovnoměrně // 5.3.1: černá lišta s chromovými tlačítky (4 vlevo, 2 vpravo)
  if (bg === 'kov') tb.style.backgroundImage = `linear-gradient(rgba(0,0,0,.27),rgba(0,0,0,0)),url(${APP_DIR}assets/wallpaper.jpg)`; else tb.style.backgroundImage = '';
}
function renderBars() {
  $('radio').classList.toggle('nobars', !prefs.bars);
  const tb = $('topbar');
  if (appVer && cmpVer(appVer, '5.3.0') >= 0) { renderMeridianBar(tb); return; }
  if (tb.dataset.m) { delete tb.dataset.m; tb.className = ''; tb.style.backgroundImage = ''; tb.onclick = null; }
  const t = new Date().toLocaleTimeString('cs-CZ', { hour: 'numeric', minute: '2-digit' });
  $('topbar').innerHTML = `<div class="status"><span class="mi">battery_charging_full</span><span>12,7V</span><span class="mi">volume_up</span><span style="margin-left:-10px">2</span><span>${t}</span>` +
    `<div class="r"><span class="mi">bluetooth</span><span style="font-size:13px;line-height:12px;text-align:center">4G<br>⇅</span><span class="mi">signal_cellular_alt</span><span class="mi">battery_full</span><span class="mi">sd_storage</span></div></div>` +
    '<div class="apps">' + [['filter_vintage', '#F4511E'], ['navigation', '#1E7BE0'], ['school', '#F57C00'], ['music_note', '#E53935'], ['headset', '#3F51B5'], ['radio', '#1976D2'], ['power_settings_new', '#43A047'], ['filter_none', '#1E88E5']]
      .map(([ic, col]) => `<div class="app"><span class="mi" style="color:${col}">${ic}</span></div>`).join('') + '</div>';
  const bb = $('bottombar');
  if (!bb.dataset.ok) {
    bb.dataset.ok = 1;
    bb.innerHTML = '<div class="side" style="left:0"><span class="mi" data-key="home" title="Domů">home</span><span class="mi" data-key="back" title="Zpět">undo</span></div>' +
      '<div class="temp" style="left:110px"><div class="tri up"></div><div class="tbox">24.0°C</div><div class="tri down"></div></div>' +
      '<div class="lbl" style="left:200px">OFF</div>' +
      '<div class="fan"><span class="mi">air</span><div class="ticks"><i></i><i></i><i></i><i></i><i></i><i class="off"></i><i class="off"></i></div><span class="mi" style="font-size:40px">air</span></div>' +
      '<div class="lbl" style="left:524px">A/C</div>' +
      '<div class="temp" style="left:590px"><div class="tri up"></div><div class="tbox">21.0°C</div><div class="tri down"></div></div>' +
      '<div class="side" style="right:0;width:84px"><span class="mi">volume_up</span><span class="mi">volume_down</span></div>' +
      '<div class="tab">▲</div>' +
      '<div class="row2"><span class="mi">sync</span><span>DUAL</span><span class="mi">wb_iridescent</span><span class="mi">airline_seat_recline_normal</span></div>';
    bb.addEventListener('click', e => { const k = e.target.closest('[data-key]'); if (k && api()) api().key(k.dataset.key); });
  }
}

/* ---------- Seznam změn proti výchozímu stavu Meridianu ---------- */
const SET_LABELS = { bg: 'Pozadí ploch', wa: 'Průhlednost oken', font: 'Písmo', anim: 'Plynulé animace', fx3d: 'Lehký 3D efekt oken', intro: 'Úvodní animace', secs: 'Sekundy v hodinách na Domů',
  hqMs: 'Schovat panel po', logo: 'Logo Peugeot v pozadí', wx: 'Počasí vedle hodin', bars: 'Pás rychlost · spotřeba · dojezd', hqKl: 'Ovládání klimatizace v panelu',
  tripAuto: 'Zapisovat jízdy automaticky', tripMin: 'Nejkratší jízda k zápisu', tripPurpose: 'Ptát se na účel jízdy', fuelAsk: 'Nabídnout zápis po natankování', fuelPrice: 'Zadávat cenu',
  fuelWarn: 'Upozornit na nárůst spotřeby', svcWarn: 'Servis – upozornit předem', svcDate: 'Hlídat i datum (STK, roční prohlídka)', diagAuto: 'Kontrola po nastartování',
  diagWarn: 'Upozornit na výstrahy a chybové kódy', watch: 'Hlídat teplotu chladiva a napětí', coolWarn: 'Upozornit od teploty', alarmSnd: 'Zvukové varování', alarmVol: 'Hlasitost varování',
  obdName: 'OBD – název zařízení', obdAuto: 'OBD – připojit automaticky', obdProto: 'OBD – protokol', obdInt: 'OBD – obnovení dat', start: 'Spustit Meridian po zapnutí rádia',
  startPage: 'Po spuštění otevřít', bars0: 'Skrýt lišty rádia', winAuto: 'Zavřít okna samy po', homeAddr: 'Adresa Domů', workAddr: 'Adresa Práce', upd: 'Nabízet nové verze se změnami' };
// Osobní údaje se do veřejného úkolu neposílají
const PRIVATE = new Set(['homeAddr', 'workAddr', 'odoIn']);
const fmtV = v => typeof v === 'boolean' ? (v ? 'zapnuto' : 'vypnuto') : v === '' || v == null ? '—' : String(v);

function computeChanges() {
  const M = api(); if (!M) return [];
  const out = [];
  const set = M.set(), def = M.setDef();
  for (const k of Object.keys(def)) {
    if (JSON.stringify(set[k]) === JSON.stringify(def[k])) continue;
    out.push({ id: 'set:' + k, text: `Nastavení › ${SET_LABELS[k] || k}: ${PRIVATE.has(k) ? '(změněno)' : fmtV(def[k]) + ' → ' + fmtV(set[k])}`, data: PRIVATE.has(k) ? null : [k, set[k]] });
  }
  const rows = M.rows(), lay = (M.layout() || {}).left, dl = M.leftDef(rows), names = M.types();
  if (Array.isArray(lay) && Array.isArray(dl)) {
    const n = w => names[w.type] || w.type, pos = w => `sloupec ${w.x}, řada ${w.y}, ${w.w} × ${w.h}`;
    const byId = new Map(dl.map(w => [w.id, w]));
    for (const w of lay) {
      const d = byId.get(w.id);
      if (!d || d.type !== w.type) out.push({ id: 'left:+' + w.id, text: `Diagnostika › přidán widget ${n(w)} – ${pos(w)}` });
      else if (d.x !== w.x || d.y !== w.y || d.w !== w.w || d.h !== w.h) out.push({ id: 'left:~' + w.id, text: `Diagnostika › ${n(w)}: ${pos(d)} → ${pos(w)}` });
    }
    const ids = new Set(lay.map(w => w.id + w.type));
    for (const d of dl) if (!ids.has(d.id + d.type)) out.push({ id: 'left:-' + d.id, text: `Diagnostika › odebrán widget ${n(d)}` });
  }
  return out;
}

function sheet(html) {
  closeSheet();
  const d = document.createElement('div');
  d.className = 'sheet'; d.id = 'sheet';
  d.innerHTML = `<div class="in">${html}</div>`;
  d.addEventListener('click', e => { if (e.target === d) closeSheet(); });
  document.body.appendChild(d);
  return d;
}
function closeSheet() { const s = $('sheet'); if (s) s.remove(); }

function openSend() {
  const items = computeChanges(), M = api(), page = M ? M.page().name : '?';
  const d = sheet(`<h3>Odeslat změny Claudovi</h3>
    <div class="muted">Meridian ${esc(appVer || '?')} · plocha ${esc(page)}. Zaškrtnuté změny a tvoje poznámka půjdou do úkolu na GitHubu (repo je veřejné – nepiš tam osobní údaje).</div>
    ${items.length ? items.map((it, i) => `<label class="ck"><input type="checkbox" data-i="${i}" checked><span>${esc(it.text)}</span></label>`).join('') : '<div class="chg">Proti výchozímu stavu Meridianu nic nezměněno – napiš, co chceš upravit.</div>'}
    <textarea id="sNote" placeholder="Co chceš změnit? Např. Na Domů chci větší hodiny, Klimatizace: tlačítko AUTO víc vlevo…"></textarea>
    <div class="acts">
      <button class="sb hot" id="sGit"><span class="mi">bug_report</span>Vytvořit úkol na GitHubu</button>
      <button class="sb" id="sShare"><span class="mi">ios_share</span>Sdílet</button>
      <button class="sb" id="sCopy"><span class="mi">content_copy</span>Kopírovat</button>
      <button class="sb" id="sClose"><span class="mi">close</span>Zavřít</button>
    </div>`);
  const pack = () => {
    const pick = items.filter((_, i) => d.querySelector(`[data-i="${i}"]`).checked), note = d.querySelector('#sNote').value.trim();
    const setDiff = Object.fromEntries(pick.filter(i => i.data).map(i => i.data));
    const json = { meridian: appVer, sandbox: SBX_VERSION + '-b' + SBX_BUILD, page: M ? M.page().id : null, rows: M ? M.rows() : null, set: setDiff,
      left: pick.some(i => i.id.startsWith('left:')) && M ? M.layout().left : undefined };
    const title = 'Sandbox: ' + (note ? note.split('\n')[0].slice(0, 70) : pick.length ? pick[0].text.slice(0, 70) + (pick.length > 1 ? ` (+${pick.length - 1})` : '') : 'připomínka');
    const body = `## Změny ze sandboxu Meridian\n\nPlocha: **${page}** · Meridian ${appVer} · sandbox ${SBX_VERSION} (sestavení ${SBX_BUILD})\n\n` +
      (note ? note + '\n\n' : '') + (pick.length ? pick.map(i => '- ' + i.text).join('\n') + '\n\n' : '') +
      '```json\n' + JSON.stringify(json, null, 1) + '\n```\n';
    return { title, body };
  };
  d.querySelector('#sGit').onclick = () => { const p = pack(); openIssue(SANDBOX_REPO, p.title, p.body); };
  d.querySelector('#sShare').onclick = () => { const p = pack(); if (navigator.share) navigator.share({ title: p.title, text: p.body }).catch(() => { }); else copyText(p.body); };
  d.querySelector('#sCopy').onclick = () => copyText(pack().body);
  d.querySelector('#sClose').onclick = closeSheet;
}

/* ---------- Aktualizace: sandbox (version.json) a vydání Meridianu na GitHubu ---------- */
const Upd = {
  remote: null, available: false, radioLatest: null, checking: false,
  get radioNewer() { return !!(this.radioLatest && appVer && !IS_PROPOSAL && cmpVer(this.radioLatest, appVer) > 0); },
  async check(manual) {
    if (this.checking) return;
    this.checking = true;
    try {
      this.remote = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
      const c = cmpVer(this.remote.version, SBX_VERSION);
      this.available = c > 0 || (c === 0 && (this.remote.build || 0) > SBX_BUILD);
    } catch (e) { if (manual) toast('Aktualizaci se nepodařilo zjistit – chybí internet?'); }
    try {
      const j = await (await fetch(`https://api.github.com/repos/${RADIO_REPO}/releases/latest`, { cache: 'no-store' })).json();
      if (j && j.tag_name) this.radioLatest = j.tag_name.replace(/^v/, '');
    } catch (e) { /* GitHub nedostupný */ }
    this.checking = false;
    renderSandboxBar(true);
    if (this.available) this.offer();
    else if (manual) this.info();
  },
  offer() {
    const n = this.remote, same = n.version === SBX_VERSION;
    const d = sheet(`<h3>${same ? 'Aktualizace sandboxu' : 'Nová verze ' + esc(n.version)}</h3>
      <div>${same ? 'Sandbox má na GitHubu vylepšení (verze Meridianu zůstává stejná).' : `Máš ${esc(SBX_VERSION)}, na GitHubu je ${esc(n.version)}.`} Stáhnout a rovnou nainstalovat?</div>
      <div class="chg">${(n.notes || []).map(x => `<div><span>•</span><span>${esc(x)}</span></div>`).join('') || 'Bez popisu.'}</div>
      <div class="acts"><button class="sb" id="uLater"><span class="mi">schedule</span>Později</button><button class="sb ok" id="uGo"><span class="mi">system_update</span>Stáhnout a nainstalovat</button></div>`);
    d.querySelector('#uLater').onclick = closeSheet;
    d.querySelector('#uGo').onclick = () => this.install();
  },
  info() {
    let t = `Sandbox ${esc(SBX_VERSION)} (sestavení ${SBX_BUILD}) je nejnovější.<br>Ukazuje Meridian ${esc(appVer || '?')}.`;
    if (this.radioLatest) t += `<br>Poslední vydání pro rádio na GitHubu: ${esc(this.radioLatest)}.`;
    if (this.radioNewer) t += `<br><br><b style="color:#FFB300">Rádio má novější verzi, než jakou sandbox ukazuje.</b> Sandbox se srovná sám (kontrola každých 30 minut).`;
    const d = sheet(`<h3>Aktualizace</h3><div>${t}</div><div class="acts"><button class="sb" id="uOk"><span class="mi">check</span>OK</button></div>`);
    d.querySelector('#uOk').onclick = closeSheet;
  },
  async install() {
    sheet(`<h3>Instaluji verzi ${esc(this.remote.version)}</h3><div>Stahuji nové soubory… Sandbox se sám znovu spustí a ukáže novinky.</div>`);
    try {
      if ('caches' in window) { const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k))); }
      if (navigator.serviceWorker) for (const reg of await navigator.serviceWorker.getRegistrations()) await reg.update();
    } catch (e) { /* bez service workeru */ }
    localStorage.setItem('msbx.changelog', '1');
    location.replace(location.pathname + '?v=' + encodeURIComponent(this.remote.version) + (IS_PROPOSAL ? '&navrh' : ''));
  }
};

/* ---------- Návrh od Clauda ke schválení (složka navrh/) ---------- */
const Prop = {
  data: null,
  get released() { return !!(this.data && Upd.radioLatest && cmpVer(Upd.radioLatest, this.data.version) >= 0); },
  get pending() { return !!this.data && !this.released; },
  async load() {
    try { const r = await fetch('navrh/proposal.json?t=' + Date.now(), { cache: 'no-store' }); this.data = r.ok ? await r.json() : null; }
    catch (e) { /* bez internetu */ }
    renderSandboxBar(true);
  },
  notesHtml() { return (this.data.notes || []).map(n => `<div><span>•</span><span>${esc(n)}</span></div>`).join(''); },
  open() {
    const p = this.data; if (!p) { toast(IS_PROPOSAL ? 'Návrh se ještě načítá' : 'Žádný návrh nečeká'); return; }
    const when = p.created ? new Date(p.created).toLocaleString('cs-CZ') : '';
    const d = sheet(`<h3>Návrh ${esc(p.version)}${p.title ? ' – ' + esc(p.title) : ''}</h3>
      <div class="muted">Připravil Claude ${esc(when)}. ${this.released ? '<b style="color:#3DDC84">Už je schválený a vydaný.</b>' : 'Čeká na tvoje schválení – v rádiu zatím nic není.'}</div>
      <div class="chg">${this.notesHtml() || 'Bez popisu.'}</div>
      <div class="acts">
        ${IS_PROPOSAL ? '<button class="sb" id="pBack"><span class="mi">arrow_back</span>Zpět na stav rádia</button>' : '<button class="sb hot" id="pView"><span class="mi">visibility</span>Zobrazit náhled</button>'}
        ${this.released ? '' : '<button class="sb ok" id="pOk"><span class="mi">check_circle</span>Schválit a nahrát</button><button class="sb" id="pNote"><span class="mi">rate_review</span>Připomínky</button>'}
        <button class="sb" id="pClose"><span class="mi">close</span>Zavřít</button>
      </div>
      <div class="muted" style="margin-top:10px">Po schválení se návrh na GitHubu sám sloučí, sestaví se APK ${esc(p.version)} a rádio ho nabídne při příštím spuštění. Sandbox se na novou verzi přepne do 30 minut.</div>`);
    const q = s => d.querySelector(s);
    if (q('#pView')) q('#pView').onclick = () => { location.href = './?navrh'; };
    if (q('#pBack')) q('#pBack').onclick = () => { location.href = './'; };
    if (q('#pOk')) q('#pOk').onclick = () => this.approve();
    if (q('#pNote')) q('#pNote').onclick = () => this.comment();
    q('#pClose').onclick = closeSheet;
  },
  approve() {
    const p = this.data; if (!p) return;
    if (!confirm(`Schválit návrh ${p.version} a nahrát ho do rádia?\n\nNa GitHubu se otevře předvyplněný úkol – stačí klepnout na „Create“.`)) return;
    const body = `Schvaluji návrh **${p.version}**${p.title ? ' – ' + p.title : ''} po kontrole v sandboxu.\n\n${(p.notes || []).map(n => '- ' + n).join('\n')}\n\nZkontrolováno: ${new Date().toLocaleString('cs-CZ')} (sandbox ${SBX_VERSION}, sestavení ${SBX_BUILD}).\n\n_Tento úkol automaticky sloučí větev \`${p.branch}\` do main a spustí sestavení APK._`;
    openIssue(RADIO_REPO, 'Schválit návrh ' + p.version, body);
    const d = sheet(`<h3>Skoro hotovo</h3><div>Na GitHubu klepni na <b>Create</b>. Pak už se všechno udělá samo:</div>
      <div class="chg"><div><span>1.</span><span>návrh se sloučí do Meridianu (asi 30 s)</span></div><div><span>2.</span><span>GitHub sestaví APK ${esc(p.version)} (asi 3 min)</span></div><div><span>3.</span><span>rádio při spuštění nabídne aktualizaci</span></div><div><span>4.</span><span>sandbox se přepne na ${esc(p.version)} (do 30 min)</span></div></div>
      <div class="muted">Stav uvidíš v úkolu na GitHubu – objeví se tam komentář ✅ a úkol se zavře.</div>
      <div class="acts"><button class="sb" id="pDone"><span class="mi">check</span>Rozumím</button></div>`);
    d.querySelector('#pDone').onclick = closeSheet;
  },
  comment() {
    const p = this.data; if (!p) return;
    const d = sheet(`<h3>Připomínky k návrhu ${esc(p.version)}</h3><div class="muted">Co je potřeba změnit? Claude návrh upraví a pošle znovu ke schválení. Do rádia se nic nenahraje.</div>
      <textarea id="pText" placeholder="Např. Tlačítka jsou moc malá, teplotu chci větším písmem…"></textarea>
      <div class="acts"><button class="sb hot" id="pGit"><span class="mi">bug_report</span>Poslat jako úkol na GitHub</button><button class="sb" id="pShare"><span class="mi">ios_share</span>Sdílet (do Claude)</button><button class="sb" id="pClose2"><span class="mi">close</span>Zrušit</button></div>`);
    const body = () => `## Připomínky k návrhu ${p.version}\n\n${d.querySelector('#pText').value.trim() || '(bez textu)'}\n\nNávrh:\n${(p.notes || []).map(n => '- ' + n).join('\n')}\n\nVětev: \`${p.branch}\` – zatím neschvalovat.`;
    d.querySelector('#pGit').onclick = () => openIssue(SANDBOX_REPO, 'Připomínky k návrhu ' + p.version, body());
    d.querySelector('#pShare').onclick = () => { if (navigator.share) navigator.share({ title: 'Připomínky k návrhu ' + p.version, text: body() }).catch(() => { }); else copyText(body()); };
    d.querySelector('#pClose2').onclick = closeSheet;
  }
};

/* ---------- Lišta sandboxu ---------- */
function renderSandboxBar(force) {
  const bar = $('sbx'), M = api();
  const pg = M ? M.page() : null, n = IS_PROPOSAL ? 0 : computeChanges().length, sim = M ? M.sim() : '';
  const pv = Prop.data ? Prop.data.version : '';
  const key = [n, prefs.bars, Upd.available, Upd.radioNewer, Upd.radioLatest, pv, Prop.released, pg && pg.name, pg && pg.editing, sim, appVer].join('|');
  if (!force && bar.dataset.key === key) return;
  bar.dataset.key = key;
  let h = '';
  if (IS_PROPOSAL) {
    h += `<div class="propbar"><span class="mi">science</span>NÁHLED NÁVRHU ${esc(pv || appVer || '')}${Prop.released ? ' – už vydáno' : ' – v rádiu zatím není'}</div>`;
    if (Prop.data && !Prop.released) h += '<button class="sb ok" data-sb="approve"><span class="mi">check_circle</span>Schválit a nahrát</button><button class="sb" data-sb="comment"><span class="mi">rate_review</span>Připomínky</button>';
    h += '<button class="sb" data-sb="propinfo"><span class="mi">info</span>Co je v návrhu</button><button class="sb" data-sb="toradio"><span class="mi">arrow_back</span>Stav rádia</button>';
  } else {
    if (Prop.pending) h += `<button class="sb ok" data-sb="propinfo"><span class="mi">science</span>Návrh ${esc(pv)} ke schválení <span class="badge g">!</span></button>`;
    h += `<button class="sb${n ? ' hot' : ''}" data-sb="send"><span class="mi">send</span>Odeslat změny${n ? ` <span class="badge">${n}</span>` : ''}</button>` +
      `<button class="sb${Upd.available || Upd.radioNewer ? ' hot' : ''}" data-sb="update"><span class="mi">system_update</span>Aktualizace${Upd.available || Upd.radioNewer ? ' <span class="badge">!</span>' : ''}</button>`;
  }
  h += `<button class="sb" data-sb="sim"><span class="mi">directions_car</span>Simulace: ${esc(sim || '…')}</button>` +
    `<button class="sb${pg && pg.editing ? ' hot' : ''}" data-sb="edit"><span class="mi">${pg && pg.editing ? 'done' : 'dashboard_customize'}</span>${pg && pg.editing ? 'Ukončit úpravy' : 'Upravit plochu'}</button>` +
    `<button class="sb" data-sb="bars"><span class="mi">${prefs.bars ? 'web_asset' : 'crop_free'}</span>Lišty rádia ${prefs.bars ? 'zapnuté' : 'skryté'}</button>`;
  if (!IS_PROPOSAL) h += '<button class="sb" data-sb="reset"><span class="mi">restart_alt</span>Stav rádia</button>';
  h += `<div class="sbinfo">${IS_PROPOSAL ? 'Návrh ' + esc(pv || appVer || '?') : 'Sandbox ' + esc(SBX_VERSION)} · Meridian ${esc(appVer || '?')}${Upd.radioLatest ? ' · v rádiu (GitHub) ' + esc(Upd.radioLatest) : ''}${pg ? ' · plocha ' + esc(pg.name) : ''}</div>`;
  bar.innerHTML = h;
  layoutStage();
}

function onSandboxButton(id) {
  const M = api();
  if (id === 'approve') Prop.approve();
  else if (id === 'comment') Prop.comment();
  else if (id === 'propinfo') Prop.open();
  else if (id === 'toradio') location.href = './';
  else if (id === 'send') { if (M) openSend(); else toast('Meridian se ještě načítá'); }
  else if (id === 'update') Upd.check(true);
  else if (id === 'sim') { if (M) M.click('bSim'); }
  else if (id === 'edit') { if (M) M.click('bEdit'); }
  else if (id === 'bars') { prefs.bars = !prefs.bars; savePrefs(); renderBars(); }
  else if (id === 'reset') {
    const d = sheet(`<h3>Vrátit stav rádia?</h3><div>Rozložení Diagnostiky a všechna Nastavení se vrátí na výchozí stav Meridianu ${esc(appVer || '')}. Jízdy, tankování a servis zůstanou.</div>
      <div class="acts"><button class="sb" id="rNo"><span class="mi">close</span>Zrušit</button><button class="sb danger" id="rYes"><span class="mi">restart_alt</span>Vrátit</button></div>`);
    d.querySelector('#rNo').onclick = closeSheet;
    d.querySelector('#rYes').onclick = () => { localStorage.removeItem('meridian.layout.v1'); localStorage.removeItem('meridian.set.v1'); closeSheet(); loadApp(); toast('Sandbox odpovídá výchozímu stavu Meridianu ' + (appVer || '')); };
  }
  renderSandboxBar(true);
}

/* ---------- Start ---------- */
function loadApp() {
  const f = $('app');
  f.onload = () => {
    setTimeout(() => { if (!api()) toast('Tahle verze Meridianu ještě neumí rámeček sandboxu'); renderSandboxBar(true); }, 800);
  };
  f.src = APP_DIR + 'index.html?ram=1&h=' + WIN_H;
}

async function init() {
  document.title = IS_PROPOSAL ? 'Návrh – Sandbox Meridian' : 'Sandbox Meridian';
  renderBars();
  $('sbx').addEventListener('click', e => { const b = e.target.closest('[data-sb]'); if (b) onSandboxButton(b.dataset.sb); });
  addEventListener('resize', layoutStage);
  addEventListener('orientationchange', () => setTimeout(layoutStage, 300));
  try { appVer = (await (await fetch(APP_DIR + 'version.json?t=' + Date.now(), { cache: 'no-store' })).json()).version; } catch (e) { /* offline */ }
  loadApp();
  renderBars();
  renderSandboxBar(true);
  if (localStorage.getItem('msbx.changelog')) {
    localStorage.removeItem('msbx.changelog');
    try {
      const v = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
      const d = sheet(`<h3>Co je nového ve verzi ${esc(v.version)}</h3><div class="chg">${(v.notes || []).map(x => `<div><span>•</span><span>${esc(x)}</span></div>`).join('')}</div><div class="acts"><button class="sb ok" id="cOk"><span class="mi">check</span>Rozumím</button></div>`);
      d.querySelector('#cOk').onclick = closeSheet;
    } catch (e) { /* offline */ }
  }
  setTimeout(async () => {
    await Upd.check(false);
    await Prop.load();
    // Nový návrh od Clauda se v kořeni jednou ohlásí oknem.
    if (!IS_PROPOSAL && Prop.pending && localStorage.getItem('msbx.seenProposal') !== Prop.data.created && !$('sheet')) {
      localStorage.setItem('msbx.seenProposal', Prop.data.created);
      Prop.open();
    }
  }, 2500);
  setInterval(() => Upd.check(false), 30 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Upd.check(false); });
  setInterval(() => { renderBars(); renderSandboxBar(false); }, 1000);
  if ('serviceWorker' in navigator && /(^|\.)github\.io$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => { });
}
document.addEventListener('DOMContentLoaded', init);
