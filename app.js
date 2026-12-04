/* =========================================================================
   ORBIT MANAGER — app.js (Teil 1/3)
   Spielzustand, Wirtschaft, Basis, Aufträge, Ereignisse, Speicherung.
   ========================================================================= */

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const fmt = n => Math.round(n || 0).toLocaleString('de-DE');
const money = n => fmt(n) + ' $';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ------------------------------- Spielzustand --------------------------- */
function defaultGame() {
  return {
    version: 1,
    money: 100000,
    fp: 0,
    rep: 10,
    day: 1,
    tech: ['T0_START'],
    partExp: {},
    buildings: { vab: 1, pad: 1, control: 1, lab: 1, crew: 1, runway: 1, recovery: 1 },
    astronauts: [],
    engineers: 0,
    offers: [],
    active: [],
    fleet: [],
    completed: [],
    design: { name: 'Unbenannte Rakete', stages: [{ parts: [], radial: false }] },
    blueprints: [],
    log: [],
    stats: { launches: 0, successes: 0, failures: 0, maxAlt: 0, orbits: 0, moons: 0, mars: 0, shuttleLandings: 0, earned: 0 },
    loanOwed: 0,
    sponsor: false,
    lastAidDay: -999,
    lastBailoutDay: -999,
    sandbox: false,
    station: false,
    nextRisk: 0,
    nextRel: 0,
    offerTier: 'all',
    techSelected: 'T0_START',
    stageIdx: 0,
    cat: 'A',
    search: ''
  };
}

let GAME = defaultGame();
let LAUNCH = null;

const NAMES_FIRST = ['Anna', 'Ben', 'Clara', 'David', 'Elena', 'Finn', 'Greta', 'Hugo', 'Ida', 'Jonas', 'Katja', 'Lars', 'Mara', 'Nils', 'Olga', 'Paul', 'Quinn', 'Rita', 'Sven', 'Tara', 'Ulf', 'Vera', 'Wim', 'Yara', 'Zoe'];
const NAMES_LAST = ['Berger', 'Castell', 'Dorn', 'Ebert', 'Falk', 'Grimm', 'Haas', 'Iversen', 'Jansen', 'Keller', 'Lorenz', 'Mertens', 'Novak', 'Otto', 'Pohl', 'Quandt', 'Reinholz', 'Sander', 'Thiel', 'Ulrich', 'Vogel', 'Winter', 'Zimmer'];

/* ------------------------------- Anzeige-Helfer ------------------------- */
function toast(msg, cls) {
  const root = $('#toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (cls || '');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = '.3s'; }, 3200);
  setTimeout(() => el.remove(), 3700);
}

function logEvent(msg, cls) {
  GAME.log.unshift({ day: GAME.day, msg, cls: cls || 'info' });
  if (GAME.log.length > 80) GAME.log.length = 80;
  renderLog();
}

function renderLog() {
  const box = $('#eventLog');
  if (!box) return;
  box.innerHTML = GAME.log.slice(0, 30).map(e =>
    '<li class="' + esc(e.cls) + '"><span class="when">Tag ' + e.day + '</span><span>' + esc(e.msg) + '</span></li>'
  ).join('') || '<li class="info"><span>Noch keine Ereignisse. Starte eine Mission!</span></li>';
}

/* ------------------------------- Modal ---------------------------------- */
function modal(cfg) {
  const root = $('#modalRoot');
  root.classList.add('open');
  const actions = cfg.actions || [{ label: 'Schließen', cls: 'ghost', onClick: closeModal }];
  root.innerHTML =
    '<div class="modal-backdrop" data-close="1"></div>' +
    '<div class="modal" role="dialog">' +
      '<h2>' + esc(cfg.title || '') + '</h2>' +
      (cfg.sub ? '<div class="modal-sub">' + cfg.sub + '</div>' : '') +
      (cfg.body || '') +
      '<div class="modal-actions">' +
        actions.map((a, i) => '<button class="btn ' + (a.cls || '') + '" data-act="' + i + '">' + esc(a.label) + '</button>').join('') +
      '</div>' +
    '</div>';
  $$('#modalRoot [data-act]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = actions[Number(btn.dataset.act)];
      if (a && a.onClick) a.onClick();
    });
  });
  const back = $('.modal-backdrop');
  if (back) back.addEventListener('click', () => { if (!cfg.sticky) closeModal(); });
}
function closeModal() {
  const root = $('#modalRoot');
  root.classList.remove('open');
  root.innerHTML = '';
}

/* ------------------------------- Speichern ------------------------------ */
function saveGame(silent) {
  try {
    /* Flüchtige Startdaten (Vorbereitung, laufender Flug) gehören nicht in den Spielstand. */
    const snapshot = {};
    Object.keys(GAME).forEach(k => {
      if (k === 'prep' || k === 'launch') return;
      snapshot[k] = GAME[k];
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
    if (!silent) toast('Spielstand gespeichert.', 'good');
    return true;
  } catch (e) {
    toast('Speichern fehlgeschlagen: ' + e.message, 'bad');
    return false;
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    GAME = Object.assign(defaultGame(), data);
    GAME.design = data.design || defaultGame().design;
    if (!GAME.design.stages || !GAME.design.stages.length) GAME.design.stages = [{ parts: [], radial: false }];
    /* Alte Prep-/Launch-Reste aus älteren Spielständen verwerfen */
    delete GAME.prep;
    delete GAME.launch;
    GAME.insurance = false;
    return true;
  } catch (e) {
    console.warn(e);
    return false;
  }
}

function exportSave() {
  const payload = JSON.stringify(GAME, null, 2);
  modal({
    title: 'Spielstand exportieren',
    sub: 'Kopiere den Text und bewahre ihn auf.',
    body: '<textarea id="saveText" readonly>' + esc(payload) + '</textarea>',
    actions: [
      { label: 'In Zwischenablage', cls: '', onClick: () => {
          const ta = $('#saveText'); ta.select(); document.execCommand('copy'); toast('In die Zwischenablage kopiert.', 'good');
        } },
      { label: 'Schließen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

function importSave() {
  modal({
    title: 'Spielstand importieren',
    sub: 'Füge einen zuvor exportierten Spielstand ein. Achtung: überschreibt den aktuellen Stand.',
    body: '<textarea id="saveImport" placeholder="{ ... }"></textarea>',
    actions: [
      { label: 'Überschreiben', cls: 'primary', onClick: () => {
          try {
            const data = JSON.parse($('#saveImport').value);
            if (!data || typeof data.money !== 'number') throw new Error('Ungültiger Spielstand');
            GAME = Object.assign(defaultGame(), data);
            if (!GAME.design || !GAME.design.stages) GAME.design = defaultGame().design;
            closeModal(); renderAll(); saveGame(true); toast('Spielstand importiert.', 'good');
          } catch (e) { toast('Import fehlgeschlagen: ' + e.message, 'bad'); }
        } },
      { label: 'Abbrechen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

/* ------------------------------- Wirtschaft ----------------------------- */
function materials() {
  const lv = id => GAME.buildings[id] || 1;
  const eff = (id, lvl) => BUILDING_BY_ID[id].levels[clamp((lvl || lv(id)) - 1, 0, 3)].eff;
  return { lv, eff };
}

function monthlyCosts() {
  let sum = 0;
  BUILDINGS.forEach(b => { sum += (GAME.buildings[b.id] || 1); });
  const upkeep = 4000 * sum;
  const crewCost = 3000 * GAME.astronauts.length;
  const engCost = 2500 * GAME.engineers;
  return { upkeep, crewCost, engCost, total: upkeep + crewCost + engCost };
}

function labFpBonus() {
  const m = materials();
  return m.eff('lab').fpBonus || 0;
}

function maxContracts() {
  const m = materials();
  return m.eff('control').maxContracts;
}

function recoveryRate() {
  const m = materials();
  return m.eff('recovery').recover;
}

function runway() {
  const m = materials();
  return m.eff('runway');
}

function hasTech(id) {
  return GAME.sandbox || GAME.tech.indexOf(id) !== -1;
}

function techTierAvailable() {
  const m = materials();
  return m.eff('lab').maxTier;
}

function passDays(n) {
  for (let i = 0; i < n; i++) {
    GAME.day++;
    if (GAME.day % 30 === 0) monthlySettlement();
    checkDeadlines();
  }
  renderTop();
}

function monthlySettlement() {
  const c = monthlyCosts();
  let income = GAME.station ? 15000 : 0;
  GAME.money -= c.total;
  GAME.money += income;
  if (GAME.station) GAME.fp += 20;
  if (GAME.money < 0) {
    GAME.money = 0;
    logEvent('Monatliche Fixkosten nicht gedeckt — Kasse leer. Kredit oder Notfallhilfe nutzen.', 'bad');
  } else {
    logEvent('Monatsabrechnung: ' + money(c.total) + ' Fixkosten' + (income ? ', +' + money(income) + ' Stationsertrag' : '') + '.', 'warn');
  }
}

function checkDeadlines() {
  const failed = [];
  GAME.active.forEach(c => {
    if (GAME.day > c.deadline) failed.push(c);
  });
  failed.forEach(c => {
    GAME.active = GAME.active.filter(x => x.id !== c.id);
    GAME.rep = clamp(GAME.rep - 5, 0, 100);
    GAME.money = Math.max(0, GAME.money - Math.round(c.pay * 0.1));
    logEvent('Frist verpasst: „' + c.title + '". -5 Ruf, ' + money(Math.round(c.pay * 0.1)) + ' Strafe.', 'bad');
  });
}

function borrow() {
  if (GAME.loanOwed > 0) { toast('Es läuft bereits ein Kredit.', 'warn'); return; }
  modal({
    title: 'Bankkredit aufnehmen',
    sub: 'Bis zu 100.000 $ sofort. Rückzahlung: 25 % jeder Missionseinnahme, 15 % Zinsen.',
    body: '<div class="kv"><span>Kreditrahmen</span><b>100.000 $</b></div><div class="kv"><span>Rückzuzahlen</span><b>115.000 $</b></div>',
    actions: [
      { label: '100.000 $ aufnehmen', cls: 'primary', onClick: () => {
          GAME.money += 100000; GAME.loanOwed = 115000;
          logEvent('Bankkredit über 100.000 $ aufgenommen.', 'warn');
          closeModal(); renderAll(); saveGame(true);
        } },
      { label: 'Abbrechen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

function emergencyAid() {
  if (GAME.day - GAME.lastAidDay < 365) {
    toast('Notfallhilfe erst wieder an Tag ' + (GAME.lastAidDay + 365) + ' verfügbar.', 'warn');
    return;
  }
  modal({
    title: 'Staatliche Notfallhilfe',
    sub: '50.000 $ Soforthilfe gegen 15 Ruf-Verlust. Einmal pro Spieljahr.',
    actions: [
      { label: 'Hilfe annehmen', cls: 'primary', onClick: () => {
          GAME.money += 50000; GAME.rep = clamp(GAME.rep - 15, 0, 100); GAME.lastAidDay = GAME.day;
          logEvent('Staatliche Notfallhilfe: +50.000 $, -15 Ruf.', 'warn');
          closeModal(); renderAll(); saveGame(true);
        } },
      { label: 'Abbrechen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

/* ------------------------------- Rendering ------------------------------ */
function renderTop() {
  $('#statMoney').textContent = fmt(GAME.money);
  $('#statFP').textContent = fmt(GAME.fp);
  $('#statRep').textContent = Math.round(GAME.rep) + ' / 100';
  $('#statDay').textContent = GAME.day;
  const badge = $('#navContractBadge');
  if (badge) badge.textContent = GAME.offers.length;
  const btn = $('#btnSandbox');
  if (btn) btn.classList.toggle('active', GAME.sandbox), btn.style.borderColor = GAME.sandbox ? '#3fe0ff' : '';
}

function switchScreen(name) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
  $$('.navbtn').forEach(b => b.classList.toggle('active', b.dataset.screen === name));
  if (name === 'base') renderBase();
  if (name === 'contracts') renderContracts();
  if (name === 'vab') renderVab();
  if (name === 'tech') renderTech();
  if (name === 'staff') renderStaff();
  if (name !== 'launch' && LAUNCH) { LAUNCH.destroy(); LAUNCH = null; }
}

function switchTab(name) {
  switchScreen(name);
}

function renderAll() {
  renderTop();
  renderBase();
  renderContracts();
  renderVab();
  renderTech();
  renderStaff();
  renderLog();
}

/* ------------------------------- Startcenter ---------------------------- */
function renderBase() {
  const grid = $('#buildingGrid');
  if (!grid) return;
  grid.innerHTML = BUILDINGS.map(b => {
    const lvl = GAME.buildings[b.id] || 1;
    const cur = b.levels[lvl - 1];
    const next = b.levels[lvl];
    const pips = b.levels.map((_, i) => '<div class="pip' + (i < lvl ? ' on' : '') + '"></div>').join('');
    const canAfford = next && GAME.money >= next.cost;
    return '<div class="building">' +
      '<div class="building-top">' +
        '<div class="building-ico">' + b.icon + '</div>' +
        '<div style="flex:1"><div class="building-name">' + esc(b.name) + '</div>' +
        '<div class="building-lvl">Stufe ' + lvl + ' / 4</div></div>' +
      '</div>' +
      '<div class="building-desc">' + esc(b.desc) + '</div>' +
      '<div class="building-pips">' + pips + '</div>' +
      '<div class="building-eff">' + esc(cur.label) + '</div>' +
      '<div class="building-foot">' +
        (next
          ? '<span class="building-cost">' + money(next.cost) + '</span>' +
            '<button class="btn sm ' + (canAfford ? '' : 'ghost') + '" data-build="' + b.id + '"' + (canAfford ? '' : ' disabled') + '>Ausbauen →</button>'
          : '<span class="building-cost maxed">MAXIMUM</span>') +
      '</div>' +
    '</div>';
  }).join('');

  $$('#buildingGrid [data-build]').forEach(btn => {
    btn.addEventListener('click', () => upgradeBuilding(btn.dataset.build));
  });

  renderFinance();
  renderFleetBox();
  renderActiveBox();
}

function upgradeBuilding(id) {
  const b = BUILDING_BY_ID[id];
  const lvl = GAME.buildings[id] || 1;
  const next = b.levels[lvl];
  if (!next) return;
  if (GAME.money < next.cost) { toast('Nicht genug Kapital.', 'bad'); return; }
  GAME.money -= next.cost;
  GAME.buildings[id] = lvl + 1;
  logEvent(b.name + ' auf Stufe ' + (lvl + 1) + ' ausgebaut (' + next.label + ').', 'good');
  passDays(1);
  renderAll();
  saveGame(true);
  toast(b.name + ' → Stufe ' + (lvl + 1) + ' ' + next.label, 'good');
}

function renderFinance() {
  const box = $('#financeBox');
  if (!box) return;
  const c = monthlyCosts();
  const stationIncome = GAME.station ? 15000 : 0;
  box.innerHTML =
    '<div class="kv"><span>Gebäudeunterhalt</span><b>' + money(c.upkeep) + '</b></div>' +
    '<div class="kv"><span>Astronauten (' + GAME.astronauts.length + ' × 3.000 $)</span><b>' + money(c.crewCost) + '</b></div>' +
    '<div class="kv"><span>Ingenieure (' + GAME.engineers + ' × 2.500 $)</span><b>' + money(c.engCost) + '</b></div>' +
    (GAME.station ? '<div class="kv"><span>Raumstation (passiv)</span><b style="color:#3ee08a">+' + money(stationIncome) + '</b></div>' : '') +
    '<div class="kv total"><span>Fixkosten / 30 Tage</span><b>' + money(c.total) + '</b></div>' +
    '<div class="kv"><span>Nächste Abrechnung</span><b>Tag ' + (Math.floor(GAME.day / 30) + 1) * 30 + '</b></div>' +
    (GAME.loanOwed > 0 ? '<div class="kv"><span>Offener Kredit</span><b style="color:#ff9a3c">' + money(GAME.loanOwed) + '</b></div>' : '') +
    '<div class="mini-actions">' +
      '<button class="btn ghost sm" id="btnLoan">Kredit</button>' +
      '<button class="btn ghost sm" id="btnAid">Notfallhilfe</button>' +
      '<button class="btn ghost sm" id="btnSponsorBox">Sponsor ' + (GAME.sponsor ? 'AN' : 'AUS') + '</button>' +
    '</div>';
  const loanBtn = $('#btnLoan');
  if (loanBtn) loanBtn.addEventListener('click', borrow);
  const aidBtn = $('#btnAid');
  if (aidBtn) aidBtn.addEventListener('click', emergencyAid);
  const sp = $('#btnSponsorBox');
  if (sp) sp.addEventListener('click', () => {
    if (GAME.rep < 20) { toast('Sponsoren verlangen mindestens 20 Ruf.', 'warn'); return; }
    GAME.sponsor = !GAME.sponsor;
    logEvent('Sponsoren-Logo ' + (GAME.sponsor ? 'aktiviert (+15.000 $ pro Erfolg).' : 'deaktiviert.'), 'info');
    renderFinance();
  });
}

function renderFleetBox() {
  const box = $('#fleetBox');
  if (!box) return;
  const rw = runway();
  const slots = rw.slots || 0;
  box.innerHTML =
    '<div class="kv"><span>Orbiter im Hangar</span><b>' + (GAME.fleet.length || 0) + ' / ' + slots + '</b></div>' +
    '<div class="kv"><span>Landebahn</span><b>' + (rw.built ? 'Betriebsbereit' : 'nicht gebaut') + '</b></div>' +
    '<div class="kv"><span>Wartungskosten</span><b>' + (rw.built ? Math.round(rw.maint * 100) + ' %' : '–') + '</b></div>' +
    '<div class="kv"><span>Raumstation</span><b>' + (GAME.station ? 'aktiv' : 'keine') + '</b></div>' +
    (GAME.fleet.length
      ? '<div class="mini-actions">' + GAME.fleet.map(o => '<button class="btn ghost sm" data-loadorb="' + o.id + '">' + esc(o.name) + ' laden</button>').join('') + '</div>'
      : '<div class="empty-note">Noch kein wiederverwendbarer Orbiter. Baue ein Shuttle mit Cockpit, Flügeln und Frachtbucht und lande es auf der Piste.</div>');
  $$('#fleetBox [data-loadorb]').forEach(b => b.addEventListener('click', () => loadOrbiterIntoVab(b.dataset.loadorb)));
}

function renderActiveBox() {
  const box = $('#activeBox');
  if (!box) return;
  box.innerHTML = GAME.active.length
    ? GAME.active.map(c =>
        '<div class="kv"><span>' + esc(c.title) + '<br><small style="color:#7e94af">noch ' + Math.max(0, c.deadline - GAME.day) + ' Tage</small></span>' +
        '<b>' + money(c.pay) + '</b></div>'
      ).join('')
    : '<div class="empty-note">Keine laufenden Aufträge. Nimm einen Auftrag vom Brett an, um zu starten.</div>';
}

/* ------------------------------- Aufträge ------------------------------- */
function offerTierList() {
  return GAME.offers.filter(c => GAME.offerTier === 'all' || String(c.tier) === String(GAME.offerTier));
}

function renderContracts() {
  const list = $('#contractList');
  if (!list) return;
  const offers = offerTierList();
  list.innerHTML = offers.length ? offers.map(c => contractCard(c, false)).join('')
    : '<div class="empty-note">Keine Angebote in dieser Stufe. Erhöhe deinen Ruf oder lade neue Angebote.</div>';

  const activeBox = $('#activeContracts');
  if (activeBox) {
    activeBox.innerHTML = GAME.active.length ? GAME.active.map(c => contractCard(c, true)).join('')
      : '<div class="empty-note">Noch keine aktiven Aufträge.</div>';
  }
  const hint = $('#activeCountHint');
  if (hint) hint.textContent = GAME.active.length + ' / ' + maxContracts() + ' gleichzeitig möglich';

  $$('[data-accept]').forEach(b => b.addEventListener('click', () => acceptContract(b.dataset.accept)));
  $$('[data-abandon]').forEach(b => b.addEventListener('click', () => abandonContract(b.dataset.abandon)));
  $$('[data-vabgo]').forEach(b => b.addEventListener('click', () => {
    GAME.launchContractId = b.dataset.vabgo;
    switchScreen('vab');
  }));
  $$('#contractFilter .chip').forEach(chip => chip.addEventListener('click', () => {
    GAME.offerTier = chip.dataset.tier;
    $$('#contractFilter .chip').forEach(c => c.classList.toggle('active', c === chip));
    renderContracts();
  }));
}

function contractCard(c, active) {
  const reqs = (c.requires || []).map(r => '<span class="tag">' + esc(REQUIREMENT_LABELS[r] || r) + '</span>').join('');
  const bonus = c.bonus ? '<span class="tag bonus">Bonus: ' + esc(c.bonus.label) + ' (+' + (c.bonus.type === 'cheap' ? '20 % $' : '25 % FP') + ')</span>' : '';
  const stars = '★'.repeat(Math.min(5, c.tier + 1));
  return '<div class="contract ' + (active ? 'active-con' : '') + '">' +
    '<div class="contract-head">' +
      '<div><div class="contract-title">' + esc(c.title) + '</div><div class="contract-client">' + esc(c.client) + '</div></div>' +
      '<span class="tier">T' + c.tier + '</span>' +
    '</div>' +
    '<div class="contract-desc">' + esc(c.desc || '') + '</div>' +
    '<div class="contract-stats">' +
      '<div><span>Δv</span><b>' + fmt(c.dv) + ' m/s</b></div>' +
      '<div><span>Nutzlast</span><b>' + (c.payload || 0) + ' t</b></div>' +
      '<div><span>Crew</span><b>' + (c.crew || 0) + '</b></div>' +
      '<div><span>' + (active ? 'Frist' : 'Bearbeitung') + '</span><b>' + (active ? Math.max(0, c.deadline - GAME.day) : c.days) + ' T</b></div>' +
      '<div><span>FP</span><b>' + c.fp + '</b></div>' +
      '<div><span>Ruf</span><b>+' + c.rep + ' ★</b></div>' +
    '</div>' +
    (reqs || bonus ? '<div class="tagrow">' + reqs + bonus + '</div>' : '') +
    (bonus && reqs ? '<div class="tagrow">' + bonus + '</div>' : '') +
    '<div class="contract-foot">' +
      '<span class="pay">' + money(c.pay) + ' <small style="color:#7e94af;font-size:10px">' + stars + '</small></span>' +
      (active
        ? '<span style="display:flex;gap:6px"><button class="btn sm ghost" data-abandon="' + c.id + '">Abbrechen</button>' +
          '<button class="btn sm" data-vabgo="' + c.id + '">Zur Montagehalle</button></span>'
        : '<button class="btn sm primary" data-accept="' + c.id + '">Annehmen</button>') +
    '</div>' +
  '</div>';
}

function acceptContract(id) {
  if (GAME.active.length >= maxContracts()) {
    toast('Kontrollzentrum erlaubt nur ' + maxContracts() + ' gleichzeitige Aufträge.', 'warn');
    return;
  }
  const c = GAME.offers.find(x => x.id === id);
  if (!c) return;
  GAME.offers = GAME.offers.filter(x => x.id !== id);
  const upfront = Math.round(c.pay * 0.2);
  c.deadline = GAME.day + c.days;
  GAME.active.push(c);
  GAME.money += upfront;
  logEvent('Auftrag angenommen: „' + c.title + '". Vorschuss ' + money(upfront) + '.', 'good');
  GAME.launchContractId = c.id;
  if (GAME.offers.length < 3) refreshOffers(true);
  renderAll();
  saveGame(true);
  toast('Auftrag angenommen — Vorschuss ' + money(upfront) + '.', 'good');
  switchScreen('vab');
}

function abandonContract(id) {
  const c = GAME.active.find(x => x.id === id);
  if (!c) return;
  GAME.active = GAME.active.filter(x => x.id !== id);
  const upfront = Math.round(c.pay * 0.2);
  const penalty = Math.round(c.pay * 0.1);
  GAME.money = Math.max(0, GAME.money - upfront - penalty);
  GAME.rep = clamp(GAME.rep - 5, 0, 100);
  logEvent('Auftrag „' + c.title + '" abgebrochen: Vorschuss zurück + ' + money(penalty) + ' Strafe, -5 Ruf.', 'bad');
  renderAll();
  saveGame(true);
}

function refreshOffers(silent) {
  const maxTier = Math.min(5, Math.floor(GAME.rep / 22) + 1);
  const activeIds = GAME.active.map(c => c.id);
  const core = CONTRACTS.filter(c =>
    c.tier <= maxTier && GAME.completed.indexOf(c.id) === -1 && activeIds.indexOf(c.id) === -1
  );
  const picked = core.slice().sort(() => Math.random() - 0.5)
    .slice(0, 4)
    .map(c => JSON.parse(JSON.stringify(c)));
  const generated = generateContracts({ rep: GAME.rep });
  generated.slice(0, Math.max(3, 7 - picked.length)).forEach(g => picked.push(g));
  GAME.offers = picked;
  if (!silent) toast(picked.length + ' Aufträge auf dem Brett.', 'good');
  renderTop();
  if ($('#screen-contracts').classList.contains('active')) renderContracts();
}
/* =========================================================================
   ORBIT MANAGER — app.js (Teil 2/3)
   Montagehalle (VAB) mit Live-Zeichnung, Baupläne, Tech-Baum.
   ========================================================================= */

/* ------------------------------- VAB-Zustand ---------------------------- */
function vabContract() {
  if (!GAME.active.length) return null;
  return GAME.active.find(c => c.id === GAME.launchContractId) || GAME.active[0];
}

function vabPayload() {
  const c = vabContract();
  return c ? (c.payload || 0) : 0;
}

function vabStats() {
  return PHYSICS.compute(GAME.design, { exp: GAME.partExp, payload: vabPayload() });
}

function currentStage() {
  const stages = GAME.design.stages;
  if (!stages.length) stages.push({ parts: [], radial: false });
  GAME.stageIdx = clamp(GAME.stageIdx, 0, stages.length - 1);
  return stages[GAME.stageIdx];
}

function addPart(id) {
  const p = PART_BY_ID[id];
  if (!p) return;
  if (!hasTech(p.tech)) {
    toast('Gesperrt — zuerst „' + TECH_BY_ID[p.tech].name + '“ erforschen.', 'warn');
    return;
  }
  const stage = currentStage();
  const existing = stage.parts.find(e => e.id === id);
  if (existing) {
    if (existing.qty >= 20) { toast('Maximal 20 gleiche Teile pro Stufe.', 'warn'); return; }
    existing.qty++;
  } else {
    stage.parts.push({ id, qty: 1 });
  }
  renderVab();
  saveGame(true);
}

function removePart(stageIdx, partId) {
  const st = GAME.design.stages[stageIdx];
  if (!st) return;
  const i = st.parts.findIndex(e => e.id === partId);
  if (i === -1) return;
  st.parts[i].qty--;
  if (st.parts[i].qty <= 0) st.parts.splice(i, 1);
  renderVab();
  saveGame(true);
}

function addStage() {
  GAME.design.stages.push({ parts: [], radial: false });
  GAME.stageIdx = GAME.design.stages.length - 1;
  renderVab();
  saveGame(true);
}

function removeStage(i) {
  if (GAME.design.stages.length <= 1) {
    GAME.design.stages = [{ parts: [], radial: false }];
    GAME.stageIdx = 0;
  } else {
    GAME.design.stages.splice(i, 1);
    GAME.stageIdx = clamp(i - 1, 0, GAME.design.stages.length - 1);
  }
  renderVab();
  saveGame(true);
}

function toggleRadial(i) {
  const st = GAME.design.stages[i];
  if (!st) return;
  st.radial = !st.radial;
  renderVab();
  saveGame(true);
}

function clearDesign() {
  modal({
    title: 'Bauplan leeren?',
    sub: 'Alle montierten Bauteile werden entfernt.',
    actions: [
      { label: 'Leeren', cls: 'danger', onClick: () => {
          GAME.design = { name: GAME.design.name || 'Unbenannte Rakete', stages: [{ parts: [], radial: false }] };
          GAME.stageIdx = 0; closeModal(); renderVab(); saveGame(true);
        } },
      { label: 'Abbrechen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

/* ------------------------------- VAB render ---------------------------- */
function renderVab() {
  renderCatalog();
  renderStageBar();
  renderStageDetail();
  renderVabStats();
  drawVab();
  const nameInput = $('#designName');
  if (nameInput && document.activeElement !== nameInput) nameInput.value = GAME.design.name || 'Unbenannte Rakete';
}

function renderCatalog() {
  const tabs = $('#vabCatTabs');
  if (tabs) {
    tabs.innerHTML = CATEGORIES.map(c =>
      '<button class="tab' + (GAME.cat === c.id ? ' active' : '') + '" data-cat="' + c.id + '">' + esc(c.short) + '</button>'
    ).join('');
    $$('#vabCatTabs [data-cat]').forEach(b => b.addEventListener('click', () => {
      GAME.cat = b.dataset.cat;
      renderCatalog();
    }));
  }
  const box = $('#vabParts');
  if (!box) return;
  const q = (GAME.search || '').toLowerCase();
  const list = PARTS.filter(p => p.cat === GAME.cat && (!q || p.name.toLowerCase().indexOf(q) !== -1));
  box.innerHTML = list.map(p => {
    const locked = !hasTech(p.tech);
    const color = (CATEGORIES.find(c => c.id === p.cat) || {}).color || '#3fe0ff';
    const meta = (p.mass ? p.mass.toFixed(2) + ' t' : '') +
      (p.fuel ? ' · ' + p.fuel.toFixed(1) + ' t Treibstoff' : '') +
      (p.thrust ? ' · ' + p.thrust + ' kN · Isp ' + p.isp : '') +
      (p.h ? ' · ' + p.h.toFixed(1) + ' m' : '');
    return '<div class="part' + (locked ? ' locked' : '') + '" data-part="' + p.id + '" title="' + esc(p.desc) + '">' +
      '<div class="part-dot" style="background:' + color + '"></div>' +
      '<div class="part-mid">' +
        '<div class="part-name">' + esc(p.name) + '</div>' +
        '<div class="part-meta">' + esc(meta) + '</div>' +
      '</div>' +
      '<div class="part-cost">' + money(p.cost) + '<small>' + (locked ? esc(TECH_BY_ID[p.tech].name) : '') + '</small></div>' +
    '</div>';
  }).join('') || '<div class="empty-note">Keine Bauteile gefunden.</div>';

  $$('#vabParts [data-part]').forEach(el => el.addEventListener('click', () => {
    const p = PART_BY_ID[el.dataset.part];
    if (!hasTech(p.tech)) { toast('Gesperrt — forsche „' + TECH_BY_ID[p.tech].name + '“ frei.', 'warn'); return; }
    addPart(p.id);
  }));
}

function renderStageBar() {
  const bar = $('#stageBar');
  if (!bar) return;
  const html = GAME.design.stages.map((st, i) => {
    const count = st.parts.reduce((a, p) => a + p.qty, 0);
    return '<div class="stagechip' + (i === GAME.stageIdx ? ' active' : '') + (st.radial ? ' radial' : '') + '" data-stage="' + i + '">' +
      'Stufe ' + (i + 1) + (st.radial ? ' · BOOSTER' : '') + ' [' + count + ']' +
      '<button data-radial="' + i + '" title="Als radialen Booster markieren">⇄</button>' +
      '<button data-delstage="' + i + '" title="Stufe löschen">✕</button>' +
    '</div>';
  }).join('') + '<button class="btn ghost sm" id="btnNewStage2">+ Stufe</button>';
  bar.innerHTML = html;

  $$('#stageBar [data-stage]').forEach(el => el.addEventListener('click', (e) => {
    if (e.target.dataset.radial !== undefined || e.target.dataset.delstage !== undefined) return;
    GAME.stageIdx = Number(el.dataset.stage);
    renderVab();
  }));
  $$('#stageBar [data-radial]').forEach(el => el.addEventListener('click', (e) => {
    e.stopPropagation(); toggleRadial(Number(el.dataset.radial));
  }));
  $$('#stageBar [data-delstage]').forEach(el => el.addEventListener('click', (e) => {
    e.stopPropagation(); removeStage(Number(el.dataset.delstage));
  }));
  const again = $('#btnNewStage2');
  if (again) again.addEventListener('click', addStage);
}

function renderStageDetail() {
  const box = $('#stageDetail');
  const hint = $('#stageHint');
  if (!box) return;
  const st = currentStage();
  if (hint) hint.textContent = st.radial ? 'Radialer Booster — brennt parallel zur vorherigen Stufe' : 'Stufe ' + (GAME.stageIdx + 1);
  if (!st.parts.length) {
    box.innerHTML = '<div class="empty-note">Diese Stufe ist leer. Klicke links im Katalog auf Bauteile, um sie zu montieren.</div>';
    return;
  }
  const sorted = st.parts.slice();
  box.innerHTML = '<div class="stagegrid">' + sorted.map(e => {
    const p = PART_BY_ID[e.id];
    return '<div class="stagepart">' +
      '<span class="qty">' + e.qty + '×</span>' +
      '<span>' + esc(p.name) + '</span>' +
      '<span style="color:#7e94af;font-family:var(--mono);font-size:10px">' + money(p.cost * e.qty) + '</span>' +
      '<button data-rm="' + p.id + '" title="Entfernen">−</button>' +
    '</div>';
  }).join('') + '</div>';
  $$('#stageDetail [data-rm]').forEach(b => b.addEventListener('click', () => removePart(GAME.stageIdx, b.dataset.rm)));
}

function renderVabStats() {
  const box = $('#vabStats');
  if (!box) return;
  const stats = vabStats();
  const checks = PHYSICS.validate(stats, vabContract(), GAME);
  const limits = PHYSICS.buildLimits(GAME);
  const twr = stats.launchTwr;
  const twrClass = twr > 1.15 ? 'ok' : (twr > 0 ? 'bad' : '');
  const massClass = stats.massTotal <= limits.maxMass ? 'ok' : 'bad';
  const heightClass = stats.stackHeight <= limits.maxHeight ? 'ok' : 'bad';
  const partsClass = stats.partsCount <= limits.maxParts ? 'ok' : 'bad';
  const dvPerM = 60;
  const segs = stats.stages.map((s, i) => {
    const colors = ['#3fe0ff', '#3ee08a', '#ffd166', '#ff9a3c', '#a48bff', '#ff5f6d'];
    return '<div style="width:' + Math.min(100, (s.dv / Math.max(600, stats.totalDv)) * 100) + '%;background:' + colors[i % colors.length] + '" title="Stufe ' + (i + 1) + ': ' + Math.round(s.dv) + ' m/s"></div>';
  }).join('');

  box.innerHTML =
    '<div class="bigstat"><span>Startmasse</span><b class="' + massClass + '">' + stats.massTotal.toFixed(2) + ' t</b></div>' +
    '<div class="bigstat"><span>Start-TWR</span><b class="' + twrClass + '">' + twr.toFixed(2) + '</b></div>' +
    '<div class="bigstat"><span>Delta-v gesamt</span><b class="' + (stats.totalDv >= (vabContract() ? vabContract().dv : 500) ? 'ok' : 'warn') + '">' + Math.round(stats.totalDv) + ' m/s</b></div>' +
    '<div class="dvbar">' + segs + '</div>' +
    '<div style="font-family:var(--mono);font-size:10px;color:#7e94af;margin-bottom:8px">' +
      stats.stages.map((s, i) => 'Stufe ' + (i + 1) + ': ' + Math.round(s.dv) + ' m/s' + (s.burnTime ? ' · ' + s.burnTime.toFixed(0) + ' s' : '')).join('<br>') +
    '</div>' +
    '<div class="bigstat"><span>Baukosten</span><b>' + money(launchCost(stats)) + '</b></div>' +
    '<div class="bigstat"><span>Zuverlässigkeit</span><b class="' + (stats.reliability > 0.9 ? 'ok' : 'warn') + '">' + Math.round(stats.reliability * 100) + ' %</b></div>' +
    '<div class="bigstat"><span>Höhe / Teile</span><b class="' + heightClass + '">' + stats.stackHeight.toFixed(1) + ' m / ' + stats.partsCount + '</b></div>' +
    '<div class="bigstat"><span>Trockenmasse</span><b>' + stats.massDry.toFixed(2) + ' t</b></div>' +
    '<div class="bigstat"><span>Crew / Nutzlast</span><b>' + stats.crew + ' / ' + stats.payloadCap + ' t</b></div>' +
    (stats.orbiter ? '<div class="bigstat"><span>Orbiter erkannt</span><b class="ok">Ja</b></div>' : '') +
    (vabPayload() > 0 ? '<div class="bigstat"><span>Auftragsnlast</span><b class="' + (stats.payloadCap >= vabPayload() ? 'ok' : 'bad') + '">' + vabPayload() + ' t</b></div>' : '');

  const warnings = stats.warnings.slice();
  if (stats.partsCount > 0 && !stats.flags.chute && !stats.flags.legs && !stats.flags.wing) {
    warnings.push('Kein Fallschirm und keine Landebeine — die Landung wird ein Aufschlag.');
  }
  if (!stats.flags.heat && stats.totalDv > 2600) {
    warnings.push('Kein Hitzeschild — ein Wiedereintritt aus dem Orbit endet tödlich.');
  }
  GAME.design.stages.forEach((st, i) => {
    if (st.radial || GAME.design.stages.length < 2) return;
    const parts = PHYSICS.expandStage(st);
    const hasBooster = parts.some(p => (p.fn || []).indexOf('booster') !== -1);
    const hasLiquid = parts.some(p => p.thrust && p.fuelType !== 'solid');
    if (hasBooster && !hasLiquid) {
      warnings.push('Stufe ' + (i + 1) + ' enthält nur Feststoffbooster — mit ⇄ als Booster markieren, damit sie parallel zündet.');
    }
  });

  const checkBox = $('#vabChecks');
  if (checkBox) {
    checkBox.innerHTML = checks.map(c =>
      '<div class="check ' + (c.ok ? 'ok' : 'bad') + '"><span class="ico">' + (c.ok ? '✓' : '✕') + '</span>' +
      '<span>' + esc(c.label) + (c.detail ? ' <small>' + esc(c.detail) + '</small>' : '') + '</span></div>'
    ).join('') + warnings.map(w => '<div class="check bad"><span class="ico">!</span><span>' + esc(w) + '</span></div>').join('');
  }
  const goBtn = $('#btnToPad');
  if (goBtn) goBtn.disabled = stats.partsCount === 0;
}

function launchCost(stats) {
  let cost = stats.cost;
  const reuseId = GAME.design.reuseId;
  if (reuseId) {
    const orb = GAME.fleet.find(o => o.id === reuseId);
    if (orb) {
      const rw = runway();
      const orbiterCost = stats.stages.reduce((a, s) => a + s.parts.filter(p => (p.fn || []).indexOf('orbiter') !== -1).reduce((b, p) => b + p.cost, 0), 0);
      cost = cost - orbiterCost + Math.round(orb.value * (rw.maint || 0.1));
    }
  }
  return Math.round(cost);
}

/* ------------------------------- VAB-Canvas ---------------------------- */
function drawVab() {
  const cv = $('#vabCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = cv.clientWidth || 600;
  const H = cv.clientHeight || 380;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.floor(W * dpr) || cv.height !== Math.floor(H * dpr)) {
    cv.width = Math.floor(W * dpr);
    cv.height = Math.floor(H * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  /* Hintergrund */
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, 'rgba(10,22,36,0.9)');
  bg.addColorStop(1, 'rgba(5,11,18,0.95)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const stages = GAME.design.stages;
  let totalM = 0;
  stages.forEach(st => { if (!st.radial) PHYSICS.expandStage(st).forEach(p => { totalM += p.h || 0; }); });
  const maxM = Math.max(6, totalM);
  const limits = PHYSICS.buildLimits(GAME);
  const scale = Math.min((H - 86) / maxM, 24);
  const cx = W / 2;
  const baseY = H - 44;

  /* Maßraster */
  ctx.strokeStyle = 'rgba(63,224,255,0.07)';
  ctx.lineWidth = 1;
  ctx.font = '10px ui-monospace,monospace';
  ctx.fillStyle = 'rgba(126,148,175,0.65)';
  for (let m = 0; m <= maxM + 5; m += 5) {
    const y = baseY - m * scale;
    if (y < 8) break;
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(W - 20, y);
    ctx.stroke();
    ctx.fillText(m + ' m', 22, y - 3);
  }

  /* Rampe */
  ctx.fillStyle = '#0d1c28';
  ctx.fillRect(0, baseY, W, H - baseY);
  ctx.strokeStyle = '#26405f';
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.lineTo(W, baseY);
  ctx.stroke();

  /* VAB-Höhenlimit */
  const limitY = baseY - limits.maxHeight * scale;
  if (limitY > 4) {
    ctx.strokeStyle = 'rgba(255,95,109,0.55)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(16, limitY);
    ctx.lineTo(W - 16, limitY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,95,109,0.8)';
    ctx.fillText('VAB-Limit ' + limits.maxHeight + ' m', W - 132, limitY - 4);
  }

  const empty = !stages.some(st => st.parts.length);
  if (empty) {
    ctx.fillStyle = 'rgba(126,148,175,0.7)';
    ctx.font = '13px "Segoe UI",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Noch keine Bauteile montiert.', cx, H / 2 - 8);
    ctx.font = '11px "Segoe UI",sans-serif';
    ctx.fillStyle = 'rgba(126,148,175,0.45)';
    ctx.fillText('Wähle links ein Bauteil — es erscheint auf der Startrampe.', cx, H / 2 + 12);
    ctx.textAlign = 'left';
    return;
  }

  let y = baseY;
  const stageLabels = [];
  stages.forEach((st, i) => {
    const parts = PHYSICS.expandStage(st);
    if (!parts.length) return;
    if (st.radial) {
      /* Seitliche Booster */
      const hM = parts.reduce((a, p) => a + (p.h || 0), 0);
      const hPx = Math.max(12, hM * scale);
      const bw = Math.max(8, 0.9 * scale);
      const offset = Math.max(20, ((Math.max.apply(null, parts.map(p => p.w || 1)) || 1) * scale) * 0.55 + 12);
      [-1, 1].forEach(side => {
        const x = cx + side * offset;
        const g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
        g.addColorStop(0, '#5b6876');
        g.addColorStop(0.5, '#dfe8f1');
        g.addColorStop(1, '#5b6876');
        ctx.fillStyle = g;
        roundRectPath(ctx, x - bw / 2, y - hPx, bw, hPx, 3);
        ctx.fill();
        ctx.fillStyle = '#4b5865';
        ctx.beginPath();
        ctx.moveTo(x - bw / 2, y);
        ctx.lineTo(x + bw / 2, y);
        ctx.lineTo(x, y + 7);
        ctx.closePath();
        ctx.fill();
      });
      stageLabels.push({ i, y: y - hPx / 2, text: 'Booster' });
      return;
    }

    const sorted = parts.slice().sort((a, b) => partOrder(a) - partOrder(b));
    sorted.forEach(p => {
      const hPx = Math.max(3, (p.h || 0.5) * scale);
      const wPx = Math.max(10, (p.w || 1) * scale * 0.62);
      const cat = CATEGORIES.find(c => c.id === p.cat) || { color: '#3fe0ff' };
      const grad = ctx.createLinearGradient(cx - wPx / 2, 0, cx + wPx / 2, 0);
      grad.addColorStop(0, '#46525f');
      grad.addColorStop(0.35, '#dbe6f0');
      grad.addColorStop(0.72, '#b6c5d3');
      grad.addColorStop(1, '#485463');
      ctx.fillStyle = grad;
      roundRectPath(ctx, cx - wPx / 2, y - hPx, wPx, hPx, Math.min(4, hPx / 3));
      ctx.fill();
      /* Farbmarkierung */
      ctx.fillStyle = cat.color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(cx - wPx / 2, y - hPx + Math.min(3, hPx / 2), 2.5, Math.max(2, hPx - 6));
      ctx.globalAlpha = 1;
      /* Triebwerk */
      if (p.thrust) {
        ctx.fillStyle = '#4b5865';
        ctx.beginPath();
        ctx.moveTo(cx - wPx * 0.42, y);
        ctx.lineTo(cx + wPx * 0.42, y);
        ctx.lineTo(cx + wPx * 0.3, y + 8);
        ctx.lineTo(cx - wPx * 0.3, y + 8);
        ctx.closePath();
        ctx.fill();
      }
      /* Label bei genug Platz */
      if (hPx > 16) {
        ctx.save();
        ctx.font = '9px ui-monospace,monospace';
        ctx.fillStyle = 'rgba(8,18,28,0.75)';
        ctx.textAlign = 'center';
        ctx.fillText(p.id.replace(/_/g, ' '), cx, y - hPx / 2 + 3);
        ctx.restore();
      }
      y -= hPx;
    });

    /* Nutzlastspitze */
    ctx.fillStyle = '#dbe6f0';
    ctx.beginPath();
    ctx.moveTo(cx - 9, y);
    ctx.lineTo(cx + 9, y);
    ctx.lineTo(cx, y - 14);
    ctx.closePath();
    ctx.fill();
    y -= 14;

    stageLabels.push({ i, y: y + 8, text: 'Stufe ' + (i + 1) });
  });

  /* Stufenlabels links */
  ctx.font = '10px ui-monospace,monospace';
  stageLabels.forEach(l => {
    ctx.fillStyle = 'rgba(63,224,255,0.75)';
    ctx.fillText(l.text, 14, l.y);
    ctx.strokeStyle = 'rgba(63,224,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(14 + ctx.measureText(l.text).width + 6, l.y - 3);
    ctx.lineTo(cx - Math.max(16, Math.min(46, (W * 0.2))), l.y - 3);
    ctx.stroke();
  });

  /* Gesamthöhe rechts */
  const totalH = (baseY - y) / scale;
  ctx.fillStyle = '#3fe0ff';
  ctx.font = '600 11px ui-monospace,monospace';
  ctx.textAlign = 'right';
  ctx.fillText(totalH.toFixed(1) + ' m', W - 16, baseY - 10);
  ctx.font = '10px ui-monospace,monospace';
  ctx.fillStyle = 'rgba(126,148,175,0.7)';
  ctx.fillText(totalH > limits.maxHeight ? 'ZU HOCH' : 'Höhe ok', W - 16, baseY - 24);
  ctx.textAlign = 'left';

  const scaleEl = $('#vabScale');
  if (scaleEl) scaleEl.textContent = '1 m ≈ ' + scale.toFixed(0) + ' px';
}

function partOrder(p) {
  const fn = p.fn || [];
  if (fn.indexOf('engine') !== -1) return 0;
  if (fn.indexOf('tank') !== -1) return 1;
  if (fn.indexOf('decoupler') !== -1) return 3;
  if (fn.indexOf('capsule') !== -1 || fn.indexOf('probe') !== -1) return 5;
  return 2;
}

function roundRectPath(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* ------------------------------- Baupläne ------------------------------- */
function saveBlueprintPrompt() {
  modal({
    title: 'Bauplan speichern',
    sub: 'Der aktuelle Entwurf wird in deiner Sammlung gespeichert.',
    body: '<input class="design-name" id="bpName" value="' + esc(GAME.design.name) + '" style="width:100%">',
    actions: [
      { label: 'Speichern', cls: 'primary', onClick: () => {
          const name = ($('#bpName').value || 'Bauplan').trim();
          GAME.design.name = name;
          GAME.blueprints = GAME.blueprints || [];
          GAME.blueprints.push({ name, design: JSON.parse(JSON.stringify({ name, stages: GAME.design.stages, reuseId: GAME.design.reuseId })) });
          closeModal(); renderVab(); saveGame(true); toast('Bauplan „' + name + '“ gespeichert.', 'good');
        } },
      { label: 'Abbrechen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

function openBlueprints() {
  const list = GAME.blueprints || [];
  const body = list.length
    ? list.map((b, i) =>
        '<div class="stagepart" style="margin-bottom:5px"><span class="qty">' + (i + 1) + '</span>' +
        '<span>' + esc(b.name) + '</span><span style="color:#7e94af">' + b.design.stages.length + ' Stufen</span>' +
        '<button data-bp="' + i + '">laden</button></div>'
      ).join('')
    : '<div class="empty-note">Noch keine Baupläne gespeichert.</div>';
  modal({
    title: 'Baupläne',
    sub: 'Gespeicherte Entwürfe laden',
    body: body,
    actions: [{ label: 'Schließen', cls: 'ghost', onClick: closeModal }]
  });
  $$('#modalRoot [data-bp]').forEach(btn => btn.addEventListener('click', () => {
    const bp = GAME.blueprints[Number(btn.dataset.bp)];
    if (!bp) return;
    GAME.design = JSON.parse(JSON.stringify(bp.design));
    GAME.stageIdx = 0;
    closeModal(); renderVab(); saveGame(true);
    toast('Bauplan geladen.', 'good');
  }));
}

function exportBlueprint() {
  const json = JSON.stringify(GAME.design, null, 2);
  modal({
    title: 'Bauplan exportieren',
    sub: 'JSON zum Teilen oder Sichern.',
    body: '<textarea readonly>' + esc(json) + '</textarea>',
    actions: [
      { label: 'Kopieren', cls: '', onClick: () => {
          const ta = $('#modalRoot textarea'); ta.select(); document.execCommand('copy'); toast('Kopiert.', 'good');
        } },
      { label: 'Schließen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

function importBlueprint() {
  modal({
    title: 'Bauplan importieren',
    sub: 'Füge einen zuvor exportierten Bauplan ein.',
    body: '<textarea id="bpImport" placeholder="{ &quot;name&quot;: … }"></textarea>',
    actions: [
      { label: 'Importieren', cls: 'primary', onClick: () => {
          try {
            const d = JSON.parse($('#bpImport').value);
            if (!d || !d.stages || !d.stages.length) throw new Error('Keine Stufen gefunden');
            GAME.design = { name: d.name || 'Importierter Bauplan', stages: d.stages };
            GAME.stageIdx = 0;
            closeModal(); renderVab(); saveGame(true); toast('Bauplan importiert.', 'good');
          } catch (e) { toast('Import fehlgeschlagen: ' + e.message, 'bad'); }
        } },
      { label: 'Abbrechen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

function loadOrbiterIntoVab(id) {
  const orb = GAME.fleet.find(o => o.id === id);
  if (!orb) return;
  GAME.design = JSON.parse(JSON.stringify(orb.design));
  GAME.design.name = orb.name;
  GAME.design.reuseId = orb.id;
  GAME.stageIdx = 0;
  switchScreen('vab');
  toast('Orbiter „' + orb.name + '“ in die Montagehalle geladen (Wartungsmodus).', 'good');
}

/* ------------------------------- Tech-Baum ------------------------------ */
function techStatus(t) {
  if (hasTech(t.id)) return 'researched';
  const reqOk = (t.req || []).every(r => hasTech(r));
  const tierOk = t.tier <= techTierAvailable();
  if (reqOk && tierOk) return 'available';
  return 'locked';
}

function renderTech() {
  const wrap = $('#techNodes');
  const svg = $('#techLines');
  if (!wrap || !svg) return;

  const pos = id => {
    const t = TECH_BY_ID[id];
    return { x: 24 + t.x * 216 + 88, y: 22 + t.y * 118 + 30 };
  };

  let lines = '';
  TECH.forEach(t => {
    (t.req || []).forEach(r => {
      const a = pos(r), b = pos(t.id);
      const done = hasTech(r) && hasTech(t.id);
      const open = hasTech(r);
      lines += '<path d="M ' + a.x + ' ' + a.y + ' C ' + (a.x + 70) + ' ' + a.y + ', ' + (b.x - 70) + ' ' + b.y + ', ' + b.x + ' ' + b.y + '" fill="none" stroke="' +
        (done ? 'rgba(62,224,138,0.65)' : open ? 'rgba(63,224,255,0.4)' : 'rgba(38,64,95,0.55)') + '" stroke-width="' + (done ? 2.2 : 1.6) + '"/>';
    });
  });
  svg.setAttribute('width', '1340');
  svg.setAttribute('height', '520');
  svg.innerHTML = lines;

  wrap.innerHTML = TECH.map(t => {
    const status = techStatus(t);
    const left = 24 + t.x * 216;
    const top = 22 + t.y * 118;
    return '<button class="tech-node ' + status + '" style="left:' + left + 'px;top:' + top + 'px' + (GAME.techSelected === t.id ? ';outline:1px solid rgba(63,224,255,.5)' : '') + '" data-tech="' + t.id + '">' +
      '<div class="tn-tier">TIER ' + t.tier + '</div>' +
      '<div class="tn-name">' + esc(t.name) + '</div>' +
      '<div class="tn-cost">' + (t.cost === 0 ? 'Start' : t.cost + ' FP') + '</div>' +
      (status === 'researched' ? '<span class="tn-badge">erforscht</span>' : status === 'available' ? '<span class="tn-badge">bereit</span>' : '') +
    '</button>';
  }).join('');

  $$('#techNodes [data-tech]').forEach(b => b.addEventListener('click', () => {
    GAME.techSelected = b.dataset.tech;
    renderTech();
  }));

  const labHint = $('#labHint');
  if (labHint) labHint.textContent = 'Forschungslabor Stufe ' + (GAME.buildings.lab || 1) + ' → maximal Tier ' + techTierAvailable() + ' · ' + GAME.fp + ' FP verfügbar';

  renderTechDetail();
}

function renderTechDetail() {
  const box = $('#techDetail');
  if (!box) return;
  const t = TECH_BY_ID[GAME.techSelected] || TECH[0];
  const status = techStatus(t);
  const unlockList = (t.unlocks || []).map(id => {
    const p = PART_BY_ID[id];
    return '<div>' + esc(p.name) + ' <span style="color:#7e94af;font-size:10px">· ' + money(p.cost) + '</span></div>';
  }).join('');
  const reqs = (t.req || []).map(r => '<span class="req ' + (hasTech(r) ? 'ok' : '') + '">' + esc(TECH_BY_ID[r].name) + '</span>').join('') || '<span class="req">keine</span>';
  const canResearch = status === 'available' && GAME.fp >= t.cost;
  box.innerHTML =
    '<h3>' + esc(t.name) + '</h3>' +
    '<div style="color:#7e94af;font-size:11.5px;margin-bottom:8px">Tier ' + t.tier + ' · ' + (t.cost === 0 ? 'Starttechnologie' : t.cost + ' FP') + '</div>' +
    '<p style="color:#c6d8ea">' + esc(t.desc) + '</p>' +
    '<h3 style="margin-top:14px">Voraussetzungen</h3>' +
    '<div class="reqrow">' + reqs + '</div>' +
    '<h3 style="margin-top:14px">Schaltet frei</h3>' +
    '<div class="unlocklist">' + unlockList + '</div>' +
    (status === 'researched'
      ? '<div class="btn wide" style="text-align:center;border-color:#3ee08a;color:#3ee08a;background:rgba(62,224,138,.08)">✓ Bereits erforscht</div>'
      : '<button class="btn primary wide" id="btnResearch"' + (canResearch ? '' : ' disabled') + '>' +
        (status === 'locked' ? 'Voraussetzungen fehlen' : GAME.fp < t.cost ? 'Zu wenig FP (' + t.cost + ')' : 'Erforschen (' + t.cost + ' FP)') +
        '</button>') +
    (t.tier > techTierAvailable() ? '<div class="empty-note">Forschungslabor ausbauen, um Tier ' + t.tier + ' zu erreichen.</div>' : '');
  const btn = $('#btnResearch');
  if (btn) btn.addEventListener('click', () => researchTech(t.id));
}

function researchTech(id) {
  const t = TECH_BY_ID[id];
  if (!t) return;
  if (hasTech(id)) return;
  if (techStatus(t) !== 'available') { toast('Voraussetzungen nicht erfüllt.', 'warn'); return; }
  if (GAME.fp < t.cost) { toast('Zu wenig Forschungspunkte.', 'warn'); return; }
  GAME.fp -= t.cost;
  GAME.tech.push(id);
  passDays(2);
  logEvent('Technologie erforscht: ' + t.name + ' (' + t.cost + ' FP).', 'good');
  toast('Erforscht: ' + t.name, 'good');
  renderAll();
  saveGame(true);
}
/* =========================================================================
   ORBIT MANAGER — app.js (Teil 3/3)
   Personal, Hangar, Startablauf, Missionsauswertung, Ereignisse, Init.
   ========================================================================= */

/* ------------------------------- Personal ------------------------------- */
const ROLES = {
  Pilot: { icon: '✈', desc: '+4 % Landegenauigkeit pro Pilot' },
  Ingenieur: { icon: '🔧', desc: '+1,5 % Zuverlässigkeit pro Ingenieur' },
  Wissenschaftler: { icon: '🔬', desc: '+10 % Forschungsertrag pro Wissenschaftler' }
};

function renderStaff() {
  const maxCrew = materials().eff('crew').maxCrew;
  const box = $('#crewPool');
  if (box) {
    box.innerHTML = GAME.astronauts.length
      ? GAME.astronauts.map(a =>
          '<div class="crew">' +
            '<div class="avatar">' + (ROLES[a.role] ? ROLES[a.role].icon : '👤') + '</div>' +
            '<div><div class="cname">' + esc(a.name) + '</div><div class="cmeta">' + esc(a.role) + ' · ' + a.missions + ' Missionen</div></div>' +
            '<div class="lvl">Lv ' + a.level + '</div>' +
          '</div>'
        ).join('')
      : '<div class="empty-note">' + (maxCrew === 0 ? 'Der Astronautenkomplex ist gesperrt. Baue ihn auf Stufe 2 aus.' : 'Noch keine Astronauten an Bord.') + '</div>';
  }
  const hint = $('#crewHint');
  if (hint) hint.textContent = GAME.astronauts.length + ' / ' + maxCrew + ' Plätze';

  const hireRow = $('#hireCrewRow');
  if (hireRow) {
    hireRow.innerHTML = '<button class="btn sm' + (GAME.astronauts.length >= maxCrew ? ' ghost' : '') + '" id="btnHireCrew"' +
      (GAME.astronauts.length >= maxCrew ? ' disabled' : '') + '>Astronaut anheuern (15.000 $)</button>';
    const b = $('#btnHireCrew');
    if (b) b.addEventListener('click', hireAstronaut);
  }

  const engBox = $('#engPool');
  if (engBox) {
    engBox.innerHTML = GAME.engineers
      ? '<div class="crew"><div class="avatar">🛠</div><div><div class="cname">' + GAME.engineers + ' Bodeningenieure</div>' +
        '<div class="cmeta">Bauzeit -' + (GAME.engineers * 0.6).toFixed(1) + ' Tage · Fixkosten ' + money(GAME.engineers * 2500) + '/Monat</div></div>' +
        '<div class="lvl">' + GAME.engineers + '×</div></div>'
      : '<div class="empty-note">Keine Ingenieure angestellt.</div>';
  }
  const engHint = $('#engHint');
  if (engHint) engHint.textContent = GAME.engineers + ' angestellt';

  const hireEng = $('#hireEngRow');
  if (hireEng) {
    hireEng.innerHTML = '<button class="btn sm" id="btnHireEng"' + (GAME.engineers >= 12 ? ' disabled' : '') + '>Ingenieur einstellen (8.000 $)</button>';
    const b = $('#btnHireEng');
    if (b) b.addEventListener('click', hireEngineer);
  }

  renderHangar();
  renderMilestones();

  const opt = $('#optionsBox');
  if (opt) {
    opt.innerHTML =
      '<div class="kv"><span>Sandbox-Modus</span><b>' + (GAME.sandbox ? 'AN' : 'AUS') + '</b></div>' +
      '<div class="mini-actions">' +
        '<button class="btn ghost sm" id="btnSandbox2">Sandbox ' + (GAME.sandbox ? 'deaktivieren' : 'aktivieren') + '</button>' +
        '<button class="btn ghost sm" id="btnSave2">Speichern</button>' +
        '<button class="btn ghost sm" id="btnReset">Neues Spiel</button>' +
      '</div>' +
      '<div class="empty-note">Sandbox: unbegrenzt Kapital, alle Technologien frei. Der Spielstand kann jederzeit exportiert werden.</div>';
    const s2 = $('#btnSandbox2');
    if (s2) s2.addEventListener('click', toggleSandbox);
    const sv = $('#btnSave2');
    if (sv) sv.addEventListener('click', () => saveGame());
    const rs = $('#btnReset');
    if (rs) rs.addEventListener('click', resetGame);
  }
}

function hireAstronaut() {
  const maxCrew = materials().eff('crew').maxCrew;
  if (GAME.astronauts.length >= maxCrew) { toast('Keine freien Plätze im Astronautenkomplex.', 'warn'); return; }
  if (GAME.money < 15000 && !GAME.sandbox) { toast('Nicht genug Kapital.', 'bad'); return; }
  if (!GAME.sandbox) GAME.money -= 15000;
  const roles = ['Pilot', 'Ingenieur', 'Wissenschaftler'];
  const role = roles[Math.floor(Math.random() * roles.length)];
  GAME.astronauts.push({
    id: 'a' + Date.now(),
    name: NAMES_FIRST[Math.floor(Math.random() * NAMES_FIRST.length)] + ' ' + NAMES_LAST[Math.floor(Math.random() * NAMES_LAST.length)],
    role, level: 1, missions: 0
  });
  logEvent('Astronaut angeheuert (' + role + ').', 'info');
  renderStaff(); renderTop(); saveGame(true);
}

function hireEngineer() {
  if (GAME.engineers >= 12) return;
  if (GAME.money < 8000 && !GAME.sandbox) { toast('Nicht genug Kapital.', 'bad'); return; }
  if (!GAME.sandbox) GAME.money -= 8000;
  GAME.engineers++;
  renderStaff(); renderTop(); saveGame(true);
}

function renderHangar() {
  const box = $('#hangarList');
  if (!box) return;
  const rw = runway();
  const hint = $('#hangarHint');
  if (hint) hint.textContent = GAME.fleet.length + ' / ' + (rw.slots || 0) + ' Plätze';
  box.innerHTML = GAME.fleet.length
    ? GAME.fleet.map(o =>
        '<div class="orbiter">' +
          '<div class="orbiter-top"><div><div class="orbiter-name">' + esc(o.name) + '</div>' +
          '<div class="orbiter-meta">' + o.missions + ' Flüge · Wartung ' + money(Math.round(o.value * (rw.maint || 0.1))) + '</div></div>' +
          '<button class="btn sm ghost" data-orb="' + o.id + '">Montieren</button></div>' +
        '</div>'
      ).join('')
    : '<div class="empty-note">Kein Orbiter im Hangar. Lande ein Shuttle auf der Piste, um es dauerhaft wiederzuverwenden.</div>';
  $$('#hangarList [data-orb]').forEach(b => b.addEventListener('click', () => loadOrbiterIntoVab(b.dataset.orb)));
}

function renderMilestones() {
  const box = $('#milestoneList');
  if (!box) return;
  box.innerHTML = MILESTONES.map(m => {
    let done = false;
    try { done = !!m.check(GAME); } catch (e) { done = false; }
    return '<div class="milestone' + (done ? ' done' : '') + '">' +
      '<span class="mico">' + (done ? '🏆' : '○') + '</span>' +
      '<div>' + esc(m.name) + '<small>' + esc(m.desc) + '</small></div>' +
    '</div>';
  }).join('');
}

function toggleSandbox() {
  GAME.sandbox = !GAME.sandbox;
  if (GAME.sandbox) {
    GAME.money = 99999999;
    TECH.forEach(t => { if (!hasTech(t.id)) GAME.tech.push(t.id); });
    logEvent('Sandbox-Modus aktiviert.', 'info');
  } else {
    GAME.money = Math.min(GAME.money, 100000);
    GAME.tech = ['T0_START'];
    logEvent('Sandbox-Modus deaktiviert — Fortschritt zurückgesetzt.', 'warn');
  }
  renderAll(); saveGame(true);
}

function resetGame() {
  modal({
    title: 'Neues Spiel starten?',
    sub: 'Der aktuelle Spielstand wird gelöscht.',
    actions: [
      { label: 'Löschen & neu starten', cls: 'danger', onClick: () => {
          localStorage.removeItem(SAVE_KEY);
          GAME = defaultGame();
          refreshOffers(true);
          closeModal(); renderAll(); switchScreen('base'); saveGame(true);
          toast('Neues Spiel gestartet.', 'good');
        } },
      { label: 'Abbrechen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

/* ------------------------------- Startablauf ---------------------------- */
function bailout() {
  if (GAME.day - GAME.lastBailoutDay < 180) {
    toast('Subvention erst wieder an Tag ' + (GAME.lastBailoutDay + 180) + ' verfügbar.', 'warn');
    return;
  }
  GAME.money += 25000;
  GAME.rep = clamp(GAME.rep - 10, 0, 100);
  GAME.lastBailoutDay = GAME.day;
  logEvent('Regierungs-Subvention bewilligt: +25.000 $, -10 Ruf.', 'warn');
  renderAll(); saveGame(true);
  toast('Subvention: +25.000 $', 'warn');
}

function softlockHelp() {
  const actions = [];
  if (GAME.loanOwed <= 0) {
    actions.push({ label: 'Bankkredit (100.000 $)', cls: 'primary', onClick: () => { closeModal(); borrow(); } });
  }
  if (GAME.day - GAME.lastAidDay >= 365) {
    actions.push({ label: 'Notfallhilfe (50.000 $, -15 ★)', cls: '', onClick: () => { closeModal(); emergencyAid(); } });
  }
  if (GAME.day - GAME.lastBailoutDay >= 180) {
    actions.push({ label: 'Subvention (25.000 $, -10 ★)', cls: '', onClick: () => { closeModal(); bailout(); } });
  }
  actions.push({ label: 'Schließen', cls: 'ghost', onClick: closeModal });
  modal({
    title: 'Kasse leer',
    sub: 'Mit ' + money(GAME.money) + ' lässt sich keine startklare Rakete bauen.',
    body: '<div class="empty-note">Jeder Ausweg kostet etwas: der Kredit Zinsen, Hilfen und Subventionen deinen Ruf. ' +
      'Danach kannst du wieder eine einfache Höhensonde (ab ca. 10.000 $) bauen und Aufträge annehmen.</div>',
    actions
  });
}

function startPrep() {
  const contract = vabContract();
  const stats = vabStats();
  if (!stats.partsCount) { toast('Zuerst eine Rakete in der Montagehalle bauen.', 'warn'); switchScreen('vab'); return; }
  if (GAME.money < 9000 && !GAME.sandbox) { softlockHelp(); return; }

  const checks = PHYSICS.validate(stats, contract, GAME);
  const bad = checks.filter(c => !c.ok);
  if (bad.length) {
    modal({
      title: 'Go / No-Go — Start verweigert',
      sub: 'Die Startleitung hat folgende Punkte beanstandet:',
      body: '<div class="check-list">' + bad.map(c =>
        '<div class="check bad"><span class="ico">✕</span><span>' + esc(c.label) + (c.detail ? ' <small>' + esc(c.detail) + '</small>' : '') + '</span></div>'
      ).join('') + '</div>',
      actions: [
        { label: 'Zur Montagehalle', cls: 'primary', onClick: () => { closeModal(); switchScreen('vab'); } }
      ]
    });
    return;
  }

  const m = materials();
  const forecast = !!m.eff('control').forecast;
  const weather = rollWeather(forecast);
  const cost = launchCost(stats);

  GAME.prep = { contract, stats, weather, cost, forecast };
  fillPrep();
  switchScreen('launch');
  const prep = $('#launchPrep');
  if (prep) prep.classList.remove('hidden');
  const hud = $('#flightHud');
  if (hud) hud.classList.add('hidden');
  const logBox = $('#missionLogBox');
  if (logBox) logBox.innerHTML = '';
}

function fillPrep() {
  const p = GAME.prep;
  if (!p) return;
  const c = p.contract;
  const stats = p.stats;
  $('#prepMissionTitle').textContent = c ? c.title : 'Testflug ohne Auftrag';
  $('#prepMissionSub').textContent = GAME.design.name + ' · ' + stats.partsCount + ' Bauteile · ' + Math.round(stats.totalDv) + ' m/s Δv';

  $('#prepWeather').innerHTML =
    '<div class="wico">' + p.weather.icon + '</div>' +
    '<div><div class="wname">' + esc(p.weather.name) + '</div><div class="wdesc">' + esc(p.weather.desc) + '</div></div>' +
    (p.forecast ? '<span class="tag" style="margin-left:auto">Vorhersage</span>' : '');

  const checks = PHYSICS.validate(stats, c, GAME);
  $('#prepChecks').innerHTML = checks.map(ch =>
    '<div class="check ' + (ch.ok ? 'ok' : 'bad') + '"><span class="ico">' + (ch.ok ? '✓' : '✕') + '</span>' +
    '<span>' + esc(ch.label) + (ch.detail ? ' <small>' + esc(ch.detail) + '</small>' : '') + '</span></div>'
  ).join('');

  const cEff = materials().eff('control');
  $('#prepMission').innerHTML =
    '<div class="kv"><span>Auftraggeber</span><b>' + esc(c ? c.client : '–') + '</b></div>' +
    '<div class="kv"><span>Ziel-Δv</span><b>' + (c ? fmt(c.dv) + ' m/s' : 'frei') + '</b></div>' +
    '<div class="kv"><span>Zahlung bei Erfolg</span><b style="color:#3ee08a">' + (c ? money(Math.round(c.pay * 0.8)) : '–') + '</b></div>' +
    '<div class="kv"><span>Forschung / Ruf</span><b>' + (c ? c.fp + ' FP · +' + c.rep + ' ★' : '5 FP') + '</b></div>' +
    '<div class="kv"><span>Baukosten</span><b style="color:#ffd166">' + money(p.cost) + '</b></div>' +
    '<div class="kv"><span>Wetterrisiko</span><b>' + Math.round(p.weather.risk * 100) + ' %</b></div>' +
    '<div class="kv"><span>Zuverlässigkeit</span><b>' + Math.round(stats.reliability * 100) + ' %</b></div>' +
    (GAME.nextRisk > 0 ? '<div class="kv"><span>Zusätzliches Risiko</span><b style="color:#ff5f6d">+' + Math.round(GAME.nextRisk * 100) + ' %</b></div>' : '');

  const opts = [];
  if (c) {
    opts.push('<label class="opt-row"><input type="checkbox" id="optInsurance"> Versicherung (+10 % Auftragswert, deckt Vertragsstrafe)</label>');
    opts.push('<label class="opt-row"><input type="checkbox" id="optSponsor"' + (GAME.rep >= 20 ? '' : ' disabled') + '> Sponsor-Logo (+15.000 $ bei Erfolg' + (GAME.rep < 20 ? ', ab 20 ★' : '') + ')</label>');
  }
  opts.push('<label class="opt-row"><input type="checkbox" id="optAutopilot"' + (cEff.autopilot ? '' : ' disabled') + '> Autopilot (Schwerkraftwende automatisch' + (cEff.autopilot ? '' : ', ab Kontrollzentrum Stufe 4') + ')</label>');
  $('#prepOptions').innerHTML = opts.join('');
  const ins = $('#optInsurance');
  if (ins) {
    ins.checked = !!GAME.insurance;
    ins.addEventListener('change', () => { GAME.insurance = ins.checked; });
  }
  const sp = $('#optSponsor');
  if (sp) { sp.checked = !!GAME.sponsor; sp.addEventListener('change', () => { GAME.sponsor = sp.checked; }); }
}

function insufficientFunds(cost) {
  modal({
    title: 'Kapital reicht nicht',
    sub: 'Für diesen Start fehlen ' + money(cost - GAME.money) + '.',
    body: '<div class="kv"><span>Verfügbar</span><b>' + money(GAME.money) + '</b></div>' +
          '<div class="kv"><span>Benötigt</span><b style="color:#ff5f6d">' + money(cost) + '</b></div>' +
          '<div class="empty-note">Ein Bankkredit (bis 100.000 $) oder die staatliche Notfallhilfe bringen dich wieder ins Spiel.</div>',
    actions: [
      { label: 'Kredit aufnehmen', cls: 'primary', onClick: () => { closeModal(); borrow(); } },
      { label: 'Notfallhilfe', cls: '', onClick: () => { closeModal(); emergencyAid(); } },
      { label: 'Abbrechen', cls: 'ghost', onClick: closeModal }
    ]
  });
}

function beginCountdown() {
  const p = GAME.prep;
  if (!p) return;
  if (LAUNCH) { LAUNCH.destroy(); LAUNCH = null; }
  if (GAME.money < p.cost && !GAME.sandbox) { insufficientFunds(p.cost); return; }

  if (!GAME.sandbox) GAME.money -= p.cost;
  const buildDays = Math.max(1, Math.ceil(p.stats.partsCount / 5) - Math.floor(GAME.engineers * 0.6));
  passDays(buildDays);

  const insuranceCost = p.contract ? Math.round(p.contract.pay * 0.1) : 0;
  const insured = !!GAME.insurance && !!p.contract;
  if (insured) GAME.money = Math.max(0, GAME.money - insuranceCost);

  /* Crew-Boni */
  const pilots = GAME.astronauts.filter(a => a.role === 'Pilot').length;
  const engs = GAME.astronauts.filter(a => a.role === 'Ingenieur').length;
  const scis = GAME.astronauts.filter(a => a.role === 'Wissenschaftler').length;
  const crewRel = materials().eff('crew').relBonus || 0;
  p.stats.reliability = clamp(p.stats.reliability + GAME.nextRel + engs * 0.015 + crewRel, 0.35, 0.99);

  const flightContract = p.contract || {
    id: 'testflight', title: 'Testflug (100 km)', client: 'Eigene Organisation',
    tier: 0, dv: 0, payload: 0, crew: 0, kind: 'altitude', targetAlt: 100,
    pay: 0, fp: 5, rep: 0, requires: [], days: 0
  };

  GAME.launch = {
    contract: p.contract,
    stats: p.stats,
    cost: p.cost,
    insured,
    insuranceCost,
    sponsor: !!GAME.sponsor,
    scientists: scis,
    pilots,
    weather: p.weather,
    design: JSON.parse(JSON.stringify(GAME.design)),
    done: false
  };

  const canvas = $('#flightCanvas');
  LAUNCH = new LaunchSim({
    canvas,
    stats: p.stats,
    contract: flightContract,
    designName: GAME.design.name,
    weather: p.weather,
    options: {
      autopilot: $('#optAutopilot') ? $('#optAutopilot').checked : false,
      weatherPenalty: GAME.nextRisk,
      pilotBonus: pilots * 0.04
    },
    onFinish: handleLaunchFinish
  });
  GAME.nextRel = 0;
  GAME.nextRisk = 0;
  LAUNCH.beginCountdown();
  $('#launchPrep').classList.add('hidden');
  saveGame(true);
}

/* ------------------------------- Auswertung ----------------------------- */
function handleLaunchFinish(res) {
  const L = GAME.launch;
  if (!L || L.done) return;
  L.done = true;
  const c = L.contract;
  const stats = L.stats;
  const orbiterCost = stats.stages.reduce((a, s) => a + s.parts.filter(p => (p.fn || []).indexOf('orbiter') !== -1).reduce((b, p) => b + p.cost, 0), 0);

  GAME.stats.launches++;
  if (res.altitudeRecord > GAME.stats.maxAlt) GAME.stats.maxAlt = res.altitudeRecord;

  let earned = 0, fpGain = 0, repGain = 0, refund = 0;
  const bonusNotes = [];

  /* Bergung */
  const rate = recoveryRate();
  stats.stages.forEach((s, i) => {
    const stageCost = s.parts.reduce((a, p) => a + p.cost, 0);
    const isOrbStage = s.parts.some(p => (p.fn || []).indexOf('orbiter') !== -1);
    if (i < res.stagesDropped) {
      refund += stageCost * rate * 0.85;
    } else if (res.landed && !isOrbStage) {
      refund += stageCost * rate;
    }
  });
  if (res.success && stats.reusableBooster) refund += (stats.stages[0] ? stats.stages[0].parts.reduce((a, p) => a + p.cost, 0) : 0) * 0.8;
  refund = Math.min(Math.round(refund), Math.round(L.cost * 0.9));

  if (res.success) {
    GAME.stats.successes++;
    if (c) {
      earned += Math.round(c.pay * 0.8);
      fpGain += Math.round(c.fp * (1 + labFpBonus())) * (1 + L.scientists * 0.1);
      repGain += c.rep;
      if (c.bonus) {
        if (c.bonus.type === 'cheap' && L.cost < c.bonus.value) {
          const b = Math.round(c.pay * 0.2);
          earned += b; bonusNotes.push('Bonusziel „Startkosten unter ' + fmt(c.bonus.value) + ' $" erfüllt: +' + money(b));
        } else if (c.bonus.type === 'science' && stats.scienceParts.length > 0) {
          const b = Math.round(c.fp * 0.25);
          fpGain += b; bonusNotes.push('Bonusziel „Wissenschaftsnutzlast": +' + b + ' FP');
        } else if (c.bonus.type === 'recoverAll' && res.stagesDropped >= 0 && res.landed) {
          const b = Math.round(c.fp * 0.25);
          fpGain += b; bonusNotes.push('Bonusziel „Alle Stufen geborgen": +' + b + ' FP');
        }
      }
      if (L.sponsor && GAME.rep >= 20) {
        earned += 15000;
        bonusNotes.push('Sponsoren-Logo: +15.000 $');
      }
      if (stats.flags.station && (c.kind === 'dock')) {
        if (!GAME.station) { GAME.station = true; bonusNotes.push('Raumstation in Betrieb genommen: +20 FP, +15.000 $ / Monat'); GAME.fp += 20; }
      }
      if (c.kind === 'orbit' || c.kind === 'geo' || c.kind === 'dock') GAME.stats.orbits++;
      if (c.kind === 'moon' || c.kind === 'moonLand') GAME.stats.moons++;
      if (c.kind === 'mars') GAME.stats.mars++;
      if (!c.generated && GAME.completed.indexOf(c.id) === -1) GAME.completed.push(c.id);
    } else {
      fpGain += 5;
      bonusNotes.push('Testflug: +5 FP');
    }
    /* Erfahrung der Triebwerke */
    stats.stages.forEach(s => s.engines.forEach(e => {
      GAME.partExp[e.id] = (GAME.partExp[e.id] || 0) + 1;
    }));
    /* Astronauten-Erfahrung */
    GAME.astronauts.forEach(a => { a.missions++; if (a.missions % 3 === 0) a.level++; });
  } else {
    GAME.stats.failures++;
    if (c) {
      const upfront = Math.round(c.pay * 0.2);
      const penalty = Math.round(c.pay * 0.1);
      if (!L.insured) {
        GAME.money = Math.max(0, GAME.money - upfront - penalty);
        bonusNotes.push('Vorschuss zurückgezahlt: -' + money(upfront) + ', Vertragsstrafe: -' + money(penalty));
      } else {
        GAME.money = Math.max(0, GAME.money - upfront);
        bonusNotes.push('Versicherung deckt die Vertragsstrafe (' + money(penalty) + '). Vorschuss zurück: -' + money(upfront));
      }
      repGain = -(res.crewLost ? 25 : Math.min(15, 5 + c.tier * 2));
    } else {
      repGain = 0;
    }
    if (res.crewLost) bonusNotes.push('Astronauten verloren — schwerer Rufschaden.');
  }

  GAME.money += earned + refund;
  GAME.fp += Math.max(0, Math.round(fpGain));
  GAME.rep = clamp(GAME.rep + repGain, 0, 100);

  /* Kredit tilgen */
  if (GAME.loanOwed > 0 && (earned + refund) > 0) {
    const pay = Math.min(GAME.loanOwed, Math.round((earned + refund) * 0.25));
    GAME.loanOwed -= pay;
    GAME.money -= pay;
    bonusNotes.push('Kredittilgung: -' + money(pay) + (GAME.loanOwed === 0 ? ' (Kredit vollständig getilgt)' : ''));
  }

  /* Orbiter-Flotte */
  let orbiterNote = '';
  if (stats.orbiter) {
    if (res.orbiterSaved) {
      GAME.stats.shuttleLandings++;
      const reuseId = GAME.launch.design.reuseId;
      const existing = reuseId ? GAME.fleet.find(o => o.id === reuseId) : null;
      if (existing) {
        existing.missions++;
        existing.lastDay = GAME.day;
        orbiterNote = 'Orbiter „' + existing.name + '“ steht wieder im Hangar (Flug #' + existing.missions + ').';
      } else {
        const rw = runway();
        if (GAME.fleet.length < (rw.slots || 0)) {
          const orb = {
            id: 'orb' + Date.now(),
            name: GAME.design.name || 'Orbiter',
            design: JSON.parse(JSON.stringify(GAME.design)),
            value: orbiterCost,
            missions: 1,
            lastDay: GAME.day
          };
          delete orb.design.reuseId;
          GAME.fleet.push(orb);
          orbiterNote = 'Neuer Orbiter „' + orb.name + '“ im Hangar — wiederverwendbar!';
        } else {
          orbiterNote = 'Hangar voll — der Orbiter kann nicht aufgenommen werden. Baue die Landebahn aus.';
        }
      }
    } else {
      const reuseId = GAME.launch.design.reuseId;
      if (reuseId) {
        GAME.fleet = GAME.fleet.filter(o => o.id !== reuseId);
        orbiterNote = 'Orbiter verloren — aus der Flotte entfernt.';
      }
    }
  }

  /* Auftrag abschließen */
  if (c) {
    GAME.active = GAME.active.filter(x => x.id !== c.id);
    GAME.launchContractId = null;
  }
  GAME.money = Math.max(0, Math.round(GAME.money));

  const missionDays = 2 + Math.floor(Math.random() * 4);
  passDays(missionDays);

  logEvent((res.success ? 'Erfolg' : 'Fehlschlag') + ': ' + (c ? c.title : 'Testflug') + ' — ' + res.reason + '.', res.success ? 'good' : 'bad');
  if (orbiterNote) logEvent(orbiterNote, 'info');

  renderAll();
  saveGame(true);

  /* Ergebnis-Modal */
  const stars = res.success ? res.stars : 0;
  const starHtml = stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆';
  const body =
    '<div class="stars">' + starHtml + '</div>' +
    '<div class="result-list">' +
      '<div><span>Ergebnis</span><b style="color:' + (res.success ? '#3ee08a' : '#ff5f6d') + '">' + (res.success ? 'ERFOLG' : 'FEHLSCHLAG') + '</b></div>' +
      '<div><span>Grund</span><b>' + esc(res.reason) + '</b></div>' +
      '<div><span>Delta-v verbraucht</span><b>' + fmt(res.dvUsed) + ' / ' + fmt(res.dvBudget) + ' m/s</b></div>' +
      '<div><span>Maximale Höhe</span><b>' + (res.altitudeRecord / 1000).toFixed(1) + ' km</b></div>' +
      '<div><span>Auftragseinnahme</span><b style="color:#3ee08a">+' + money(earned) + '</b></div>' +
      '<div><span>Bergungserstattung</span><b style="color:#3ee08a">+' + money(refund) + '</b></div>' +
      '<div><span>Forschung</span><b style="color:#3fe0ff">+' + Math.max(0, Math.round(fpGain)) + ' FP</b></div>' +
      '<div><span>Ruf</span><b style="color:' + (repGain >= 0 ? '#3ee08a' : '#ff5f6d') + '">' + (repGain >= 0 ? '+' : '') + repGain + ' ★</b></div>' +
      (orbiterNote ? '<div><span>Flotte</span><b>' + esc(orbiterNote) + '</b></div>' : '') +
      (bonusNotes.length ? '<div style="flex-direction:column;align-items:flex-start"><span>Details</span><b style="font-family:inherit;font-weight:400;color:#9fb6cc;font-size:11px;text-align:left">' + bonusNotes.map(esc).join('<br>') + '</b></div>' : '') +
    '</div>';

  /* Startdaten aufräumen, damit nichts Veraltetes im Spielstand landet */
  GAME.launch = null;
  GAME.prep = null;
  GAME.insurance = false;

  modal({
    title: res.success ? 'Mission erfolgreich' : 'Mission fehlgeschlagen',
    sub: esc(c ? c.title : 'Testflug') + ' · Tag ' + GAME.day,
    body,
    sticky: true,
    actions: [
      { label: 'Zum Startcenter', cls: 'primary', onClick: () => { closeModal(); switchScreen('base'); maybeEvent(); } },
      { label: 'Neue Mission', cls: '', onClick: () => { closeModal(); switchScreen('contracts'); refreshOffers(true); maybeEvent(); } }
    ]
  });
}

/* ------------------------------- Ereignisse ----------------------------- */
function maybeEvent() {
  if (GAME.sandbox) return;
  if (GAME.day < 4) return;
  if (Math.random() > 0.42) return;
  const ev = EVENTS[Math.floor(Math.random() * EVENTS.length)];
  modal({
    title: ev.icon + ' ' + ev.title,
    sub: 'Ereignis am Tag ' + GAME.day,
    body: '<p style="font-size:12.5px;color:#c6d8ea;line-height:1.55">' + esc(ev.text) + '</p>' +
      '<div style="margin-top:14px">' + ev.options.map((o, i) =>
        '<button class="event-opt" data-evopt="' + i + '"><b>' + esc(o.label) + '</b><small>' + esc(o.desc) + '</small></button>'
      ).join('') + '</div>',
    sticky: true,
    actions: []
  });
  $$('#modalRoot [data-evopt]').forEach(btn => btn.addEventListener('click', () => {
    const opt = ev.options[Number(btn.dataset.evopt)];
    applyEvent(ev.id, opt.id);
    closeModal();
    renderAll();
    saveGame(true);
  }));
}

function applyEvent(eventId, optionId) {
  const key = eventId + ':' + optionId;
  switch (key) {
    case 'bad_part:repair':
      passDays(1); GAME.nextRel += 0.02;
      logEvent('Bauteil repariert — +1 Tag, +2 % Zuverlässigkeit beim nächsten Start.', 'good');
      break;
    case 'bad_part:risky':
      GAME.nextRisk += 0.08;
      logEvent('Qualitätsmangel ignoriert — -8 % Zuverlässigkeit beim nächsten Start.', 'warn');
      break;
    case 'weather:delay':
      passDays(1);
      logEvent('Start verschoben — Wetterfenster abgewartet.', 'info');
      break;
    case 'weather:gamble':
      GAME.nextRisk += 0.25;
      logEvent('Trotz Gewitter gestartet — hohes Risiko beim nächsten Start.', 'warn');
      break;
    case 'grant:accept':
      GAME.money += 35000; GAME.fp += 10;
      logEvent('Regierungsförderung: +35.000 $, +10 FP.', 'good');
      toast('+35.000 $ und +10 FP', 'good');
      break;
    case 'cut:accept':
      GAME.money = Math.max(0, GAME.money - 20000);
      logEvent('Budgetkürzung hingenommen: -20.000 $.', 'bad');
      break;
    case 'cut:lobby':
      GAME.fp = Math.max(0, GAME.fp - 15);
      logEvent('Lobbyarbeit erfolgreich — Kürzung abgewendet (-15 FP).', 'info');
      break;
    case 'strike:wait':
      passDays(2);
      logEvent('Streik abgewartet — +2 Tage Bauzeit.', 'warn');
      break;
    case 'strike:pay':
      GAME.money = Math.max(0, GAME.money - 12000);
      logEvent('Prämie an die Zulieferer gezahlt (-12.000 $).', 'info');
      break;
    case 'solarstorm:shield':
      GAME.money = Math.max(0, GAME.money - 10000);
      logEvent('Abschirmung nachgerüstet (-10.000 $).', 'good');
      break;
    case 'solarstorm:ignore':
      GAME.nextRisk += 0.18;
      logEvent('Sonnensturm ignoriert — +18 % Risiko beim nächsten Start.', 'warn');
      break;
    case 'rival:accept':
      if (GAME.offers.length) {
        const gone = GAME.offers.splice(Math.floor(Math.random() * GAME.offers.length), 1)[0];
        logEvent('Konkurrenz hat den Auftrag „' + gone.title + '“ übernommen.', 'warn');
      }
      break;
    default:
      logEvent('Ereignis ohne weitere Auswirkung.', 'info');
  }
}

/* ------------------------------- Init ----------------------------------- */
function bindStatic() {
  $$('.navbtn').forEach(btn => btn.addEventListener('click', () => {
    const target = btn.dataset.screen;
    if (target === 'launch') { startPrep(); return; }
    switchScreen(target);
  }));

  const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };

  on('btnSave', 'click', () => saveGame());
  on('btnExportSave', 'click', exportSave);
  on('btnImportSave', 'click', importSave);
  on('btnSandbox', 'click', toggleSandbox);
  on('btnClearLog', 'click', () => { GAME.log = []; renderLog(); });
  on('btnNewOffers', 'click', () => { refreshOffers(); passDays(1); renderContracts(); });
  on('btnNewStage', 'click', addStage);
  on('btnClearDesign', 'click', clearDesign);
  on('btnSaveBlueprint', 'click', saveBlueprintPrompt);
  on('btnOpenBlueprints', 'click', openBlueprints);
  on('btnExportBlueprint', 'click', exportBlueprint);
  on('btnImportBlueprint', 'click', importBlueprint);
  on('btnToPad', 'click', startPrep);
  on('btnPrepBack', 'click', () => { switchScreen('vab'); });
  on('btnCountdown', 'click', beginCountdown);
  on('btnStageSep', 'click', () => { if (LAUNCH) LAUNCH.separate(); });
  on('btnAbort', 'click', () => { if (LAUNCH) LAUNCH.abort(); });
  on('btnLandingNow', 'click', () => { if (LAUNCH) LAUNCH.resolveLanding(); });

  const nameInput = $('#designName');
  if (nameInput) {
    nameInput.addEventListener('input', () => { GAME.design.name = nameInput.value; });
    nameInput.addEventListener('change', () => { saveGame(true); });
  }
  const search = $('#vabSearch');
  if (search) search.addEventListener('input', () => { GAME.search = search.value; renderCatalog(); });

  $$('#warpGroup [data-warp]').forEach(b => b.addEventListener('click', () => {
    if (!LAUNCH) return;
    LAUNCH.ship.warp = Number(b.dataset.warp);
    $$('#warpGroup [data-warp]').forEach(x => x.classList.toggle('active', x === b));
  }));

  window.addEventListener('resize', () => {
    if ($('#screen-vab').classList.contains('active')) drawVab();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const root = $('#modalRoot');
      if (root && root.classList.contains('open') && $$('#modalRoot [data-act]').length) closeModal();
    }
  });

  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(true); });
}

function ensureOffers() {
  if (!GAME.offers || !GAME.offers.length) refreshOffers(true);
  if (!GAME.active) GAME.active = [];
  if (!GAME.astronauts) GAME.astronauts = [];
}

function init() {
  const loaded = loadGame();
  if (!loaded) {
    GAME = defaultGame();
    logEvent('Willkommen im Startcenter. Nimm einen Auftrag an und baue deine erste Rakete.', 'info');
  }
  ensureOffers();
  bindStatic();
  renderAll();
  if (!GAME.active.length && !GAME.completed.length) refreshOffers(true);
  switchScreen('base');
  if (!loaded) saveGame(true);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
