/* ==========================================================================
   BITVA – spojování vojáků, vlny démonů, hradba, schopnosti, boss
   Logické rozlišení 1280×720 (na šířku).
   ========================================================================== */
'use strict';

const Game = (() => {
  const W = 1280, H = 720;
  const RCOLS = 4, MCOLS = 2, COLS = RCOLS + MCOLS, ROWS = 5, CELL = 82;
  const BX = 34, BY = 150;                  // střelci za hradbou (sloupce 0–3)
  const WALL_X = BX + RCOLS * CELL + 16;    // 378
  const WALL_W = 52;
  const MX = WALL_X + WALL_W + 16;          // mečovníci před hradbou (sloupce 4–5)
  const FIELD_X = MX + MCOLS * CELL;        // volné bojiště
  const isMeleeCol = c => c >= RCOLS;
  const LANE_TOP = 168, LANE_BOT = 560;
  const WAVES = 10;

  let cv, cx, k = 1, dpr = 1;
  let B = null;            // stav bitvy
  let raf = 0, last = 0, running = false;
  let drag = null;         // tažený voják
  let shake = 0;

  /* ---------- obtížnost ---------- */
  /* Síla roste s úrovní u démonů i vojáků stejně (lvlScale); skutečnou obtížnost
     určuje rel(L): uvnitř světa roste, každý svět přidá. Vylepšení a hrdinové
     dávají hráči náskok. */
  function lvlScale(L) { return Math.pow(1.12, L - 1); }
  function rel(L) { return (L <= 5 ? [0.4, 0.5, 0.56, 0.68, 0.82][L - 1] : 1) * (1 + 0.05 * ((L - 1) % LEVELS_PER_WORLD) + 0.08 * Math.floor((L - 1) / LEVELS_PER_WORLD)); }
  function lvlHp(L) { return 34 * lvlScale(L) * rel(L); }
  function waveMul(w) { return Math.pow(1.29, w - 1); }
  function endlessMul(w) { return Math.pow(1.2, w - 1); }

  function wallMax() {
    const base = 600 * (1 + 0.08 * upLv('wall'));
    return Math.round(base * (1 + activeHeroBonus('wall') / 100));
  }
  function upgMul() { return (1 + Math.min(0.30, 0.02 * upLv('barracks'))) * (1 + activeHeroBonus('dmg') / 100); }
  function dmgMul() { return lvlScale(B ? B.L : 1) * upgMul(); }
  function rateMul() { return 1 + activeHeroBonus('rate') / 100; }
  function goldMul() { return (1 + 0.05 * upLv('treasury')) * (1 + activeHeroBonus('gold') / 100); }
  function slowMul() { return 1 - activeHeroBonus('slow') / 100; }
  function cdMul() { return 1 - activeHeroBonus('ability') / 100; }
  function critChance() { return activeHeroBonus('crit') / 100; }
  function upChance() { return 0.02 * upLv('forge') + activeHeroBonus('spawn') / 100; }
  function buyCost() { return Math.max(1, Math.round(10 * (3 + B.L * 0.35) / 3.35 * Math.pow(1.075, B.buys) * (1 - 0.02 * upLv('recruit')))); }

  /* ---------- start bitvy ---------- */
  function start(opts) {
    // opts: {level} nebo {endless:true, tournament:bool}
    const L = opts.endless ? Math.max(5, Math.min(S.unlocked, TOTAL_LEVELS)) : opts.level;
    const world = opts.endless ? (opts.tournament ? 9 : Math.floor((L - 1) / LEVELS_PER_WORLD)) : Math.floor((L - 1) / LEVELS_PER_WORLD);
    B = {
      L, world, endless: !!opts.endless, tournament: !!opts.tournament,
      board: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
      demons: [], shots: [], fx: [], nums: [],
      coins: Math.round(40 * (3 + L * 0.35) / 3.35), buys: 0,
      wave: 0, waveT: 2.2, spawnQ: [], spawnT: 0, waveActive: false,
      wall: 0, wallMaxV: 0, shield: 0, freeze: 0,
      cds: ABILITIES.map(() => 0), uses: 0,
      kills: 0, bosses: 0, merges: 0, revived: false,
      speed: 1, paused: false, over: false, time: 0,
      towerT: 0, maxTier: 0, earned: 0, dying: [], flyCoins: [], flash: 0, confetti: null, won: false
    };
    B.wallMaxV = wallMax(); B.wall = B.wallMaxV;
    // start: 2 lučištníci za hradbou + 1 mečovník před ní
    place('ranged', 0, 1, 3); place('ranged', 0, 3, 3); place('melee', 0, 2, RCOLS + 1);
    if (S.tutorial < 3) B.coins = 60;
    menuScene(false);
    UI.battleHud(B);
    running = true; last = performance.now();
    Portal.gameplayStart();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }

  function meleeHp(tier) {
    return 90 * Math.pow(1.85, tier) * (1 + 0.08 * upLv('wall')) * (1 + activeHeroBonus('wall') / 100) * (1 + B.L * 0.035);
  }
  function place(kind, tier, r, c) {
    const u = { kind, tier, pop: 0.0001, cd: Math.random() * 0.5, bob: Math.random() * 6, down: 0 };
    if (kind === 'melee') { u.hpMax = meleeHp(tier); u.hp = u.hpMax; }
    B.board[r][c] = u;
  }
  function emptyCells(kind) {
    const e = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!B.board[r][c] && (kind == null || isMeleeCol(c) === (kind === 'melee'))) e.push([r, c]);
    return e;
  }

  function buy(want) {
    if (!B || B.over) return;
    const cost = buyCost();
    // naverbuje se buď mečovník (před hradbu), nebo lučištník (za hradbu)
    // hráč si vybírá: mečovník (před hradbu) nebo lučištník (za hradbu)
    const kind = want === 'melee' ? 'melee' : 'ranged';
    const e = emptyCells(kind);
    if (!e.length) { UI.toast(kind === 'melee' ? L('Před hradbou není místo – spoj mečovníky!', 'No room in front of the wall – merge swordsmen!') : L('Za hradbou není místo – spoj lučištníky!', 'No room behind the wall – merge archers!')); Audio2.play('error'); return; }
    if (B.coins < cost) { Audio2.play('error'); UI.flash('buy'); return; }
    B.coins -= cost; B.buys++;
    // mečovníci co nejvíc vpředu, střelci blízko hradby; prostřední řady přednostně
    e.sort((a, b) => (b[1] - a[1]) || (Math.abs(a[0] - 2) - Math.abs(b[0] - 2)));
    const [r, c] = e[0];
    let tier = Math.random() < upChance() ? 1 : 0;
    place(kind, tier, r, c);
    stat('buys', 1);
    Audio2.play('buy'); Audio2.vib(8);
    if (S.tutorial === 0 && countTier(0) >= 2) { S.tutorial = 1; save(); }
    UI.battleHud(B);
  }
  /* spojí všechny stejné vojáky najednou (i řetězově: 1+1→2, 2+2→3 …) */
  function canMerge() {
    if (!B) return false;
    const seen = {};
    for (const row of B.board) for (const x of row) if (x && x.tier < TIERS.length - 1) { const k = x.kind + x.tier; if (seen[k]) return true; seen[k] = 1; }
    return false;
  }
  function mergeAll() {
    if (!B || B.over || B.paused) return;
    let n = 0, guard = 0;
    while (canMerge() && guard++ < 60) {
      for (let t = 0; t < TIERS.length - 1; t++) for (const kind of ['melee', 'ranged']) {
        const cells = [];
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = B.board[r][c]; if (x && x.tier === t && x.kind === kind) cells.push([r, c]); }
        // nechá vojáky blíž hradbě, spojuje po dvojicích
        cells.sort((a, b) => (b[1] - a[1]) || (a[0] - b[0]));
        for (let i = 0; i + 1 < cells.length; i += 2) {
          const [kr, kc] = cells[i], [fr, fc] = cells[i + 1];
          const keep = B.board[kr][kc];
          B.board[fr][fc] = null;
          keep.tier++; keep.pop = 0.3; keep.cd = 0.2; refreshUnit(keep);
          n++;
          if (keep.tier + 1 > B.maxTier) B.maxTier = keep.tier + 1;
          const pp = cellPos(kr, kc); fx('merge', pp.x, pp.y - 20); fx('lvl', pp.x, pp.y - 60, keep.tier + 1); B.flash = 0.08;
        }
      }
    }
    if (!n) { Audio2.play('error'); UI.toast(L('Není co spojit', 'Nothing to merge')); return; }
    B.merges += n; stat('merges', n);
    stat('maxTier', B.maxTier, true);
    Audio2.play('merge', B.maxTier); Audio2.vib(25);
    if (S.tutorial === 1) { S.tutorial = 2; save(); }
    UI.battleHud(B);
  }
  function refreshUnit(u) { if (u.kind === 'melee') { u.hpMax = meleeHp(u.tier); u.hp = u.hpMax; u.down = 0; } }
  function countTier(t) { let n = 0; for (const row of B.board) for (const s of row) if (s && s.tier === t) n++; return n; }

  /* ---------- vlny ---------- */
  function buildWave(w) {
    const q = [];
    const world = B.world;
    const count = B.endless ? 8 + Math.floor(w * 1.6) : 7 + Math.floor(w * 1.5) + Math.floor(B.L / 12);
    const pool = ['imp', 'imp', 'imp'];
    if (B.L >= 2 || w >= 3) pool.push('runner');
    if (B.L >= 3 || w >= 5) pool.push('brute');
    if (B.L >= 6 || (B.endless && w > 4)) pool.push('flyer');
    if (B.L >= 12 || (B.endless && w > 8)) pool.push('shaman');
    if (B.L >= 18 || (B.endless && w > 10)) pool.push('shield');
    for (let i = 0; i < count; i++) q.push({ type: pick(pool), delay: rnd(0.35, 0.95) * (i < 3 ? 1.4 : 1) });
    const bossWave = B.endless ? w % 5 === 0 : w === WAVES;
    if (bossWave) q.push({ type: 'boss', delay: 1.6 });
    return q;
  }
  function startWave() {
    B.wave++;
    B.spawnQ = buildWave(B.wave);
    B.spawnT = 0.5; B.waveActive = true;
    Audio2.play('wave');
    const boss = B.spawnQ.some(s => s.type === 'boss');
    UI.banner(boss ? '☠️ ' + (B.endless ? L('BOSS', 'BOSS') : N(WORLDS[B.world].boss)) : L('Vlna ', 'Wave ') + B.wave + (B.endless ? '' : ' / ' + WAVES), boss);
    UI.battleHud(B);
  }
  function spawnDemon(type) {
    const d = DEMONS[type];
    const base = (B.endless ? lvlHp(B.L) * endlessMul(B.wave) : lvlHp(B.L) * waveMul(B.wave));
    const hp = base * d.hp * (d.boss ? (B.endless ? 1 : (B.L <= 10 ? 0.55 + B.L * 0.045 : 1 + B.L * 0.004)) : 1);
    const tint = d.boss ? Art.shade(DEMONS.boss.col, B.world * 0.04) : null;
    const elite = !d.boss && (B.L >= 4 || B.endless) && Math.random() < Math.min(0.14, 0.04 + B.wave * 0.01);
    B.demons.push({ elite, eliteGem: elite && Math.random() < 0.35,
      type, d, hp, max: hp, x: W + 40 + rnd(0, 40), y: rnd(LANE_TOP + 20, LANE_BOT - 10),
      spd: d.spd * rnd(0.9, 1.1), atkT: 0, hit: 0, slow: 0, tint, wob: Math.random() * 6,
      size: d.size * (d.boss ? 1.7 : elite ? 1.6 : 1.35), healT: 2
    });
    if (elite) { const m = B.demons[B.demons.length - 1]; m.hp *= 3; m.max *= 3; }
    if (d.boss) { Audio2.play('boss'); shake = 10; }
  }

  /* ---------- smyčka ---------- */
  function loop(t) {
    raf = requestAnimationFrame(loop);
    let dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (!running) return;
    if (!B.paused && !B.over) {
      dt *= B.speed;
      update(dt);
    }
    draw(t / 1000);
  }

  function update(dt) {
    B.time += dt;
    // vlny
    if (!B.waveActive) {
      B.waveT -= dt;
      if (B.waveT <= 0) startWave();
    } else {
      B.spawnT -= dt;
      while (B.spawnQ.length && B.spawnT <= 0) { const s = B.spawnQ.shift(); spawnDemon(s.type); B.spawnT += s.delay; }
      if (!B.spawnQ.length && !B.demons.length) {
        B.waveActive = false;
        if (!B.endless && B.wave >= WAVES) return victory();
        B.waveT = 2.4;
        const bonus = Math.round((6 + B.L) * (1 + B.wave * 0.12));
        B.coins += bonus;
        UI.banner(L('Vlna splněna! +', 'Wave cleared! +') + bonus + ' 🪙', false);
        UI.battleHud(B);
      }
    }
    // schopnosti – nabíjení
    for (let i = 0; i < B.cds.length; i++) if (B.cds[i] > 0) B.cds[i] = Math.max(0, B.cds[i] - dt);
    if (B.shield > 0) B.shield -= dt;
    if (B.freeze > 0) B.freeze -= dt;

    // vojáci střílí
    const dmul = dmgMul(), rmul = rateMul(), crit = critChance();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const s = B.board[r][c]; if (!s) continue;
      if (s.pop < 1) s.pop = Math.min(1, s.pop + dt * 5);
      if (drag && drag.s === s) continue;
      if (s.kick > 0) s.kick -= dt;
      s.cd -= dt;
      if (s.kind === 'melee') {
        if (s.down > 0) { s.down -= dt; if (s.down <= 0) { s.hp = s.hpMax; fx('heal', cellPos(r, c).x, cellPos(r, c).y - 50); } continue; }
        if (s.cd > 0) continue;
        const p = cellPos(r, c);
        let tg = null, bd = 1e9;
        for (const m of B.demons) {
          if (m.hp <= 0 || m.d.fly) continue;
          const dx = m.x - p.x;
          if (dx < -30 || dx > 120 || Math.abs(m.y - (p.y + 14)) > CELL * 0.8) continue;
          if (dx < bd) { bd = dx; tg = m; }
        }
        if (!tg) continue;
        const T = TIERS[s.tier];
        s.cd = 1 / (T.rate * rmul);
        const isCrit = Math.random() < crit;
        hitDemon(tg, T.dmg * 2.1 * dmul * (isCrit ? 2.5 : 1), isCrit, 'slash');
        fx('slashfx', tg.x - 10, tg.y - tg.size * 0.5);
        Audio2.play('melee');
        s.kick = 0.15;
        continue;
      }
      if (s.cd <= 0 && B.demons.length) {
        const tg = target(); if (!tg) continue;
        const T = TIERS[s.tier];
        s.cd = 1 / (T.rate * rmul);
        const isCrit = Math.random() < crit;
        const p = cellPos(r, c);
        B.shots.push({ x: p.x + 20, y: p.y - 22, tg, dmg: T.dmg * dmul * (isCrit ? 2.5 : 1), crit: isCrit, kind: RANGED[s.tier].proj, sp: 900, tier: s.tier });
        s.kick = 0.12;
        Audio2.play('shoot');
      }
    }
    // věže na hradbě
    const tw = upLv('tower');
    if (tw > 0) {
      B.towerT -= dt;
      if (B.towerT <= 0 && B.demons.length) {
        B.towerT = Math.max(0.35, 1.4 - tw * 0.03);
        const dmg = lvlHp(B.L) * (B.endless ? endlessMul(B.wave) : waveMul(B.wave)) * (0.04 + tw * 0.008);
        [LANE_TOP + 10, LANE_BOT - 40].forEach(ty => { const tg = target(); if (tg) B.shots.push({ x: WALL_X + 26, y: ty, tg, dmg, kind: 'bolt', sp: 1000, tier: 4 }); });
      }
    }
    // střely
    for (let i = B.shots.length - 1; i >= 0; i--) {
      const s = B.shots[i];
      if (!s.tg || s.tg.hp <= 0) { s.tg = target(); if (!s.tg) { B.shots.splice(i, 1); continue; } }
      const dx = s.tg.x - s.x, dy = (s.tg.y - s.tg.size * 0.35) - s.y, dd = Math.hypot(dx, dy);
      const mv = s.sp * dt;
      if (dd <= mv + 8) { hitDemon(s.tg, s.dmg, s.crit, s.kind); B.shots.splice(i, 1); }
      else { (s.tr = s.tr || []).push(s.x, s.y); if (s.tr.length > 10) s.tr.splice(0, 2); s.x += dx / dd * mv; s.y += dy / dd * mv; s.a = Math.atan2(dy, dx); }
    }
    // démoni
    const sm = slowMul();
    for (let i = B.demons.length - 1; i >= 0; i--) {
      const m = B.demons[i];
      if (m.hit > 0) m.hit -= dt;
      m.wob += dt * 8;
      if (m.d.heal) { m.healT -= dt; if (m.healT <= 0) { m.healT = 3; B.demons.forEach(o => { if (o !== m && Math.hypot(o.x - m.x, o.y - m.y) < 140) { o.hp = Math.min(o.max, o.hp + o.max * 0.12); fx('heal', o.x, o.y - o.size * 0.5); } }); } }
      if (B.freeze > 0) continue;
      // mečovník v řadě démona ho zastaví (létající přeletí)
      let blocker = null, bx0 = 0;
      if (!m.d.fly) {
        const row = clamp(Math.floor((m.y - 14 - BY) / CELL), 0, ROWS - 1);
        for (let c = COLS - 1; c >= RCOLS; c--) { const u = B.board[row][c]; if (u && u.kind === 'melee' && u.down <= 0 && !(drag && drag.s === u)) { blocker = u; bx0 = cellPos(row, c).x + 30 + m.size * 0.3; break; } }
      }
      if (blocker && m.x <= bx0 + 2) {
        m.x = Math.max(m.x, bx0);
        m.atkT -= dt;
        if (m.atkT <= 0) {
          m.atkT = m.d.boss ? 1.4 : 1.0;
          const dmg = m.d.dmg * (1 + B.L * 0.035) * (B.endless ? 1 + B.wave * 0.05 : 1) * (B.shield > 0 ? 0.3 : 1);
          blocker.hp -= dmg; blocker.hurt = 0.15; m.lunge = 0.15;
          Audio2.play('block');
          if (blocker.hp <= 0) { blocker.hp = 0; blocker.down = 6; fx('dust', bx0 - 30, m.y - 10); Audio2.play('wall'); }
        }
        if (m.lunge > 0) m.lunge -= dt;
        continue;
      }
      const stop = WALL_X + WALL_W + m.size * 0.35;
      if (m.x > stop) { m.x = Math.max(blocker ? bx0 : stop, m.x - m.spd * sm * dt); }
      else {
        m.atkT -= dt;
        if (m.atkT <= 0) {
          m.atkT = m.d.boss ? 1.4 : 1.0;
          if (B.shield <= 0) {
            const dmg = m.d.dmg * (1 + B.L * 0.035) * (B.endless ? 1 + B.wave * 0.05 : 1);
            B.wall -= dmg; shake = Math.max(shake, m.d.boss ? 9 : 3);
            Audio2.play('wall'); Audio2.vib(15);
            fx('dust', WALL_X + WALL_W, m.y - 10);
            if (B.wall <= 0) { B.wall = 0; return defeat(); }
          } else fx('spark', WALL_X + WALL_W + 6, m.y - 20);
          m.lunge = 0.15;
        }
      }
      if (m.lunge > 0) m.lunge -= dt;
    }
    // efekty
    for (let i = B.fx.length - 1; i >= 0; i--) { const f = B.fx[i]; f.t += dt; if (f.t >= f.life) B.fx.splice(i, 1); }
    for (const m of B.demons) if (m.kb > 0) { m.x += m.kb * dt * 14; m.kb = Math.max(0, m.kb - dt * 60); }
    for (let i = B.dying.length - 1; i >= 0; i--) { const d = B.dying[i]; d.t += dt; if (d.t > 0.5) B.dying.splice(i, 1); }
    for (let i = B.flyCoins.length - 1; i >= 0; i--) {
      const c = B.flyCoins[i]; c.t += dt;
      if (c.t > 0.55) { B.flyCoins.splice(i, 1); UI.coinBump(); }
    }
    if (B.flash > 0) B.flash -= dt;
    for (let i = B.nums.length - 1; i >= 0; i--) { const n = B.nums[i]; n.t += dt; n.y -= 40 * dt; if (n.t > 0.9) B.nums.splice(i, 1); }
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
    UI.battleTick(B);
  }

  function target() {
    let best = null, bx = 1e9;
    for (const m of B.demons) if (m.hp > 0 && m.x < W + 10 && m.x < bx) { bx = m.x; best = m; }
    return best;
  }

  function hitDemon(m, dmg, crit, kind) {
    if (m.hp <= 0) return;
    if (m.d.armor && kind !== 'holy' && kind !== 'fire' && kind !== 'orb') dmg *= (1 - m.d.armor * 0.5);
    m.hp -= dmg; m.hit = 0.1; if (!m.d.boss) m.kb = Math.min(14, (m.kb || 0) + (kind === 'slash' || kind === 'fire' ? 8 : 4));
    if (S.settings.quality !== 'low') B.nums.push({ x: m.x + rnd(-10, 10), y: m.y - m.size * 0.9, v: dmg, crit, t: 0 });
    if (kind === 'ice') m.slow = 1;
    fx(kind === 'fire' || kind === 'dragon' ? 'burst' : 'hit', m.x - 6, m.y - m.size * 0.4, kind);
    Audio2.play('hit');
    if (m.hp <= 0) killDemon(m);
  }
  function killDemon(m) {
    const i = B.demons.indexOf(m); if (i >= 0) B.demons.splice(i, 1);
    const g = Math.max(1, Math.round((3 + B.L * 0.35) * m.d.gold * (m.elite ? 4 : 1) * (1 + B.wave * 0.06) * goldMul()));
    if (m.eliteGem) { B.gemsFound = (B.gemsFound || 0) + 2; fx('gem', m.x, m.y - m.size * 1.2); }
    B.coins += g; B.kills++; B.earned += g;
    if (m.d.boss) { B.bosses++; shake = 12; fx('boom', m.x, m.y - m.size * 0.4); Portal.happy(); }
    fx('poof', m.x, m.y - m.size * 0.4, m.d.col);
    B.dying.push({ type: m.type, tint: m.tint, x: m.x, y: m.y, size: m.size, fly: m.d.fly, elite: m.elite, t: 0 });
    // mince letí do počítadla
    const n = Math.min(6, 2 + Math.floor(g / 20));
    for (let i = 0; i < n; i++) B.flyCoins.push({ x: m.x + rnd(-20, 20), y: m.y - m.size * 0.6 + rnd(-20, 10), t: -i * 0.04, sx: 0, sy: 0 });
    fx('coin', m.x, m.y - m.size, g);
    Audio2.play('die'); Audio2.play('coin');
    UI.battleHud(B);
  }

  function fx(kind, x, y, extra) {
    if (S.settings.quality === 'low' && (kind === 'hit' || kind === 'dust')) return;
    const life = { hit: 0.25, burst: 0.4, poof: 0.5, coin: 0.8, dust: 0.4, spark: 0.3, boom: 0.8, merge: 0.7, gem: 1.1, heal: 0.6, slashfx: 0.25, lvl: 0.9, rain: 1.0, fireball: 0.7, freeze: 0.8, shieldfx: 0.6 }[kind] || 0.5;
    const parts = [];
    const n = kind === 'merge' ? 18 : kind === 'boom' ? 26 : kind === 'poof' ? 10 : kind === 'rain' ? 0 : 6;
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = rnd(60, kind === 'boom' ? 380 : 220); parts.push({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, r: rnd(3, 7) }); }
    B.fx.push({ kind, x, y, t: 0, life, parts, extra });
  }

  /* ---------- schopnosti ---------- */
  function useAbility(i) {
    if (!B || B.over || B.paused) return;
    if (B.cds[i] > 0) { Audio2.play('error'); return; }
    const ab = ABILITIES[i];
    const base = lvlHp(B.L) * (B.endless ? endlessMul(B.wave) : waveMul(Math.max(1, B.wave)));
    if (ab.id === 'rain') {
      B.demons.slice().forEach(m => hitDemon(m, base * 0.9 * upgMul(), false, 'arrow'));
      fx('rain', 900, 300); Audio2.play('rain');
    } else if (ab.id === 'fire') {
      let best = null, bn = -1;
      B.demons.forEach(m => { const n = B.demons.filter(o => Math.hypot(o.x - m.x, o.y - m.y) < 150).length; if (n > bn) { bn = n; best = m; } });
      const cx0 = best ? best.x : 820, cy0 = best ? best.y : 360;
      B.demons.slice().forEach(m => { if (Math.hypot(m.x - cx0, m.y - cy0) < 160) hitDemon(m, base * 3 * upgMul(), false, 'fire'); });
      fx('fireball', cx0, cy0 - 20); fx('boom', cx0, cy0 - 20); shake = 10; Audio2.play('fire');
    } else if (ab.id === 'freeze') {
      B.freeze = 4.5; fx('freeze', 900, 360); Audio2.play('freeze');
    } else if (ab.id === 'shield') {
      B.shield = 6; fx('shieldfx', WALL_X + 26, 360); Audio2.play('shield');
    }
    B.cds[i] = ab.cd * cdMul();
    B.uses++; stat('abilities', 1);
    Audio2.vib(20);
    UI.battleHud(B);
  }

  /* ---------- spojování (tažení) ---------- */
  function cellX(c) { return c < RCOLS ? BX + c * CELL : MX + (c - RCOLS) * CELL; }
  function cellPos(r, c) { return { x: cellX(c) + CELL / 2, y: BY + r * CELL + CELL / 2 + 10 }; }
  function cellAt(x, y) {
    const r = Math.floor((y - BY) / CELL);
    let c = -1;
    if (x >= BX && x < BX + RCOLS * CELL) c = Math.floor((x - BX) / CELL);
    else if (x >= MX && x < MX + MCOLS * CELL) c = RCOLS + Math.floor((x - MX) / CELL);
    if (r < 0 || r >= ROWS || c < 0) return null;
    return [r, c];
  }
  function toLogical(e) {
    const rect = cv.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
  }
  function onDown(e) {
    if (!B || B.over || B.paused) return;
    Audio2.unlock();
    const p = toLogical(e); const cell = cellAt(p.x, p.y);
    if (!cell) return;
    const s = B.board[cell[0]][cell[1]]; if (!s) return;
    drag = { s, from: cell, x: p.x, y: p.y };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  }
  function onMove(e) { if (!drag) return; const p = toLogical(e); drag.x = p.x; drag.y = p.y; }
  function onUp(e) {
    if (!drag) return;
    const p = toLogical(e); const cell = cellAt(p.x, p.y);
    const [fr, fc] = drag.from; const s = drag.s;
    drag = null;
    if (!cell || (cell[0] === fr && cell[1] === fc)) return;
    const [r, c] = cell; const o = B.board[r][c];
    if (o && o.tier === s.tier && o.kind === s.kind && s.tier < TIERS.length - 1) {
      // spojení
      B.board[fr][fc] = null;
      o.tier++; o.pop = 0.3; o.cd = 0.2; refreshUnit(o);
      B.merges++; stat('merges', 1);
      if (o.tier + 1 > B.maxTier) B.maxTier = o.tier + 1;
      stat('maxTier', o.tier + 1, true);
      const pp = cellPos(r, c); fx('merge', pp.x, pp.y - 20); fx('lvl', pp.x, pp.y - 60, o.tier + 1); B.flash = 0.08;
      Audio2.play('merge', o.tier); Audio2.vib(18);
      if (S.tutorial === 1) { S.tutorial = 2; save(); }
      if (o.tier >= 5 && o.tier + 1 > (B._shown || 0)) { B._shown = o.tier + 1; UI.toast('⚔️ ' + unitName(o.kind, o.tier) + '!'); }
    } else if (isMeleeCol(c) !== (s.kind === 'melee')) {
      // mečovníci patří před hradbu, střelci za ni
      Audio2.play('error');
      UI.toast(s.kind === 'melee' ? L('Mečovníci bojují před hradbou', 'Swordsmen fight in front of the wall') : L('Lučištníci střílí zpoza hradby', 'Archers shoot from behind the wall'));
    } else {
      // přesun / prohození
      B.board[r][c] = s; B.board[fr][fc] = o || null;
      if (o && o.tier === s.tier) Audio2.play('error');
    }
    UI.battleHud(B);
  }

  /* ---------- konec bitvy ---------- */
  function victory() {
    B.over = true; running = true; B.won = true;
    B.confetti = Array.from({ length: 140 }, () => ({ x: rnd(0, W), y: rnd(-H, 0), vy: rnd(120, 260), vx: rnd(-40, 40), r: rnd(0, 6.28), vr: rnd(-6, 6), c: pick(['#ffd23f', '#ff5a6e', '#5be06f', '#5aa0ff', '#c27bff', '#ffffff']) }));
    Portal.gameplayStop(); Audio2.play('win'); Portal.happy();
    const pct = B.wall / B.wallMaxV;
    const stars = pct >= 0.8 ? 3 : pct >= 0.45 ? 2 : 1;
    const L0 = B.L;
    const prev = S.stars[L0] || 0;
    if (stars > prev) { S.stars[L0] = stars; stat('stars', stars - prev); }
    const first = L0 >= S.unlocked;
    if (first && S.unlocked < TOTAL_LEVELS) S.unlocked = L0 + 1;
    stat('levelsWon', 1);
    stat('kills', B.kills); stat('bosses', B.bosses);
    const gold = Math.round((80 + L0 * 30) * (first ? 1.5 : 1) * (0.6 + stars * 0.2) * goldMul());
    const gems = (first ? 5 + Math.floor(L0 / 5) + (L0 % 10 === 0 ? 25 : 0) : (stars === 3 ? 2 : 0)) + (B.gemsFound || 0);
    const bp = 220 + stars * 60;
    const chest = L0 % 10 === 0 && first ? 'gold' : first && L0 % 5 === 0 ? 'silver' : Math.random() < 0.18 ? 'wood' : null;
    save(true);
    UI.result({ win: true, stars, gold, gems, bp, chest, level: L0, first, kills: B.kills });
  }
  function defeat() {
    B.over = true;
    Portal.gameplayStop();
    Audio2.play('lose');
    stat('kills', B.kills); stat('bosses', B.bosses);
    if (B.endless) {
      const wave = B.wave;
      const best = Math.max(S.endlessBest, wave);
      S.endlessBest = best; stat('bestEndless', wave, true); stat('endless', wave, true);
      if (B.tournament) { if (S.tour.week !== weekNum()) { S.tour.week = weekNum(); S.tour.best = 0; S.tour.claimed = []; } S.tour.best = Math.max(S.tour.best, wave); }
      const gold = Math.round((40 + wave * 45) * goldMul());
      const gems = Math.floor(wave / 5) * 3 + (B.gemsFound || 0);
      save(true);
      UI.result({ win: false, endless: true, tournament: B.tournament, wave, gold, gems, bp: 60 + wave * 12, kills: B.kills, canRevive: !B.revived });
      return;
    }
    const gold = Math.round((20 + B.L * 8 + B.wave * 6) * goldMul());
    save(true);
    UI.result({ win: false, gold, gems: 0, bp: 40 + B.wave * 10, level: B.L, wave: B.wave, kills: B.kills, canRevive: !B.revived });
  }
  function revive() {
    B.revived = true; B.over = false;
    B.wall = Math.round(B.wallMaxV * 0.6);
    B.demons.forEach(m => { if (m.x < WALL_X + 200) m.x += 380; });
    B.shield = 3; B.freeze = 2;
    Portal.gameplayStart();
    UI.battleHud(B);
  }
  function stop() { running = false; cancelAnimationFrame(raf); B = null; drag = null; Portal.gameplayStop(); }
  function pause(on) { if (!B) return; B.paused = on; if (on) Portal.gameplayStop(); else { Portal.gameplayStart(); last = performance.now(); } }
  function setSpeed(s) { if (B) B.speed = s; }

  /* ---------- kreslení ---------- */
  function draw(t) {
    if (!B) return;
    cx.save();
    cx.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
    if (shake > 0) cx.translate(rnd(-shake, shake), rnd(-shake, shake) * 0.6);
    cx.drawImage(Art.battlefield(B.world, W, H, { top: LANE_TOP, bot: LANE_BOT, fieldX: FIELD_X }), 0, 0);

    // deska
    // podklad zón: za hradbou dlážděné nádvoří s obrubou, před hradbou udusaná hlína
    Art.rr(cx, BX - 10, BY - 10, RCOLS * CELL + 20 + (WALL_X - BX - RCOLS * CELL), ROWS * CELL + 20, 14); cx.fillStyle = '#6e5a44'; cx.fill(); cx.lineWidth = 3; cx.strokeStyle = '#1f1320'; cx.stroke();
    Art.rr(cx, MX - 8, BY - 8, MCOLS * CELL + 16, ROWS * CELL + 16, 18); cx.fillStyle = 'rgba(90,60,30,.35)'; cx.fill();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      cx.drawImage(Art.tile(isMeleeCol(c), CELL, (r * 3 + c) % 4), cellX(c), BY + r * CELL);
    }
    // kůly před mečovníky
    for (let r = 0; r < ROWS; r++) { const sx = MX + MCOLS * CELL + 6, sy = BY + r * CELL + 30; cx.fillStyle = '#6b4423'; cx.strokeStyle = '#1f1320'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(sx, sy + 30); cx.lineTo(sx + 16, sy); cx.lineTo(sx + 6, sy + 32); cx.closePath(); cx.fill(); cx.stroke(); }
    // popisky zón
    cx.save(); cx.font = '18px Lilita One, system-ui, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = '#1b1420'; cx.fillStyle = '#fff';
    [[BX + RCOLS * CELL / 2, '🏹 ' + L('Střelci', 'Archers')], [MX + MCOLS * CELL / 2, '⚔️ ' + L('Mečovníci', 'Swordsmen')]].forEach(([x, txt]) => { cx.strokeText(txt, x, BY - 14); cx.fillText(txt, x, BY - 14); });
    cx.restore();
    // zvýraznění možného spojení
    if (drag) {
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const o = B.board[r][c];
        if (o && o !== drag.s && o.tier === drag.s.tier && o.kind === drag.s.kind) {
          const x = cellX(c), y = BY + r * CELL;
          Art.rr(cx, x + 3, y + 3, CELL - 6, CELL - 6, 14);
          cx.lineWidth = 4; cx.strokeStyle = 'rgba(120,255,160,' + (0.55 + Math.sin(t * 10) * 0.35) + ')'; cx.stroke();
        }
      }
    }
    // vojáci
    const eq = (tier, kind) => eqSkin(kind, tier);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const s = B.board[r][c]; if (!s || (drag && drag.s === s)) continue;
      drawSoldier(s, cellPos(r, c), t, eq(s.tier, s.kind));
    }
    // hradba
    const wy0 = BY - 46, wy1 = BY + ROWS * CELL + 40;
    const wimg = Art.rampart(S.walls.eq, WALL_X, WALL_W, wy0, wy1, H);
    cx.drawImage(wimg, WALL_X - wimg._pad, 0);
    // praporce na věžích a pochodně na ochozu
    Art.banner(cx, WALL_X + WALL_W / 2, wy0 - 4, t, '#2f6fd6', '#ffd23f');
    Art.torch(cx, WALL_X + WALL_W / 2, BY + 70, t);
    Art.torch(cx, WALL_X + WALL_W / 2, BY + ROWS * CELL - 70, t + 1.3);
    // věže
    // balisty na věžích (vylepšení Věže)
    if (upLv('tower') > 0) [wy0, wy1].forEach(ty => {
      cx.save(); cx.translate(WALL_X + WALL_W / 2, ty - 4);
      Art.rr(cx, -10, -6, 20, 12, 3); cx.fillStyle = '#7a4a26'; cx.fill(); cx.lineWidth = 2.4; cx.strokeStyle = '#1f1320'; cx.stroke();
      cx.strokeStyle = '#1f1320'; cx.lineWidth = 5; cx.beginPath(); cx.arc(6, 0, 16, -1.2, 1.2); cx.stroke(); cx.strokeStyle = '#c9a070'; cx.lineWidth = 2.6; cx.stroke();
      cx.fillStyle = '#d8dee8'; cx.fillRect(-2, -1.5, 26, 3);
      cx.restore();
    });
    // hrdina na hradbě
    const hero = HEROES.find(h => h.id === S.hero);
    if (hero) {
      const hy = LANE_TOP + (LANE_BOT - LANE_TOP) / 2 - 20;
      Art.glow(cx, WALL_X + WALL_W / 2, hy - 30, 44, hero.col, 0.35);
      const himg = Art.soldier([6, 7, 9, 11][hero.rar], ['classic', 'forest', 'royal', 'inferno'][hero.rar], 220, hero.pas === 'rate' || hero.pas === 'crit' ? 'ranged' : 'melee');
      cx.drawImage(himg, WALL_X + WALL_W / 2 - 50, hy - 92 + Math.sin(t * 2) * 1.5, 100, 100);
      cx.save(); cx.font = '15px Lilita One, system-ui, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = '#1b1420'; cx.fillStyle = '#ffe27a';
      cx.strokeText(N(hero), WALL_X + WALL_W / 2, hy + 16); cx.fillText(N(hero), WALL_X + WALL_W / 2, hy + 16); cx.restore();
    }
    // štít
    if (B.shield > 0) {
      cx.save(); cx.globalAlpha = 0.35 + Math.sin(t * 8) * 0.1;
      cx.fillStyle = '#7fd0ff'; Art.ell(cx, WALL_X + WALL_W, 360, 70, 260); cx.fill();
      cx.globalAlpha = 0.8; cx.lineWidth = 4; cx.strokeStyle = '#d6f3ff'; cx.stroke(); cx.restore();
    }
    // démoni (seřazení podle y)
    B.demons.sort((a, b) => a.y - b.y);
    for (const m of B.demons) drawDemon(m, t);
    // střely
    for (const s of B.shots) {
      if (s.tr && s.tr.length >= 4 && S.settings.quality !== 'low') {
        cx.save(); cx.lineCap = 'round';
        for (let i = 0; i + 3 < s.tr.length; i += 2) { cx.globalAlpha = 0.12 + i * 0.05; cx.strokeStyle = PROJ_COL[s.kind] || '#fff'; cx.lineWidth = 2 + i * 0.5; cx.beginPath(); cx.moveTo(s.tr[i], s.tr[i + 1]); cx.lineTo(s.tr[i + 2], s.tr[i + 3]); cx.stroke(); }
        cx.restore();
      }
      drawShot(s);
    }
    // umírající démoni: bílý záblesk, odhození, zmizení
    for (const d of B.dying) {
      const p = d.t / 0.5, size = d.size * 2.35, img = Art.demon(d.type, d.tint, 200);
      cx.save(); cx.translate(d.x + p * 30, d.y - (d.fly ? 20 : 0) - Math.sin(p * Math.PI) * 26);
      cx.rotate(p * 0.9); const sc = 1 + Math.sin(Math.min(1, p * 3) * Math.PI) * 0.18 - p * 0.5; cx.scale(sc, sc);
      cx.globalAlpha = 1 - p;
      cx.drawImage(img, -size / 2, -size * 0.92, size, size);
      if (p < 0.35) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = (0.35 - p) * 2.4; cx.drawImage(img, -size / 2, -size * 0.92, size, size); }
      cx.restore();
    }
    // efekty
    for (const f of B.fx) drawFx(f);
    // čísla poškození
    cx.textAlign = 'center'; cx.lineJoin = 'round';
    for (const n of B.nums) {
      cx.globalAlpha = 1 - n.t / 0.9;
      cx.font = (n.crit ? '900 26px ' : '800 18px ') + 'Lilita One, system-ui, sans-serif';
      cx.lineWidth = 4; cx.strokeStyle = '#1b1420'; cx.strokeText(fmt(n.v), n.x, n.y);
      cx.fillStyle = n.crit ? '#ffd23f' : '#ffffff'; cx.fillText(fmt(n.v), n.x, n.y);
    }
    cx.globalAlpha = 1;
    // mince letící do počítadla (vpravo nahoře)
    for (const c of B.flyCoins) {
      if (c.t < 0) continue;
      const p = Math.min(1, c.t / 0.55), e = p * p * (3 - 2 * p);
      const tx = 1095, ty = 38;
      const x = c.x + (tx - c.x) * e, y = c.y + (ty - c.y) * e - Math.sin(p * Math.PI) * 60;
      cx.save(); cx.translate(x, y); cx.scale(1 - p * 0.3, 1 - p * 0.3);
      Art.ell(cx, 0, 0, 9, 9); cx.fillStyle = Art.rad(cx, -3, -3, 1, 10, [[0, '#fff6c0'], [0.5, '#ffd23f'], [1, '#c98a22']]); cx.fill(); cx.lineWidth = 2; cx.strokeStyle = '#1f1320'; cx.stroke();
      cx.fillStyle = '#c98a22'; Art.ell(cx, 0, 0, 4, 5); cx.fill();
      cx.restore();
    }
    if (B.flash > 0) { cx.fillStyle = 'rgba(255,255,255,' + (B.flash * 3) + ')'; cx.fillRect(0, 0, W, H); }
    // konfety po vítězství
    if (B.confetti) {
      const dtc = 1 / 60;
      for (const q of B.confetti) { q.y += q.vy * dtc; q.x += q.vx * dtc; q.r += q.vr * dtc; if (q.y > H + 20) { q.y = -20; q.x = rnd(0, W); } cx.save(); cx.translate(q.x, q.y); cx.rotate(q.r); cx.fillStyle = q.c; cx.fillRect(-5, -3, 10, 6); cx.restore(); }
    }
    // mráz přes obrazovku
    if (B.freeze > 0) { cx.fillStyle = 'rgba(160,220,255,' + Math.min(0.22, B.freeze * 0.08) + ')'; cx.fillRect(FIELD_X, 0, W - FIELD_X, H); }
    // tažený voják
    if (drag) drawSoldier(drag.s, { x: drag.x, y: drag.y + 20 }, t, eq(drag.s.tier, drag.s.kind), 1.15);
    // tutoriál – ukazovací ruka
    if (S.tutorial === 1 && !drag && !B.paused) tutorialHand(t);
    cx.restore();
  }

  function drawSoldier(s, p, t, set, scale = 1) {
    const sz = 104;
    const sp = Art.soldier(s.tier, set, sz * 2, s.kind);
    if (s.down > 0) {
      // omráčený mečovník – leží, za chvíli vstane
      cx.save(); cx.translate(p.x, p.y + 10); cx.rotate(-1.35); cx.globalAlpha = 0.55; cx.filter = 'grayscale(1)';
      cx.drawImage(sp, -sz / 2, -sz / 2, sz, sz); cx.restore();
      cx.save(); cx.font = '800 16px Lilita One, system-ui, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = '#1b1420'; cx.fillStyle = '#ffd75a';
      cx.strokeText('💫 ' + Math.ceil(s.down) + 's', p.x, p.y - 30); cx.fillText('💫 ' + Math.ceil(s.down) + 's', p.x, p.y - 30); cx.restore();
      return;
    }
    const pop = s.pop < 1 ? 0.6 + 0.4 * easeBack(s.pop) : 1;
    const bob = Math.sin(t * 3 + s.bob) * 1.5;
    const kick = s.kick > 0 ? (s.kind === 'melee' ? 10 * Math.sin(s.kick / 0.15 * Math.PI) : -4) : 0;
    // podstavec podle úrovně
    cx.save();
    cx.translate(p.x, p.y);
    cx.fillStyle = Art.TIER_BASE[s.tier]; cx.globalAlpha = 0.85;
    Art.ell(cx, 0, 26, 30 * scale, 9 * scale); cx.fill(); cx.globalAlpha = 1;
    cx.scale(pop * scale, pop * scale);
    cx.drawImage(sp, -sz / 2 + kick, -sz / 2 - 18 + bob, sz, sz);
    // odznak úrovně
    cx.restore();
    cx.save(); cx.translate(p.x - 28 * scale, p.y - 36 * scale);
    Art.ell(cx, 0, 0, 13, 13); cx.fillStyle = Art.TIER_BASE[s.tier]; cx.fill(); cx.lineWidth = 3; cx.strokeStyle = '#1b1420'; cx.stroke();
    cx.font = '900 15px Lilita One, system-ui, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff';
    cx.fillText(String(s.tier + 1), 0, 1);
    cx.restore();
    // životy mečovníka
    if (s.kind === 'melee' && s.hp < s.hpMax) {
      const w = 54, pr = Math.max(0, s.hp / s.hpMax);
      Art.rr(cx, p.x - w / 2, p.y + 34, w, 8, 4); cx.fillStyle = 'rgba(27,20,32,.85)'; cx.fill();
      Art.rr(cx, p.x - w / 2 + 1.5, p.y + 35.5, (w - 3) * pr, 5, 3); cx.fillStyle = pr > 0.4 ? '#5be06f' : '#ff8a3d'; cx.fill();
    }
    if (s.hurt > 0) s.hurt -= 0.016;
  }
  function easeBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

  function drawDemon(m, t) {
    const size = m.size * 2.35;
    const img = Art.demon(m.type, m.tint, 200);
    cx.save();
    cx.translate(m.x + (m.lunge > 0 ? -8 : 0), m.y + (m.d.fly ? Math.sin(m.wob) * 6 - 20 : Math.abs(Math.sin(m.wob)) * -3));
    if (m.elite) {
      Art.glow(cx, 0, -size * 0.4, size * 0.62, '#b04bff', 0.45 + Math.sin(m.wob) * 0.1);
      cx.fillStyle = 'rgba(176,75,255,.35)'; Art.ell(cx, 0, 0, size * 0.42, size * 0.12); cx.fill();
    }
    if (B.freeze > 0) cx.filter = 'hue-rotate(180deg) saturate(0.6) brightness(1.2)';
    cx.drawImage(img, -size / 2, -size * 0.92, size, size);
    if (m.elite) { cx.font = '15px Lilita One, system-ui, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = '#1f1320'; cx.strokeText('ELITE', 0, -size * 1.02); cx.fillStyle = '#e0b0ff'; cx.fillText('ELITE', 0, -size * 1.02); }
    if (m.hit > 0) { cx.globalAlpha = 0.5; cx.globalCompositeOperation = 'lighter'; cx.drawImage(img, -size / 2, -size * 0.92, size, size); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; }
    cx.filter = 'none';
    // životy
    const bw = Math.max(36, m.size * 1.3), pr = Math.max(0, m.hp / m.max);
    if (pr < 1 || m.d.boss) {
      Art.rr(cx, -bw / 2, -size * 0.98, bw, 8, 4); cx.fillStyle = 'rgba(27,20,32,.8)'; cx.fill();
      Art.rr(cx, -bw / 2 + 1.5, -size * 0.98 + 1.5, (bw - 3) * pr, 5, 3); cx.fillStyle = m.d.boss ? '#ff3d6e' : '#ff5a3d'; cx.fill();
    }
    cx.restore();
  }

  const PROJ_COL = { stone: '#9a8f80', spear: '#e6ebf2', arrow: '#f1e3c8', slash: '#ffffff', bolt: '#c9d1dc', holy: '#fff6c8', orb: '#7fe0ff', ice: '#b6ecff', fire: '#ff8a1f', bolt2: '#8fc8ff', dragon: '#ff3d1f' };
  function drawShot(s) {
    cx.save(); cx.translate(s.x, s.y); cx.rotate(s.a || 0);
    const col = PROJ_COL[s.kind] || '#fff';
    if (s.kind === 'arrow' || s.kind === 'spear' || s.kind === 'bolt') {
      cx.strokeStyle = '#1b1420'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(-16, 0); cx.lineTo(8, 0); cx.stroke();
      cx.strokeStyle = col; cx.lineWidth = 2.5; cx.stroke();
      cx.fillStyle = col; cx.beginPath(); cx.moveTo(12, 0); cx.lineTo(4, -4); cx.lineTo(4, 4); cx.closePath(); cx.fill();
    } else if (s.kind === 'slash') {
      cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = 4; cx.beginPath(); cx.arc(0, 0, 12, -1.2, 1.2); cx.stroke();
    } else {
      const r = s.kind === 'dragon' || s.kind === 'fire' ? 10 : s.kind === 'stone' ? 5 : 8;
      if (S.settings.quality === 'high') { cx.globalAlpha = 0.35; cx.fillStyle = col; Art.ell(cx, -6, 0, r * 2, r * 1.3); cx.fill(); cx.globalAlpha = 1; }
      cx.fillStyle = col; Art.ell(cx, 0, 0, r, r); cx.fill(); cx.lineWidth = 2.5; cx.strokeStyle = '#1b1420'; cx.stroke();
    }
    cx.restore();
  }

  function drawFx(f) {
    const p = f.t / f.life;
    cx.save();
    switch (f.kind) {
      case 'gem':
        cx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; cx.font = '26px Lilita One, system-ui, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = '#1f1320';
        cx.strokeText('💎 +2', f.x, f.y - p * 50); cx.fillStyle = '#d8b0ff'; cx.fillText('💎 +2', f.x, f.y - p * 50);
        break;
      case 'lvl': {
        const s0 = p < 0.2 ? p / 0.2 * 1.3 : 1.3 - (p - 0.2) * 0.4;
        cx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
        cx.translate(f.x, f.y - p * 30); cx.scale(s0, s0);
        cx.font = '30px Lilita One, system-ui, sans-serif'; cx.textAlign = 'center'; cx.lineJoin = 'round';
        cx.lineWidth = 7; cx.strokeStyle = '#1f1320'; cx.strokeText(L('ÚR. ', 'LV ') + f.extra, 0, 0);
        cx.fillStyle = Art.TIER_BASE[f.extra - 1] || '#fff'; cx.fillText(L('ÚR. ', 'LV ') + f.extra, 0, 0);
        break; }
      case 'merge': {
        const cols = (MERGE_FX.find(m => m.id === S.fx.eq) || MERGE_FX[0]).c;
        // sloup světla
        cx.save(); cx.globalAlpha = (1 - p) * 0.55; cx.globalCompositeOperation = 'lighter';
        cx.fillStyle = Art.lin(cx, 0, f.y - 140, 0, f.y + 20, [[0, 'rgba(255,255,255,0)'], [0.6, cols[1]], [1, cols[0]]]);
        cx.fillRect(f.x - 22 * (1 - p * 0.6), f.y - 140, 44 * (1 - p * 0.6), 160); cx.restore();
        cx.globalAlpha = 1 - p;
        cx.strokeStyle = cols[0]; cx.lineWidth = 6 * (1 - p); Art.ell(cx, f.x, f.y, 20 + p * 60, 20 + p * 60); cx.stroke();
        f.parts.forEach((q, i) => { cx.fillStyle = cols[i % 2]; Art.ell(cx, f.x + q.vx * p * 0.5, f.y + q.vy * p * 0.5 + p * p * 60, q.r * (1 - p), q.r * (1 - p)); cx.fill(); });
        break; }
      case 'poof': case 'boom': case 'burst':
        cx.globalAlpha = 1 - p;
        f.parts.forEach((q, i) => { cx.fillStyle = f.kind === 'boom' ? (i % 2 ? '#ffb02e' : '#ff5a1f') : f.kind === 'burst' ? '#ff9a3a' : (i % 2 ? '#3a2a33' : (f.extra || '#e0443a')); Art.ell(cx, f.x + q.vx * p * 0.4, f.y + q.vy * p * 0.4, q.r * (1.4 - p), q.r * (1.4 - p)); cx.fill(); });
        if (f.kind === 'boom') { cx.fillStyle = 'rgba(255,220,120,' + (0.6 * (1 - p)) + ')'; Art.ell(cx, f.x, f.y, 40 + p * 120, 40 + p * 120); cx.fill(); }
        break;
      case 'hit':
        cx.globalAlpha = 1 - p; cx.strokeStyle = '#fff'; cx.lineWidth = 3;
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; cx.beginPath(); cx.moveTo(f.x + Math.cos(a) * 6, f.y + Math.sin(a) * 6); cx.lineTo(f.x + Math.cos(a) * (10 + p * 14), f.y + Math.sin(a) * (10 + p * 14)); cx.stroke(); }
        break;
      case 'coin':
        cx.globalAlpha = 1 - p; cx.font = '800 18px Lilita One, system-ui, sans-serif'; cx.textAlign = 'center';
        cx.lineWidth = 4; cx.strokeStyle = '#1b1420'; cx.strokeText('+' + f.extra, f.x, f.y - p * 40); cx.fillStyle = '#ffe066'; cx.fillText('+' + f.extra, f.x, f.y - p * 40);
        break;
      case 'dust': case 'spark':
        cx.globalAlpha = 1 - p; f.parts.forEach(q => { cx.fillStyle = f.kind === 'spark' ? '#d6f3ff' : '#c9b89a'; Art.ell(cx, f.x + q.vx * p * 0.3, f.y + q.vy * p * 0.3, q.r, q.r); cx.fill(); });
        break;
      case 'slashfx':
        cx.globalAlpha = 1 - p; cx.strokeStyle = '#ffffff'; cx.lineWidth = 6 * (1 - p) + 1;
        cx.beginPath(); cx.arc(f.x, f.y, 26 + p * 10, -2.2 + p, -0.4 + p); cx.stroke();
        break;
      case 'heal':
        cx.globalAlpha = 1 - p; cx.fillStyle = '#7dffb0'; cx.font = '900 22px system-ui'; cx.textAlign = 'center'; cx.fillText('+', f.x, f.y - p * 30);
        break;
      case 'rain':
        cx.globalAlpha = 1 - p * 0.6; cx.strokeStyle = '#f1e3c8'; cx.lineWidth = 3;
        for (let i = 0; i < 60; i++) { const ax = FIELD_X + ((i * 97) % (W - FIELD_X)), ay = ((i * 53 + p * 1400) % 720); cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(ax + 10, ay + 26); cx.stroke(); }
        break;
      case 'fireball':
        cx.globalAlpha = 1 - p; const g = cx.createRadialGradient(f.x, f.y, 4, f.x, f.y, 160);
        g.addColorStop(0, '#fff3b0'); g.addColorStop(0.4, '#ff8a1f'); g.addColorStop(1, 'rgba(255,60,20,0)');
        cx.fillStyle = g; Art.ell(cx, f.x, f.y, 160 * (0.5 + p), 160 * (0.5 + p)); cx.fill();
        break;
      case 'freeze':
        cx.globalAlpha = (1 - p) * 0.7; cx.fillStyle = '#d6f3ff'; cx.fillRect(FIELD_X, 0, W - FIELD_X, H);
        break;
      case 'shieldfx':
        cx.globalAlpha = 1 - p; cx.strokeStyle = '#d6f3ff'; cx.lineWidth = 8; Art.ell(cx, f.x, f.y, 60 + p * 120, 200 + p * 120); cx.stroke();
        break;
    }
    cx.restore();
  }

  function tutorialHand(t) {
    // najdi dva stejné vojáky
    let a = null, b = null;
    outer: for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const s = B.board[r][c]; if (!s) continue;
      for (let r2 = 0; r2 < ROWS; r2++) for (let c2 = 0; c2 < COLS; c2++) {
        if (r2 === r && c2 === c) continue;
        const o = B.board[r2][c2]; if (o && o.tier === s.tier && o.kind === s.kind) { a = cellPos(r, c); b = cellPos(r2, c2); break outer; }
      }
    }
    if (!a) return;
    const p = (t % 1.6) / 1.2, q = Math.min(1, p);
    const x = a.x + (b.x - a.x) * q, y = a.y + (b.y - a.y) * q;
    cx.save(); cx.globalAlpha = p > 1 ? 1 - (p - 1) * 2.5 : 1;
    cx.font = '54px serif'; cx.fillText('👆', x - 4, y + 34);
    cx.restore();
  }

  /* ---------- velikost ---------- */
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    k = Math.min(vw / W, vh / H);
    dpr = Math.min(window.devicePixelRatio || 1, S && S.settings.quality === 'low' ? 1 : 2);
    cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
    cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr);
    const ui = document.getElementById('ui');
    ui.style.transform = 'translate(-50%,-50%) scale(' + k + ')';
  }

  /* ---------- scéna v menu (lobby) ---------- */
  let menu = null, menuRaf = 0;
  function menuScene(on, world = 0, full = true) {
    menu = on ? { world, full } : null;
    cancelAnimationFrame(menuRaf);
    if (menu) { const f = t => { if (!menu) return; drawMenu(t / 1000); menuRaf = requestAnimationFrame(f); }; menuRaf = requestAnimationFrame(f); }
  }
  function drawMenu(t) {
    cx.save();
    cx.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
    cx.drawImage(menu.full ? Art.background(menu.world, W, H) : Art.battlefield(menu.world, W, H, { top: 260, bot: 420, fieldX: 2000 }), 0, 0);
    if (menu.full) {
      // hradba vlevo
      const wimg = Art.wall(S.walls.eq, 150, 430);
      cx.drawImage(wimg, 40 - wimg._pad, 230 - wimg._top);
      Art.banner(cx, 70, 200, t, '#2f6fd6', '#ffd23f'); Art.banner(cx, 150, 200, t + 0.7, '#c62f3a', '#ffffff');
      Art.torch(cx, 70, 330, t); Art.torch(cx, 160, 330, t + 1.1);
      // armáda na kopci
      const army = [[11, 'melee', 640, 400, 1.45], [8, 'ranged', 520, 380, 1.1], [9, 'melee', 760, 380, 1.1], [5, 'ranged', 430, 410, 1.0], [6, 'melee', 850, 410, 1.0], [2, 'ranged', 340, 380, 0.8], [3, 'melee', 935, 385, 0.8]];
      army.sort((a, b) => a[3] - b[3]).forEach(([tier, kind, x, y, sc]) => {
        const sz = 150 * sc, img = Art.soldier(tier, eqSkin(kind, tier), 300, kind);
        const bob = Math.sin(t * 2 + x) * 2;
        cx.drawImage(img, x - sz / 2, y - sz + 20 + bob, sz, sz);
      });
      // démoni v dálce
      [['boss', 1130, 420, 1.2], ['brute', 1040, 440, 0.8], ['imp', 1215, 470, 0.6], ['flyer', 1060, 270, 0.6]].forEach(([ty, x, y, sc]) => {
        const sz = 150 * sc, img = Art.demon(ty, null, 300);
        cx.drawImage(img, x - sz / 2, y - sz * 0.92 + Math.sin(t * 3 + x) * 3, sz, sz);
      });
      Art.glow(cx, 1130, 360, 160, '#ff3d1f', 0.18 + Math.sin(t * 2) * 0.05);
    }
    cx.restore();
  }

  function init() {
    cv = document.getElementById('cv'); cx = cv.getContext('2d');
    cv.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', resize);
    resize();
  }

  return { menuScene, init, start, stop, buy, mergeAll, canMerge, useAbility, revive, pause, setSpeed, buyCost: () => (B ? buyCost() : 0), get B() { return B; }, resize, draw };
})();
