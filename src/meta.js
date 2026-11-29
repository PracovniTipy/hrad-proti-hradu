/* ==========================================================================
   Metahra: denní odměny, úkoly, úspěchy, battle pass, kolo štěstí,
   příjem offline, bonus za návrat, turnaj, nabídka dne
   ========================================================================== */
'use strict';

const Quests = (() => {
  const MAP = { kills: 'kill', merges: 'merge', levelsWon: 'win', abilities: 'ability', bosses: 'boss', buys: 'buy', maxTier: 'tier', endless: 'endless' };
  function seedPick(pool, n, seed) {
    const arr = pool.slice(); const out = [];
    let s = seed;
    while (out.length < n && arr.length) { s = (s * 9301 + 49297) % 233280; out.push(arr.splice(Math.floor(s / 233280 * arr.length), 1)[0]); }
    return out;
  }
  function refresh() {
    const d = dayNum(), w = weekNum();
    if (S.quests.day !== d) {
      S.quests.day = d;
      S.quests.daily = seedPick(QUEST_POOL_DAILY, 3, d * 7 + 3).map(q => ({ id: q.id, n: q.n, p: 0, done: false }));
    }
    if (S.quests.week !== w) {
      S.quests.week = w;
      S.quests.weekly = seedPick(QUEST_POOL_WEEKLY, 3, w * 13 + 1).map(q => ({ id: q.id, n: q.n, p: 0, done: false }));
    }
  }
  function progress(statKey, n, absolute) {
    const id = MAP[statKey]; if (!id || !S.quests) return;
    refresh();
    [...S.quests.daily, ...S.quests.weekly].forEach(q => {
      if (q.id !== id || q.done) return;
      const before = q.p;
      q.p = absolute ? Math.max(q.p, n) : q.p + n;
      if (q.p >= q.n && before < q.n) UI.toast('✅ ' + L('Úkol splněn!', 'Quest complete!'));
    });
    UI.badges();
  }
  function def(q, weekly) { return (weekly ? QUEST_POOL_WEEKLY : QUEST_POOL_DAILY).find(x => x.id === q.id); }
  function claim(q, weekly) {
    if (q.done || q.p < q.n) return null;
    q.done = true;
    return grant(def(q, weekly).rew);
  }
  function claimable() { refresh(); return [...S.quests.daily, ...S.quests.weekly].filter(q => !q.done && q.p >= q.n).length; }
  return { refresh, progress, def, claim, claimable };
})();

const Daily = {
  canClaim() { return S.daily.lastDay !== dayNum(); },
  todayIndex() {
    // série se neztrácí tvrdě: když hráč den vynechá, pokračuje dál (jen se nezvyšuje bonus)
    return S.daily.streak % 7;
  },
  claim() {
    if (!this.canClaim()) return null;
    const i = this.todayIndex();
    S.daily.lastDay = dayNum(); S.daily.streak++;
    return grant(DAILY[i]);
  }
};

const Ach = {
  tier(a) { return S.ach[a.id] || 0; },
  value(a) { return S.stats[a.st] || 0; },
  claimable(a) { const t = this.tier(a); return t < 3 && this.value(a) >= a.t[t]; },
  claim(a) { if (!this.claimable(a)) return null; const t = this.tier(a); S.ach[a.id] = t + 1; return grant(ACH_REWARD[t]); },
  count() { return ACHIEVEMENTS.filter(a => this.claimable(a)).length; }
};

const BP = {
  SEASON_DAYS: 30,
  check() {
    const d = dayNum();
    if (d - S.bp.start >= this.SEASON_DAYS) {
      // nová sezóna – nevybrané odměny se nemažou z účtu, jen začne nová sezóna
      const passed = Math.floor((d - S.bp.start) / this.SEASON_DAYS);
      S.bp.season += passed; S.bp.start += passed * this.SEASON_DAYS;
      S.bp.xp = 0; S.bp.free = []; S.bp.prem = []; S.bp.premium = false;
    }
  },
  level() { return Math.min(BP_LEVELS, Math.floor(S.bp.xp / BP_XP)); },
  daysLeft() { return this.SEASON_DAYS - (dayNum() - S.bp.start); },
  can(lv, prem) { return lv <= this.level() && !(prem ? S.bp.prem : S.bp.free).includes(lv) && (!prem || S.bp.premium); },
  claim(lv, prem) {
    if (!this.can(lv, prem)) return null;
    (prem ? S.bp.prem : S.bp.free).push(lv);
    return grant(bpReward(lv, prem));
  },
  count() { let n = 0; for (let i = 1; i <= this.level(); i++) { if (this.can(i, false)) n++; if (this.can(i, true)) n++; } return n; }
};

const Wheel = {
  freeReady() { return S.wheel.lastFree !== dayNum(); },
  adLeft() { if (S.wheel.adDay !== dayNum()) { S.wheel.adDay = dayNum(); S.wheel.adSpins = 0; } return Math.max(0, 3 - S.wheel.adSpins); },
  roll() {
    let x = Math.random() * WHEEL.reduce((a, b) => a + b.w, 0);
    for (let i = 0; i < WHEEL.length; i++) { x -= WHEEL[i].w; if (x <= 0) return i; }
    return 0;
  }
};

const Offline = {
  ratePerMin() { return (4 + S.unlocked * 1.6) * (1 + 0.05 * upLv('treasury')); },
  pending() {
    const mins = Math.min(8 * 60, (Date.now() - S.offline.last) / 60000);
    return mins < 5 ? 0 : Math.floor(mins * this.ratePerMin());
  },
  collect(mult = 1) { const g = this.pending() * mult; S.offline.last = Date.now(); if (g > 0) return grant({ gold: g }); return []; },
  touch() { S.offline.last = Date.now(); }
};

const Returns = {
  // bonus za návrat 2., 3. a 7. den od prvního hraní
  RW: { 1: { gems: 50, chest: 'silver' }, 2: { gems: 80, chest: 'silver' }, 6: { gems: 150, chest: 'gold' } },
  pending() {
    const d = dayNum() - S.firstDay;
    return Object.keys(this.RW).map(Number).find(k => d >= k && !S.ret[k]);
  },
  claim() { const k = this.pending(); if (k == null) return null; S.ret[k] = true; return { day: k + 1, got: grant(this.RW[k]) }; }
};

const Tour = {
  // víkendový turnaj: sobota + neděle, nekonečný režim, nejlepší vlna
  active() { const g = new Date().getDay(); return g === 6 || g === 0; },
  ensure() { if (S.tour.week !== weekNum()) { S.tour.week = weekNum(); S.tour.best = 0; S.tour.claimed = []; } },
  TIERS: [
    { wave: 10, rew: { gold: 2000, bp: 300 } },
    { wave: 20, rew: { gems: 50, bp: 500 } },
    { wave: 30, rew: { chest: 'gold', bp: 700 } },
    { wave: 45, rew: { chest: 'legend', gems: 100 } }
  ],
  can(i) { this.ensure(); return S.tour.best >= this.TIERS[i].wave && !S.tour.claimed.includes(i); },
  claim(i) { if (!this.can(i)) return null; S.tour.claimed.push(i); return grant(this.TIERS[i].rew); },
  endsIn() {
    const n = new Date(); const g = n.getDay();
    const end = new Date(n); end.setHours(24, 0, 0, 0); if (g === 6) end.setDate(end.getDate() + 1);
    return end - n;
  }
};

/* nabídka dne v obchodě */
const Deal = {
  get() {
    const d = dayNum();
    if (S.deal.day !== d) {
      const opts = [
        { type: 'chest', chest: 'gold', gems: 220, en: 'Royal Chest', cs: 'Královská truhla' },
        { type: 'chest', chest: 'legend', gems: 550, en: 'Legendary Chest', cs: 'Legendární truhla' },
        { type: 'cards', cards: 60, gems: 180, en: '60 Hero Cards', cs: '60 karet hrdinů' },
        { type: 'gold', gold: 20000, gems: 150, en: '20,000 Gold', cs: '20 000 zlata' }
      ];
      S.deal = { day: d, item: opts[d % opts.length], bought: false };
    }
    return S.deal;
  }
};

/* žebříček – tvé skóre proti soupeřům (počítačem řízení soupeři, označeni) */
const Board = {
  rivals(seed, top) {
    const names = ['IronFist', 'NightOwl', 'Valkyra', 'Bramblethorn', 'Sir Pounce', 'Ashenblade', 'Morningstar', 'Kestrel', 'Grimwald', 'Lady Ember', 'Stonebeard', 'Wolfsbane', 'Runeheart', 'Thistle', 'Darkmoor'];
    let s = seed; const out = [];
    for (let i = 0; i < 14; i++) { s = (s * 9301 + 49297) % 233280; out.push({ name: names[i], score: Math.max(3, Math.round(top * (0.25 + s / 233280 * 1.05))), bot: true }); }
    return out;
  },
  weekly() {
    const me = { name: S.name, score: S.tour.week === weekNum() ? S.tour.best : 0, me: true };
    const list = this.rivals(weekNum() * 31, 38).concat([me]);
    return list.sort((a, b) => b.score - a.score);
  },
  allTime() {
    const me = { name: S.name, score: S.endlessBest, me: true };
    return this.rivals(777, 70).concat([me]).sort((a, b) => b.score - a.score);
  }
};
