/* ==========================================================================
   Stav hráče, ukládání (nikdy se nemaže), jazyk, pomocné funkce
   ========================================================================== */
'use strict';

const SAVE_KEY = 'cmds_save_v1';
let S = null;

const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const fmt = n => {
  n = Math.floor(n);
  if (n >= 1e9) return (n / 1e9).toFixed(n >= 1e10 ? 0 : 1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + 'K';
  return n.toLocaleString('en-US');
};
const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
const weekNum = (d = new Date()) => Math.floor((dayNum(d) + 3) / 7);   // týden začíná v pondělí

function lang() { return (S && S.settings.lang) || 'en'; }
function L(cs, en) { return lang() === 'cs' ? cs : en; }
function N(o) { return lang() === 'cs' ? (o.cs || o.en) : o.en; }

function defaultSave() {
  const navLang = (navigator.language || 'en').toLowerCase().startsWith('cs') ? 'cs' : 'en';
  const skins = {};
  for (let t = 0; t < TIERS.length; t++) skins[t] = { own: ['classic'], eq: 'classic' };
  const skins2 = { melee: {}, ranged: {} };
  for (const k of ['melee', 'ranged']) for (let t = 0; t < TIERS.length; t++) skins2[k][t] = { own: ['classic'], eq: 'classic' };
  return {
    v: 1,
    created: Date.now(),
    name: 'Defender' + rndi(1000, 9999),
    gold: 400, gems: 50,
    unlocked: 1,               // nejvyšší odemčená úroveň (1..100)
    stars: {},                 // úroveň -> 1..3
    up: {},                    // vylepšení
    heroes: { aldric: { lv: 1, cards: 0 } },
    hero: 'aldric',
    skins, skins2,
    walls: { own: ['stone'], eq: 'stone' },
    fx: { own: ['spark'], eq: 'spark' },
    frames: { own: ['wood'], eq: 'wood' },
    avatar: 0,
    daily: { streak: 0, lastDay: -1 },
    quests: { day: -1, daily: [], week: -1, weekly: [] },
    ach: {},
    stats: { kills: 0, merges: 0, levelsWon: 0, bosses: 0, maxTier: 1, bestEndless: 0, chests: 0, abilities: 0, stars: 0, loginDays: 0, buys: 0 },
    bp: { season: 1, start: dayNum(), xp: 0, free: [], prem: [], premium: false },
    wheel: { lastFree: -1, adSpins: 0, adDay: -1 },
    offline: { last: Date.now() },
    firstDay: dayNum(), lastDay: -1, days: [],
    ret: {},                   // bonus za návrat: {2:true,3:true,7:true}
    settings: { music: true, sfx: true, vib: true, quality: 'high', lang: navLang },
    noAds: false, starter: false, purchases: [],
    tour: { week: -1, best: 0, claimed: [] },
    endlessBest: 0,
    tutorial: 0, autoMerge: false,
    deal: { day: -1, item: null, bought: false }
  };
}

function deepFill(target, def) {
  for (const k in def) {
    if (!(k in target)) target[k] = def[k];
    else if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k]) && target[k] && typeof target[k] === 'object') deepFill(target[k], def[k]);
  }
  return target;
}

function load() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { /* anonymní okno */ }
  let s = null;
  if (raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
  if (!s) {
    // záloha – nikdy nepřijít o postup
    try { const b = localStorage.getItem(SAVE_KEY + '_bak'); if (b) s = JSON.parse(b); } catch (e) { s = null; }
  }
  const hadNew = s && s.skins2;
  S = deepFill(s || {}, defaultSave());
  if (!hadNew && s && s.skins) {
    // převod starých skinů: co měl hráč, má teď pro mečovníky i lučištníky
    for (const k of ['melee', 'ranged']) for (let t = 0; t < TIERS.length; t++) { const o = s.skins[t]; if (o) S.skins2[k][t] = { own: o.own.slice(), eq: o.eq }; }
  }
}
function skinOf(kind, tier) { return S.skins2[kind === 'ranged' ? 'ranged' : 'melee'][tier]; }
function eqSkin(kind, tier) { const s = skinOf(kind, tier); return (s && s.eq) || 'classic'; }

let saveTimer = 0;
function save(now) {
  if (!S) return;
  const run = () => {
    try {
      const j = JSON.stringify(S);
      localStorage.setItem(SAVE_KEY, j);
      localStorage.setItem(SAVE_KEY + '_bak', j);
    } catch (e) { /* plné úložiště / anonym */ }
    Portal.cloudSave(S);
  };
  clearTimeout(saveTimer);
  if (now) run(); else saveTimer = setTimeout(run, 400);
}

/* ---------- měny a odměny ---------- */
function addGold(n) { S.gold += Math.floor(n); UI.hud(); }
function addGems(n) { S.gems += Math.floor(n); UI.hud(); }
function spendGold(n) { if (S.gold < n) return false; S.gold -= n; UI.hud(); return true; }
function spendGems(n) { if (S.gems < n) return false; S.gems -= n; UI.hud(); return true; }

function upLv(id) { return S.up[id] || 0; }
function upCost(u) { return Math.floor(u.base * Math.pow(u.mult, upLv(u.id))); }

function heroLv(id) { return (S.heroes[id] && S.heroes[id].lv) || 0; }
function heroVal(id) {
  const h = HEROES.find(x => x.id === id); const lv = heroLv(id);
  if (!h || !lv) return 0;
  return Math.round((h.base + h.step * (lv - 1)) * 10) / 10;
}
function activeHeroBonus(pas) {
  const h = HEROES.find(x => x.id === S.hero);
  return h && h.pas === pas ? heroVal(h.id) : 0;
}

/* zápis do statistik + úkoly + battle pass */
function stat(key, n = 1, absolute = false) {
  if (absolute) S.stats[key] = Math.max(S.stats[key] || 0, n);
  else S.stats[key] = (S.stats[key] || 0) + n;
  Quests.progress(key, n, absolute);
}
function bpAdd(xp) {
  const before = Math.floor(S.bp.xp / BP_XP);
  S.bp.xp = Math.min(S.bp.xp + xp, BP_XP * BP_LEVELS);
  const after = Math.floor(S.bp.xp / BP_XP);
  if (after > before) UI.toast('🎖️ ' + L('Battle pass úroveň ', 'Battle pass level ') + after + '!');
}

/* udělení odměny (objekt) → vrací seznam položek k zobrazení */
function grant(r, src) {
  const got = [];
  if (!r) return got;
  if (r.gold) { addGold(r.gold); got.push({ icon: '🪙', txt: '+' + fmt(r.gold) }); }
  if (r.gems) { addGems(r.gems); got.push({ icon: '💎', txt: '+' + fmt(r.gems) }); }
  if (r.bp) { bpAdd(r.bp); got.push({ icon: '🎖️', txt: '+' + r.bp + ' XP' }); }
  if (r.cards) { got.push(...giveCards(r.cards, r.cardRar)); }
  if (r.hero) {
    if (!S.heroes[r.hero]) { S.heroes[r.hero] = { lv: 1, cards: 0 }; const h = HEROES.find(x => x.id === r.hero); got.push({ icon: h.icon, txt: N(h) + ' ' + L('odemčen!', 'unlocked!'), rar: h.rar }); }
    else { S.heroes[r.hero].cards += 40; got.push({ icon: '🃏', txt: '+40 ' + L('karet', 'cards') }); }
  }
  if (r.skin) { const [set, tier, kind] = r.skin.split(':'); got.push(unlockSkin(set, +tier, kind || 'melee')); }
  if (r.wall) { if (!S.walls.own.includes(r.wall)) S.walls.own.push(r.wall); const w = WALL_SKINS.find(x => x.id === r.wall); got.push({ icon: '🏰', txt: N(w), rar: w.rar }); }
  if (r.fx) { if (!S.fx.own.includes(r.fx)) S.fx.own.push(r.fx); const f = MERGE_FX.find(x => x.id === r.fx); got.push({ icon: '✨', txt: N(f), rar: f.rar }); }
  if (r.frame) { if (!S.frames.own.includes(r.frame)) S.frames.own.push(r.frame); const f = FRAMES.find(x => x.id === r.frame); got.push({ icon: '🖼️', txt: N(f), rar: f.rar }); }
  if (r.chest) { got.push(...openChest(r.chest, true)); }
  save();
  return got;
}

function unlockSkin(set, tier, kind = 'melee') {
  const s = SKIN_SETS.find(x => x.id === set);
  const own = skinOf(kind, tier).own;
  if (own.includes(set)) { addGems(5 + s.rar * 10); return { icon: '💎', txt: '+' + (5 + s.rar * 10) + ' (' + L('duplikát', 'duplicate') + ')' }; }
  own.push(set);
  return { icon: '🎨', txt: N(s) + ' · ' + unitName(kind, tier), rar: s.rar, skin: { set, tier, kind } };
}

function giveCards(n, rarW) {
  const got = [];
  const owned = HEROES;
  const w = rarW || [0.55, 0.3, 0.12, 0.03];
  let left = n;
  const parts = n >= 20 ? 3 : n >= 8 ? 2 : 1;
  for (let i = 0; i < parts; i++) {
    const r = rollRarity(w);
    const pool = owned.filter(h => h.rar === r);
    const h = pick(pool.length ? pool : owned);
    const c = i === parts - 1 ? left : Math.max(1, Math.floor(n / parts));
    left -= c;
    if (!S.heroes[h.id]) {
      // první karta hrdiny = odemčení
      S.heroes[h.id] = { lv: 1, cards: 0 };
      got.push({ icon: h.icon, txt: N(h) + ' ' + L('odemčen!', 'unlocked!'), rar: h.rar, hero: h.id });
    } else {
      S.heroes[h.id].cards += c;
      got.push({ icon: h.icon, txt: '+' + c + ' ' + L('karet', 'cards') + ' · ' + N(h), rar: h.rar });
    }
  }
  return got;
}
function rollRarity(w) {
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; }
  return 0;
}

function openChest(type, silent) {
  const c = CHESTS[type];
  stat('chests', 1);
  const r = { gold: rndi(c.gold[0], c.gold[1]), gems: rndi(c.gems[0], c.gems[1]) };
  const got = [];
  addGold(r.gold); got.push({ icon: '🪙', txt: '+' + fmt(r.gold) });
  if (r.gems) { addGems(r.gems); got.push({ icon: '💎', txt: '+' + r.gems }); }
  got.push(...giveCards(c.cards, c.rar));
  if (Math.random() < c.skin) {
    const rr = rollRarity(c.rar);
    const sets = SKIN_SETS.filter(s => s.rar === rr && s.id !== 'classic');
    const set = pick(sets.length ? sets : SKIN_SETS.slice(1));
    const roll = Math.random();
    if (roll < 0.7) got.push(unlockSkin(set.id, rndi(0, Math.min(TIERS.length - 1, S.stats.maxTier + 1)), Math.random() < 0.5 ? 'melee' : 'ranged'));
    else if (roll < 0.85) { const w = pick(WALL_SKINS.slice(1)); got.push(grant({ wall: w.id })[0]); }
    else { const f = pick(MERGE_FX.slice(1)); got.push(grant({ fx: f.id })[0]); }
  }
  save();
  return got;
}
