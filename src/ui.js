/* ==========================================================================
   Uživatelské rozhraní – lobby, mapa, bitevní HUD, obchod, hrdinové,
   kolekce, battle pass, úkoly, úspěchy, kolo štěstí, turnaj, nastavení
   ========================================================================== */
'use strict';

const UI = (() => {
  const $ = s => document.querySelector(s);
  let screen = 'home';
  let tabState = { map: null, coll: 'soldiers', collTier: 0, shop: 'chests', lb: 'week', quest: 'daily' };

  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function icon(r) {
    if (!r) return '';
    const parts = [];
    if (r.gold) parts.push('🪙 ' + fmt(r.gold));
    if (r.gems) parts.push('💎 ' + fmt(r.gems));
    if (r.chest) parts.push('🎁 ' + N(CHESTS[r.chest]));
    if (r.cards) parts.push('🃏 ' + r.cards);
    if (r.bp) parts.push('🎖️ ' + r.bp);
    if (r.hero) parts.push((HEROES.find(h => h.id === r.hero) || {}).icon + ' ' + N(HEROES.find(h => h.id === r.hero)));
    if (r.skin) { const [s, tt, kd] = r.skin.split(':'); parts.push('🎨 ' + N(SKIN_SETS.find(x => x.id === s)) + ' · ' + unitName(kd || 'melee', +tt)); }
    if (r.wall) parts.push('🏰 ' + N(WALL_SKINS.find(x => x.id === r.wall)));
    if (r.fx) parts.push('✨ ' + N(MERGE_FX.find(x => x.id === r.fx)));
    if (r.frame) parts.push('🖼️ ' + N(FRAMES.find(x => x.id === r.frame)));
    return parts.join(' · ');
  }
  function soldierImg(tier, set, size = 72, kind = 'melee') {
    const c = Art.soldier(tier, set, size * 2, kind); return '<img class="sp" src="' + c.toDataURL() + '" width="' + size + '" height="' + size + '" alt="">';
  }
  const imgCache = {};
  function sImg(tier, set, size, kind = 'melee') { const k = tier + set + size + kind; return imgCache[k] || (imgCache[k] = soldierImg(tier, set, size, kind)); }

  /* ---------- horní lišta ---------- */
  function hud() {
    const g = $('#gold'), m = $('#gems');
    if (g) g.textContent = fmt(S.gold);
    if (m) m.textContent = fmt(S.gems);
  }
  function badges() {
    const set = (id, n) => { const b = document.querySelector('[data-badge="' + id + '"]'); if (b) { b.textContent = n > 0 ? n : ''; b.style.display = n > 0 ? '' : 'none'; } };
    set('daily', Daily.canClaim() ? 1 : 0);
    set('wheel', Wheel.freeReady() ? 1 : 0);
    set('quests', Quests.claimable());
    set('ach', Ach.count());
    set('pass', BP.count());
    set('tour', Tour.active() ? [0, 1, 2, 3].filter(i => Tour.can(i)).length || '!' : 0);
    set('heroes', HEROES.filter(h => S.heroes[h.id] && S.heroes[h.id].lv < 10 && S.heroes[h.id].cards >= HERO_CARDS_NEED[S.heroes[h.id].lv]).length);
    set('upg', UPGRADES.filter(u => upLv(u.id) < u.max && S.gold >= upCost(u)).length);
  }

  function topbar() {
    const fr = FRAMES.find(f => f.id === S.frames.eq) || FRAMES[0];
    return `<div class="top">
      <button class="prof" data-go="profile" style="--fr:${fr.c}"><span class="av">${AVATARS[S.avatar] || '🛡️'}</span><span class="pn">${esc(S.name)}<small>${L('Úroveň', 'Level')} ${S.unlocked}</small></span></button>
      <div class="cur"><span>🪙</span><b id="gold">${fmt(S.gold)}</b><button class="plus" data-go="shop:gold" aria-label="+">+</button></div>
      <div class="cur"><span>💎</span><b id="gems">${fmt(S.gems)}</b><button class="plus" data-go="shop:gems" aria-label="+">+</button></div>
      <button class="ib" data-go="settings" aria-label="${L('Nastavení', 'Settings')}">⚙️</button>
    </div>`;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function nav(active) {
    const t = [['shop', '🛒', L('Obchod', 'Shop')], ['heroes', '🦸', L('Hrdinové', 'Heroes')], ['home', '⚔️', L('Bitva', 'Battle')], ['upgrades', '🏰', L('Hrad', 'Castle')], ['collection', '🎨', L('Kolekce', 'Collection')]];
    return '<nav class="nav">' + t.map(([id, ic, n]) => `<button class="${active === id ? 'on' : ''}" data-go="${id}"><i>${ic}</i><span>${n}</span>${id === 'heroes' ? '<em data-badge="heroes"></em>' : id === 'upgrades' ? '<em data-badge="upg"></em>' : ''}</button>`).join('') + '</nav>';
  }

  function show(name, arg) {
    Audio2.play('click');
    if (name.includes(':')) { const [a, b] = name.split(':'); name = a; arg = b; }
    screen = name;
    const root = $('#screen');
    $('#battle').classList.add('hide');
    root.classList.remove('hide');
    const f = SCREENS[name]; if (!f) return;
    root.innerHTML = f(arg);
    root.scrollTop = 0;
    const mw = name === 'map' ? (tabState.map || 0) : Math.floor((Math.min(S.unlocked, TOTAL_LEVELS) - 1) / LEVELS_PER_WORLD);
    Game.menuScene(true, mw, name === 'home');
    bind(root);
    hud(); badges();
  }

  function bind(root) {
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.stopPropagation(); const g = b.dataset.go; if (MODALS[g.split(':')[0]]) openModal(g); else show(g); });
    root.querySelectorAll('[data-act]').forEach(b => b.onclick = e => { e.stopPropagation(); ACTIONS[b.dataset.act](b.dataset.arg, b); });
  }

  /* ================= OBRAZOVKY ================= */
  const SCREENS = {
    home() {
      const L0 = Math.min(S.unlocked, TOTAL_LEVELS);
      const w = Math.floor((L0 - 1) / LEVELS_PER_WORLD);
      const hero = HEROES.find(h => h.id === S.hero);
      const off = Offline.pending();
      return topbar() + `<div class="home">
        <div class="side left">
          ${sideBtn('daily', '📅', L('Denní', 'Daily'))}
          ${sideBtn('wheel', '🎡', L('Kolo', 'Wheel'))}
          ${sideBtn('quests', '📜', L('Úkoly', 'Quests'))}
          ${sideBtn('ach', '🏆', L('Úspěchy', 'Trophies'))}
        </div>
        <div class="stage">
          <div class="world-name">${N(WORLDS[w])}</div>
          <div class="hero-pod"></div>
          <button class="play" data-act="play" data-arg="${L0}"><span>${L('HRÁT', 'PLAY')}</span><small>${L('Úroveň', 'Level')} ${L0}</small></button>
          <div class="row2">
            <button class="btn2" data-go="map">🗺️ ${L('Mapa', 'Map')}</button>
            <button class="btn2" data-act="endless">♾️ ${L('Nekonečný', 'Endless')} <small>${L('rekord', 'best')} ${S.endlessBest}</small></button>
          </div>
          ${off > 0 ? `<button class="offline" data-go="offline">💤 ${L('Hrad vydělal', 'Castle earned')} <b>🪙 ${fmt(off)}</b></button>` : ''}
        </div>
        <div class="side right">
          ${sideBtn('pass', '🎖️', L('Pass', 'Pass'))}
          ${sideBtn('tour', '🏅', L('Turnaj', 'Tournament'))}
          ${sideBtn('lb', '📊', L('Rekordy', 'Records'))}
          ${!S.starter ? `<button class="sbtn hot" data-go="starter"><i>🎁</i><span>${L('Start balíček', 'Starter')}</span></button>` : sideBtn('shop', '💎', L('Obchod', 'Shop'))}
        </div>
      </div>` + nav('home');
    },

    map(worldArg) {
      const maxW = Math.floor((Math.min(S.unlocked, TOTAL_LEVELS) - 1) / LEVELS_PER_WORLD);
      let w = worldArg != null ? +worldArg : (tabState.map != null ? tabState.map : maxW);
      tabState.map = w;
      const W0 = WORLDS[w];
      let nodes = '';
      for (let i = 0; i < LEVELS_PER_WORLD; i++) {
        const L0 = w * LEVELS_PER_WORLD + i + 1;
        const locked = L0 > S.unlocked; const st = S.stars[L0] || 0; const boss = i === LEVELS_PER_WORLD - 1;
        const x = 70 + i * 112, y = 150 + Math.sin(i * 1.1) * 70;
        nodes += `<button class="node ${locked ? 'lock' : ''} ${boss ? 'boss' : ''} ${L0 === S.unlocked ? 'now' : ''}" style="left:${x}px;top:${y}px" ${locked ? '' : `data-act="play" data-arg="${L0}"`}>
          <b>${boss ? '☠️' : L0}</b><span class="st">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span></button>`;
      }
      const total = Object.entries(S.stars).filter(([l]) => Math.floor((l - 1) / LEVELS_PER_WORLD) === w).reduce((a, [, s]) => a + s, 0);
      return topbar() + `<div class="map" style="--s1:${W0.sky[0]};--s2:${W0.sky[1]};--g1:${W0.ground[0]};--g2:${W0.ground[1]}">
        <div class="maphead">
          <button class="arrow" ${w > 0 ? `data-go="map:${w - 1}"` : 'disabled'}>◀</button>
          <div><h2>${L('Svět', 'World')} ${w + 1}: ${N(W0)}</h2><small>☠️ ${N(W0.boss)} · ★ ${total}/30</small></div>
          <button class="arrow" ${w < maxW && w < WORLDS.length - 1 ? `data-go="map:${w + 1}"` : 'disabled'}>▶</button>
        </div>
        <svg class="path" viewBox="0 0 1200 340"><path d="${Array.from({ length: 10 }, (_, i) => (i ? 'L' : 'M') + (98 + i * 112) + ' ' + (178 + Math.sin(i * 1.1) * 70)).join(' ')}"/></svg>
        <div class="nodes">${nodes}</div>
        <div class="worlddots">${WORLDS.map((x, i) => `<i class="${i === w ? 'on' : ''} ${i > maxW ? 'lock' : ''}"></i>`).join('')}</div>
      </div>` + nav('home');
    },

    upgrades() {
      return topbar() + `<div class="panel"><h2>🏰 ${L('Vylepšení hradu', 'Castle Upgrades')}</h2>
        <div class="grid3">${UPGRADES.map(u => {
          const lv = upLv(u.id), max = lv >= u.max, cost = upCost(u);
          return `<div class="card up">
            <div class="ui-ic">${u.icon}</div>
            <h3>${N(u)} <small>${lv}/${u.max}</small></h3>
            <p>${L(u.cs_d, u.en_d)}</p>
            <div class="bar"><i style="width:${lv / u.max * 100}%"></i></div>
            <button class="btn ${max ? 'off' : S.gold >= cost ? 'ok' : 'no'}" ${max ? 'disabled' : `data-act="upgrade" data-arg="${u.id}"`}>${max ? 'MAX' : '🪙 ' + fmt(cost)}</button>
          </div>`;
        }).join('')}</div>
        <p class="note">💤 ${L('Příjem offline', 'Offline income')}: 🪙 ${fmt(Offline.ratePerMin() * 60)}/${L('hod', 'h')} (max 8 ${L('hod', 'h')})</p>
      </div>` + nav('upgrades');
    },

    heroes() {
      return topbar() + `<div class="panel"><h2>🦸 ${L('Hrdinové', 'Heroes')}</h2>
        <div class="grid4">${HEROES.map(h => {
          const own = S.heroes[h.id]; const lv = own ? own.lv : 0; const need = HERO_CARDS_NEED[lv] || 0;
          const R = RARITY[h.rar];
          return `<div class="card hero ${own ? '' : 'lock'} ${S.hero === h.id ? 'eq' : ''}" style="--r:${R.c};--c:${h.col}">
            <div class="hport">${h.icon}</div>
            <h3>${N(h)}</h3><small class="rar">${N(R)}</small>
            <p>${L(h.cs_d, h.en_d).replace('{v}', own ? heroVal(h.id) : h.base)}</p>
            ${own ? `<div class="bar"><i style="width:${lv >= 10 ? 100 : Math.min(100, own.cards / need * 100)}%"></i><span>${lv >= 10 ? 'MAX' : own.cards + '/' + need}</span></div>
              <div class="hrow"><b>${L('Úr.', 'Lv')} ${lv}</b>
              ${lv < 10 && own.cards >= need ? `<button class="btn ok sm" data-act="heroUp" data-arg="${h.id}">⬆ 🪙 ${fmt(heroUpCost(lv))}</button>` : ''}
              ${S.hero === h.id ? `<span class="tag">✔ ${L('Aktivní', 'Active')}</span>` : `<button class="btn sm" data-act="heroEq" data-arg="${h.id}">${L('Vybrat', 'Select')}</button>`}</div>`
              : `<div class="lockmsg">🔒 ${L('Najdi kartu v truhle', 'Find a card in chests')}</div>`}
          </div>`;
        }).join('')}</div></div>` + nav('heroes');
    },

    collection() {
      const tab = tabState.coll === 'fx' ? 'soldiers' : tabState.coll;
      let body = '';
      if (tab === 'soldiers') {
        const t0 = tabState.collTier, kd = tabState.collKind || 'melee', st = skinOf(kd, t0);
        body = `<div class="kinds"><button class="${kd === 'melee' ? 'on' : ''}" data-act="collKind" data-arg="melee">⚔️ ${L('Mečovníci', 'Swordsmen')}</button><button class="${kd === 'ranged' ? 'on' : ''}" data-act="collKind" data-arg="ranged">🏹 ${L('Lučištníci', 'Archers')}</button></div>
          <div class="tiers">${TIERS.map((T, i) => `<button class="${i === t0 ? 'on' : ''}" data-act="collTier" data-arg="${i}">${sImg(i, eqSkin(kd, i), 44, kd)}<b>${i + 1}</b></button>`).join('')}</div>
          <h3 class="ctitle">${unitName(kd, t0)} <small>${st.own.length}/${SKIN_SETS.length}</small></h3>
          <div class="grid5">${SKIN_SETS.map(s => {
            const own = st.own.includes(s.id), eq = st.eq === s.id;
            return `<div class="card skin ${own ? '' : 'lock'} ${eq ? 'eq' : ''}" style="--r:${RARITY[s.rar].c}">${sImg(t0, s.id, 88, kd)}<h4>${N(s)}</h4><small class="rar">${N(RARITY[s.rar])}</small>
              ${own ? (eq ? `<span class="tag">✔</span>` : `<button class="btn sm" data-act="skinEq" data-arg="${kd}:${t0}:${s.id}">${L('Použít', 'Equip')}</button>`) : `<button class="btn sm gem" data-act="skinBuy" data-arg="${kd}:${t0}:${s.id}">💎 ${skinPrice(s)}</button>`}</div>`;
          }).join('')}</div>${collectionBonus()}`;
      } else if (tab === 'walls') {
        body = `<div class="grid5">${WALL_SKINS.map(s => cosm('walls', s, `<div class="wallprev" style="--a:${s.a};--b:${s.b}"></div>`)).join('')}</div>`;
      } else if (tab === 'fx') {
        body = `<div class="grid5">${MERGE_FX.map(s => cosm('fx', s, `<div class="fxprev" style="--a:${s.c[0]};--b:${s.c[1]}"></div>`)).join('')}</div>`;
      } else if (tab === 'frames') {
        body = `<div class="grid5">${FRAMES.map(s => cosm('frames', s, `<div class="frprev" style="--fr:${s.c}">${AVATARS[S.avatar]}</div>`)).join('')}</div>
          <h3 class="ctitle">${L('Ikona profilu', 'Profile icon')}</h3><div class="avs">${AVATARS.map((a, i) => `<button class="${S.avatar === i ? 'on' : ''}" data-act="avatar" data-arg="${i}">${a}</button>`).join('')}</div>`;
      }
      const tabs = [['soldiers', '⚔️', L('Vojáci', 'Soldiers')], ['walls', '🏰', L('Hradby', 'Walls')], ['frames', '🖼️', L('Rámečky', 'Frames')]];
      return topbar() + `<div class="panel"><div class="tabs">${tabs.map(([id, ic, n]) => `<button class="${tab === id ? 'on' : ''}" data-act="collTab" data-arg="${id}">${ic} ${n}</button>`).join('')}</div>${body}</div>` + nav('collection');
    },

    shop(tab) {
      if (tab === 'gems' || tab === 'gold' || tab === 'chests') tabState.shop = tab;
      const cur = ['chests', 'gems', 'gold'].includes(tabState.shop) ? tabState.shop : 'chests';
      const iap = Portal.iapAvailable();
      const tabs = [['chests', '🎁', L('Truhly', 'Chests')], ['gems', '💎', L('Gemy', 'Gems')], ['gold', '🪙', L('Zlato', 'Gold')]];
      let items = '';
      if (cur === 'chests') items = [['wood', 0], ['silver', 90], ['gold', 260], ['legend', 680]].map(([c, price]) => `
        <div class="card shopc"><img src="${Art.chest(c, 160).toDataURL()}" width="130" height="130" alt=""><h3>${N(CHESTS[c])}</h3>
          ${price ? `<button class="btn gem big" data-act="buyChest" data-arg="${c}:${price}">💎 ${price}</button>` : `<button class="btn ad big" data-act="adChest">▶ ${L('Zdarma', 'Free')}</button>`}</div>`).join('');
      if (cur === 'gems') items = SHOP_GEMS.slice(0, 4).map(p => `
        <div class="card shopc"><div class="sico">💎</div><h3>${fmt(p.gems)}</h3>
          <button class="btn ok big" ${iap ? `data-act="iap" data-arg="${p.id}"` : 'disabled'}>${iap ? p.price : L('V aplikaci', 'In app')}</button></div>`).join('') + `
        <div class="card shopc"><div class="sico">📺</div><h3>💎 15</h3><button class="btn ad big" data-act="adGems">▶ ${L('Zdarma', 'Free')}</button></div>`;
      if (cur === 'gold') items = SHOP_GOLD.map((p, i) => `
        <div class="card shopc"><div class="sico">🪙</div><h3>${fmt(p.gold)}</h3><button class="btn gem big" data-act="buyGold" data-arg="${i}">💎 ${p.gems}</button></div>`).join('');
      return topbar() + `<div class="panel shop2">
        <div class="tabs center">${tabs.map(([id, ic, n]) => `<button class="${cur === id ? 'on' : ''}" data-go="shop:${id}">${ic} ${n}</button>`).join('')}</div>
        <div class="shoprow">${items}</div>
        ${cur === 'gems' && !iap ? `<p class="note">${L('Gemy za peníze jsou v aplikaci pro Android.', 'Gems for money are in the Android app.')}</p>` : ''}
      </div>` + nav('shop');
    }
  };
  function sideBtn(id, ic, n) { return `<button class="sbtn" data-go="${id}"><i>${ic}</i><span>${n}</span><em data-badge="${id}"></em></button>`; }
  function heroUpCost(lv) { return Math.round(300 * Math.pow(2.1, lv - 1)); }
  function skinPrice(s) { return [40, 90, 180, 360][s.rar]; }
  function cosmPrice(s) { return [0, 120, 240, 480][s.rar]; }
  function cosm(kind, s, prev) {
    const own = S[kind].own.includes(s.id), eq = S[kind].eq === s.id;
    return `<div class="card skin ${own ? '' : 'lock'} ${eq ? 'eq' : ''}" style="--r:${RARITY[s.rar].c}">${prev}<h4>${N(s)}</h4><small class="rar">${N(RARITY[s.rar])}</small>
      ${own ? (eq ? '<span class="tag">✔</span>' : `<button class="btn sm" data-act="cosEq" data-arg="${kind}:${s.id}">${L('Použít', 'Equip')}</button>`) : s.id === 'season1' ? `<small>🎖️ Pass 50</small>` : `<button class="btn sm gem" data-act="cosBuy" data-arg="${kind}:${s.id}">💎 ${cosmPrice(s)}</button>`}</div>`;
  }
  function collectionBonus() {
    const done = ['melee', 'ranged'].reduce((a, k) => a + TIERS.filter((_, t) => skinOf(k, t).own.length === SKIN_SETS.length).length, 0);
    return `<p class="note">🏅 ${L('Kompletní kolekce', 'Complete collections')}: ${done}/${TIERS.length * 2} · ${L('každá = +100 💎', 'each = +100 💎')}</p>`;
  }

  /* ================= MODÁLNÍ OKNA ================= */
  const MODALS = {
    daily() {
      const can = Daily.canClaim(), idx = Daily.todayIndex();
      return `<h2>📅 ${L('Denní odměna', 'Daily Reward')}</h2>
        <div class="days">${DAILY.map((r, i) => `<div class="day ${i < idx ? 'got' : ''} ${i === idx && can ? 'today' : ''} ${i === 6 ? 'big' : ''}">
          <small>${L('Den', 'Day')} ${i + 1}</small><div>${r.chest ? '<img src="' + Art.chest(r.chest, 80).toDataURL() + '" width="52" alt="">' : r.gems ? '💎' : '🪙'}</div><b>${r.gold ? fmt(r.gold) : r.gems && !r.chest ? r.gems : N(CHESTS[r.chest]).split(' ')[0]}</b></div>`).join('')}</div>
        ${can ? `<button class="btn big ok" data-act="dailyClaim">${L('Vyzvednout', 'Claim')}</button>` : `<p class="note">${L('Další odměna zítra. Série pokračuje, i když den vynecháš.', 'Next reward tomorrow. Your streak continues even if you miss a day.')}</p>`}`;
    },
    wheel() {
      const seg = 360 / WHEEL.length;
      const cols = ['#ff6a3d', '#3d8bff', '#ffcf3f', '#7a3bd1', '#2fae8a', '#ff8a1f', '#c9d1dc', '#e0344f'];
      return `<h2>🎡 ${L('Kolo štěstí', 'Lucky Wheel')}</h2>
        <div class="wheel-wrap"><div class="wheel" id="wheel" style="background:conic-gradient(${WHEEL.map((_, i) => cols[i] + ' ' + i * seg + 'deg ' + (i + 1) * seg + 'deg').join(',')})">
          ${WHEEL.map((r, i) => `<span style="transform:rotate(${i * seg + seg / 2}deg) translateY(-112px)">${r.chest ? '🎁' : r.gems ? '💎' + r.gems : '🪙' + fmt(r.gold)}</span>`).join('')}</div><div class="wpin">▼</div></div>
        <div class="row2">
          <button class="btn ok big" ${Wheel.freeReady() ? 'data-act="spin" data-arg="free"' : 'disabled'}>${Wheel.freeReady() ? L('Zatočit zdarma', 'Free spin') : L('Zdarma zítra', 'Free tomorrow')}</button>
          <button class="btn ad big" ${Wheel.adLeft() ? 'data-act="spin" data-arg="ad"' : 'disabled'}>▶ ${L('Zatočit', 'Spin')} (${Wheel.adLeft()}/3)</button>
        </div>`;
    },
    quests() {
      Quests.refresh();
      const row = (q, wk) => { const d = Quests.def(q, wk); const p = Math.min(q.p, q.n);
        return `<div class="quest ${q.done ? 'done' : ''}"><div><b>${L(d.cs, d.en).replace('{n}', q.n)}</b><small>${icon(d.rew)}</small><div class="bar"><i style="width:${p / q.n * 100}%"></i><span>${fmt(p)}/${fmt(q.n)}</span></div></div>
          ${q.done ? '<span class="tag">✔</span>' : `<button class="btn sm ${q.p >= q.n ? 'ok' : 'off'}" ${q.p >= q.n ? `data-act="questClaim" data-arg="${wk ? 'w' : 'd'}:${q.id}"` : 'disabled'}>${L('Vzít', 'Claim')}</button>`}</div>`; };
      const nextDay = new Date(); nextDay.setHours(24, 0, 0, 0);
      return `<h2>📜 ${L('Úkoly', 'Quests')}</h2>
        <h3 class="ctitle">${L('Denní', 'Daily')} <small>⏳ ${hm(nextDay - Date.now())}</small></h3>${S.quests.daily.map(q => row(q, false)).join('')}
        <h3 class="ctitle">${L('Týdenní', 'Weekly')}</h3>${S.quests.weekly.map(q => row(q, true)).join('')}`;
    },
    ach() {
      return `<h2>🏆 ${L('Úspěchy', 'Achievements')}</h2><div class="achs">${ACHIEVEMENTS.map(a => {
        const t = Ach.tier(a), v = Ach.value(a), goal = a.t[Math.min(t, 2)];
        return `<div class="quest ach"><div class="medals">${[0, 1, 2].map(i => `<i class="${i < t ? 'on m' + i : ''}">${['🥉', '🥈', '🥇'][i]}</i>`).join('')}</div>
          <div><b>${N(a)}</b><small>${L(a.cs_d, a.en_d).replace('{n}', fmt(goal))} · 💎 ${ACH_REWARD[Math.min(t, 2)].gems}</small>
          <div class="bar"><i style="width:${t >= 3 ? 100 : Math.min(100, v / goal * 100)}%"></i><span>${t >= 3 ? 'MAX' : fmt(Math.min(v, goal)) + '/' + fmt(goal)}</span></div></div>
          ${t >= 3 ? '<span class="tag">✔</span>' : `<button class="btn sm ${Ach.claimable(a) ? 'ok' : 'off'}" ${Ach.claimable(a) ? `data-act="achClaim" data-arg="${a.id}"` : 'disabled'}>${L('Vzít', 'Claim')}</button>`}</div>`;
      }).join('')}</div>`;
    },
    pass() {
      BP.check();
      const lv = BP.level(), xpIn = S.bp.xp % BP_XP;
      let cols = '';
      for (let i = 1; i <= BP_LEVELS; i++) {
        const fr = bpReward(i, false), pr = bpReward(i, true);
        const cell = (r, prem) => {
          const got = (prem ? S.bp.prem : S.bp.free).includes(i);
          const can = BP.can(i, prem);
          return `<button class="bpc ${prem ? 'prem' : ''} ${got ? 'got' : ''} ${can ? 'can' : ''} ${i > lv ? 'lock' : ''}" ${can ? `data-act="bpClaim" data-arg="${i}:${prem ? 1 : 0}"` : ''} title="${icon(r)}">
            <i>${bpIcon(r)}</i><small>${bpLabel(r)}</small>${got ? '<em>✔</em>' : prem && !S.bp.premium ? '<em>🔒</em>' : ''}</button>`;
        };
        cols += `<div class="bpcol ${i === lv ? 'now' : ''}"><b>${i}</b>${cell(fr, false)}${cell(pr, true)}</div>`;
      }
      return `<div class="bphead"><div><h2>🎖️ Battle Pass · ${L('Sezóna', 'Season')} ${S.bp.season}</h2><small>⏳ ${BP.daysLeft()} ${L('dní', 'days')} · ${L('Úroveň', 'Level')} ${lv}/${BP_LEVELS}</small>
        <div class="bar wide"><i style="width:${lv >= BP_LEVELS ? 100 : xpIn / BP_XP * 100}%"></i><span>${lv >= BP_LEVELS ? 'MAX' : xpIn + '/' + BP_XP + ' XP'}</span></div></div>
        ${S.bp.premium ? `<span class="tag big">👑 Premium</span>` : `<div class="prembox"><button class="btn gem" data-act="bpPremium">👑 Premium · 💎 950</button>${Portal.iapAvailable() ? `<button class="btn ok sm" data-act="iap" data-arg="bp_premium">${PREMIUM_PASS.price}</button>` : ''}</div>`}</div>
        <div class="bprows"><div class="bplabels"><span></span><span>${L('Zdarma', 'Free')}</span><span>👑 Premium</span></div><div class="bpscroll" id="bpscroll">${cols}</div></div>
        <p class="note">${L('Body získáš za bitvy, úkoly a výhry. Hrdina sezóny: 🐉 Drakon (úroveň 50 Premium).', 'Earn points from battles, quests and wins. Season hero: 🐉 Drakon (Premium level 50).')}</p>`;
    },
    tour() {
      Tour.ensure();
      const act = Tour.active();
      return `<h2>🏅 ${L('Víkendový turnaj', 'Weekend Tournament')}</h2>
        <p>${L('Nekonečný režim v Pekelném trůnu. Přežij co nejvíc vln – nejlepší výsledek se počítá.', 'Endless mode at the Infernal Throne. Survive as many waves as you can – your best run counts.')}</p>
        <p class="big-num">${L('Tvůj rekord', 'Your best')}: <b>${S.tour.best}</b> ${L('vln', 'waves')}</p>
        <div class="tours">${Tour.TIERS.map((t, i) => `<div class="quest"><div><b>${L('Vlna', 'Wave')} ${t.wave}</b><small>${icon(t.rew)}</small></div>
          ${S.tour.claimed.includes(i) ? '<span class="tag">✔</span>' : `<button class="btn sm ${Tour.can(i) ? 'ok' : 'off'}" ${Tour.can(i) ? `data-act="tourClaim" data-arg="${i}"` : 'disabled'}>${L('Vzít', 'Claim')}</button>`}</div>`).join('')}</div>
        ${act ? `<button class="btn big ok" data-act="tourPlay">⚔️ ${L('Hrát turnaj', 'Play tournament')} <small>⏳ ${hm(Tour.endsIn())}</small></button>` : `<p class="note">🔒 ${L('Turnaj běží každou sobotu a neděli.', 'The tournament runs every Saturday and Sunday.')}</p>`}`;
    },
    lb() {
      Tour.ensure();
      const rows = [
        ['♾️', L('Nejlepší vlna – Nekonečný režim', 'Best wave – Endless'), S.endlessBest],
        ['🏅', L('Nejlepší vlna – turnaj tento týden', 'Best wave – tournament this week'), S.tour.best],
        ['🏁', L('Vyhrané úrovně', 'Levels won'), S.stats.levelsWon],
        ['⭐', L('Hvězdy', 'Stars'), S.stats.stars],
        ['⚔️', L('Poražení démoni', 'Demons defeated'), S.stats.kills],
        ['☠️', L('Poražení bossové', 'Bosses defeated'), S.stats.bosses],
        ['🔗', L('Spojení', 'Merges'), S.stats.merges],
        ['🎖️', L('Nejvyšší voják', 'Highest soldier'), L('úroveň ', 'tier ') + S.stats.maxTier]
      ];
      return `<h2>📊 ${L('Tvoje rekordy', 'Your records')}</h2>
        <ol class="lbl recs">${rows.map(([i, n, v]) => `<li><b>${i}</b><span>${n}</span><em>${typeof v === 'number' ? fmt(v) : v}</em></li>`).join('')}</ol>
        <p class="note">${L('Překonej svůj rekord v Nekonečném režimu a o víkendu v turnaji!', 'Beat your Endless record and the weekend tournament!')}</p>`;
    },
    settings() {
      const t = (k, n) => `<label class="tog"><span>${n}</span><input type="checkbox" ${S.settings[k] ? 'checked' : ''} data-set="${k}"><i></i></label>`;
      return `<h2>⚙️ ${L('Nastavení', 'Settings')}</h2>
        ${t('music', '🎵 ' + L('Hudba', 'Music'))}${t('sfx', '🔊 ' + L('Zvuky', 'Sound effects'))}${t('vib', '📳 ' + L('Vibrace', 'Vibration'))}
        <div class="seg"><span>🖥️ ${L('Grafika', 'Graphics')}</span>${['low', 'medium', 'high'].map(q => `<button class="${S.settings.quality === q ? 'on' : ''}" data-act="quality" data-arg="${q}">${{ low: L('Nízká', 'Low'), medium: L('Střední', 'Medium'), high: L('Vysoká', 'High') }[q]}</button>`).join('')}</div>
        <div class="seg"><span>🌐 ${L('Jazyk', 'Language')}</span><button class="${lang() === 'en' ? 'on' : ''}" data-act="lang" data-arg="en">English</button><button class="${lang() === 'cs' ? 'on' : ''}" data-act="lang" data-arg="cs">Čeština</button></div>
        <p class="note">Castle Merge: Demon Siege · BrosWars Studio · v1.0</p>
        <p class="note" style="font-size:12px">${L('Zvuky', 'Sounds')}: 0 A.D. – Wildfire Games (CC BY-SA 3.0) · ${L('Hudba', 'Music')}: „Battle“ – Wolfgang_ (CC0)</p>`;
    },
    profile() {
      return `<h2>👤 ${L('Profil', 'Profile')}</h2>
        <label class="fld">${L('Jméno', 'Name')}<input id="pname" maxlength="16" value="${esc(S.name)}"></label>
        <button class="btn ok" data-act="saveName">${L('Uložit', 'Save')}</button>
        <div class="stats">${[['⚔️', L('Poražení démoni', 'Demons defeated'), S.stats.kills], ['🔗', L('Spojení', 'Merges'), S.stats.merges], ['🏁', L('Vyhrané úrovně', 'Levels won'), S.stats.levelsWon], ['☠️', L('Bossové', 'Bosses'), S.stats.bosses], ['⭐', L('Hvězdy', 'Stars'), S.stats.stars], ['♾️', L('Nejlepší vlna', 'Best wave'), S.endlessBest], ['🎁', L('Truhly', 'Chests'), S.stats.chests], ['📅', L('Dny hraní', 'Days played'), S.stats.loginDays]].map(([i, n, v]) => `<div><i>${i}</i><small>${n}</small><b>${fmt(v || 0)}</b></div>`).join('')}</div>`;
    },
    offline() {
      const g = Offline.pending();
      return `<h2>💤 ${L('Vítej zpět!', 'Welcome back!')}</h2><p>${L('Tvůj hrad mezitím vydělal:', 'While you were away your castle earned:')}</p>
        <p class="big-num">🪙 ${fmt(g)}</p>
        <div class="row2"><button class="btn ok big" data-act="offCollect" data-arg="1">${L('Vybrat', 'Collect')}</button><button class="btn ad big" data-act="offCollect" data-arg="2">▶ ×2</button></div>`;
    },
    starter() {
      const iap = Portal.iapAvailable();
      return `<h2>🎁 ${L('Startovní balíček', 'Starter Pack')}</h2>
        <div class="packrow"><div>💎<b>300</b></div><div>🪙<b>5 000</b></div><div><img src="${Art.chest('gold', 90).toDataURL()}" width="60" alt=""><b>${N(CHESTS.gold)}</b></div><div>🪓<b>Ragnar</b></div></div>
        <p class="note">${L('Jen jednou! Nejvýhodnější nabídka ve hře.', 'One time only! Best value in the game.')}</p>
        <button class="btn big ok" ${iap ? 'data-act="iap" data-arg="starter"' : 'disabled'}>${iap ? STARTER_PACK.price : L('Dostupné v aplikaci pro Android', 'Available in the Android app')}</button>`;
    }
  };
  function bpIcon(r) { return r.hero ? '🐉' : r.skin ? '🎨' : r.wall ? '🏰' : r.fx ? '✨' : r.chest ? '<img src="' + Art.chest(r.chest, 60).toDataURL() + '" width="34" alt="">' : r.gems ? '💎' : r.cards ? '🃏' : '🪙'; }
  function bpLabel(r) { return r.hero ? 'Drakon' : r.skin ? L('Skin', 'Skin') : r.wall ? L('Hradba', 'Wall') : r.fx ? L('Efekt', 'FX') : r.chest ? '' : r.gems ? r.gems : r.cards ? r.cards : fmt(r.gold); }
  function hm(ms) { const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000); return h + L(' h ', 'h ') + m + ' min'; }

  function openModal(name) {
    Audio2.play('click');
    const [n, arg] = name.split(':');
    const m = $('#modal');
    m.innerHTML = `<div class="mbox m-${n}"><button class="x" aria-label="close">✕</button>${MODALS[n](arg)}</div>`;
    m.classList.remove('hide');
    m.querySelector('.x').onclick = closeModal;
    m.onclick = e => { if (e.target === m) closeModal(); };
    bind(m);
    m.querySelectorAll('[data-set]').forEach(i => i.onchange = () => { S.settings[i.dataset.set] = i.checked; Audio2.applySettings(); save(); });
    m.dataset.open = n;
    if (n === 'pass') { const sc = m.querySelector('#bpscroll'); if (sc) sc.scrollLeft = Math.max(0, (BP.level() - 3) * 92); }
  }
  function closeModal() {
    const m = $('#modal'); m.classList.add('hide'); m.innerHTML = ''; m.dataset.open = '';
    if (screen && $('#battle').classList.contains('hide')) { const keep = $('#screen').scrollTop; show(screen); $('#screen').scrollTop = keep; }
  }
  function refreshModal() { const m = $('#modal'); if (m.dataset.open) openModal(m.dataset.open); }

  /* ---------- odměny ---------- */
  function rewards(title, got, after) {
    if (!got || !got.length) { after && after(); return; }
    const rare = got.some(g => g.rar >= 2);
    Audio2.play(rare ? 'rare' : 'coin');
    const r = $('#reward');
    r.innerHTML = `<div class="rbox"><h2>${title}</h2><div class="items">${got.map((g, i) => `<div class="it" style="--r:${g.rar != null ? RARITY[g.rar].c : '#ffffff33'};animation-delay:${i * 0.12}s"><i>${g.icon}</i><span>${g.txt}</span></div>`).join('')}</div><button class="btn big ok">${L('Super!', 'Awesome!')}</button></div>`;
    r.classList.remove('hide');
    r.querySelector('button').onclick = () => { r.classList.add('hide'); r.innerHTML = ''; hud(); badges(); after && after(); };
  }
  function chestOpen(type, got, after) {
    const r = $('#reward');
    r.innerHTML = `<div class="chestanim"><img src="${Art.chest(type, 240).toDataURL()}" width="220" alt=""><p>${N(CHESTS[type])}</p><small>${L('Klepni pro otevření', 'Tap to open')}</small></div>`;
    r.classList.remove('hide');
    const box = r.querySelector('.chestanim');
    box.onclick = () => {
      box.classList.add('open'); Audio2.play('chest'); Audio2.vib(40);
      setTimeout(() => rewards(N(CHESTS[type]), got, after), 650);
    };
  }

  /* ================= AKCE ================= */
  const ACTIONS = {
    play(L0) { startBattle({ level: +L0 }); },
    endless() { startBattle({ endless: true }); },
    tourPlay() { closeModal(); startBattle({ endless: true, tournament: true }); },
    upgrade(id) {
      const u = UPGRADES.find(x => x.id === id);
      if (upLv(id) >= u.max) return;
      if (!spendGold(upCost(u))) { Audio2.play('error'); toast(L('Nedostatek zlata', 'Not enough gold')); return; }
      S.up[id] = upLv(id) + 1; Audio2.play('merge', upLv(id)); save(); show('upgrades');
    },
    heroUp(id) {
      const h = S.heroes[id]; const need = HERO_CARDS_NEED[h.lv]; const cost = heroUpCost(h.lv);
      if (h.cards < need) return;
      if (!spendGold(cost)) { Audio2.play('error'); toast(L('Nedostatek zlata', 'Not enough gold')); return; }
      h.cards -= need; h.lv++; Audio2.play('rare'); save(); show('heroes');
    },
    heroEq(id) { S.hero = id; save(); show('heroes'); },
    collTab(t) { tabState.coll = t; show('collection'); },
    collTier(t) { tabState.collTier = +t; show('collection'); },
    collKind(k) { tabState.collKind = k; show('collection'); },
    skinEq(a) { const [k, t, s] = a.split(':'); skinOf(k, +t).eq = s; save(); show('collection'); },
    skinBuy(a) {
      const [k, t, s] = a.split(':'); const set = SKIN_SETS.find(x => x.id === s);
      if (!spendGems(skinPrice(set))) { noGems(); return; }
      skinOf(k, +t).own.push(s); skinOf(k, +t).eq = s; checkCollections(); Audio2.play('rare'); save(); show('collection');
    },
    cosEq(a) { const [k, id] = a.split(':'); S[k].eq = id; save(); show('collection'); },
    cosBuy(a) {
      const [k, id] = a.split(':'); const list = k === 'walls' ? WALL_SKINS : k === 'fx' ? MERGE_FX : FRAMES; const s = list.find(x => x.id === id);
      if (!spendGems(cosmPrice(s))) { noGems(); return; }
      S[k].own.push(id); S[k].eq = id; Audio2.play('rare'); save(); show('collection');
    },
    avatar(i) { S.avatar = +i; save(); show('collection'); },
    dailyClaim() { const got = Daily.claim(); closeModal(); const i = (S.daily.streak - 1) % 7; const r = DAILY[i]; if (r.chest) { /* truhla už otevřena v grant */ } rewards(L('Denní odměna', 'Daily Reward'), got); save(); },
    spin(kind, btn) {
      const go = () => {
        const idx = Wheel.roll(); const seg = 360 / WHEEL.length;
        const wh = document.getElementById('wheel');
        const deg = 360 * 6 + (360 - (idx * seg + seg / 2));
        wh.style.transition = 'transform 3.6s cubic-bezier(.12,.7,.1,1)'; wh.style.transform = 'rotate(' + deg + 'deg)';
        document.querySelectorAll('.mbox.m-wheel button').forEach(b => b.disabled = true);
        let tick = 0; const iv = setInterval(() => { Audio2.play('spin'); if (++tick > 26) clearInterval(iv); }, 120);
        setTimeout(() => { const r = WHEEL[idx]; const got = grant({ gold: r.gold, gems: r.gems, chest: r.chest }); save(); closeModal(); rewards(L('Výhra!', 'You won!'), got); }, 3800);
      };
      if (kind === 'free') { S.wheel.lastFree = dayNum(); save(); go(); }
      else Portal.rewarded().then(ok => { if (ok) { S.wheel.adSpins++; save(); go(); } });
    },
    questClaim(a) { const [k, id] = a.split(':'); const q = (k === 'w' ? S.quests.weekly : S.quests.daily).find(x => x.id === id); const got = Quests.claim(q, k === 'w'); save(); refreshModal(); rewards(L('Úkol splněn', 'Quest complete'), got); },
    achClaim(id) { const got = Ach.claim(ACHIEVEMENTS.find(a => a.id === id)); save(); refreshModal(); rewards(L('Úspěch!', 'Achievement!'), got); },
    bpClaim(a) { const [lv, p] = a.split(':'); const got = BP.claim(+lv, p === '1'); save(); refreshModal(); rewards('Battle Pass', got); },
    bpPremium() { if (!spendGems(950)) { noGems(); return; } S.bp.premium = true; Audio2.play('rare'); save(); refreshModal(); },
    tourClaim(i) { const got = Tour.claim(+i); save(); refreshModal(); rewards(L('Turnaj', 'Tournament'), got); },
    lbTab(t) { tabState.lb = t; refreshModal(); },
    quality(q) { S.settings.quality = q; save(); Game.resize(); refreshModal(); },
    lang(l) { S.settings.lang = l; save(); document.documentElement.lang = l; closeModal(); },
    saveName() { const v = (document.getElementById('pname').value || '').trim().slice(0, 16); if (v) { S.name = v; save(); } closeModal(); },
    offCollect(m) {
      const go = mult => { const got = Offline.collect(mult); save(); closeModal(); rewards(L('Příjem offline', 'Offline income'), got); };
      if (m === '2') Portal.rewarded().then(ok => go(ok ? 2 : 1)); else go(1);
    },
    buyDeal() {
      const d = Deal.get(); if (d.bought) return;
      if (!spendGems(d.item.gems)) { noGems(); return; }
      d.bought = true; save();
      if (d.item.chest) { const got = openChest(d.item.chest); chestOpen(d.item.chest, got, () => show('shop')); }
      else rewards(L('Nabídka dne', 'Deal of the Day'), grant(d.item.cards ? { cards: d.item.cards } : { gold: d.item.gold }), () => show('shop'));
    },
    buyChest(a) { const [c, p] = a.split(':'); if (!spendGems(+p)) { noGems(); return; } const got = openChest(c); chestOpen(c, got, () => show('shop')); },
    adChest() { Portal.rewarded().then(ok => { if (!ok) return; const got = openChest('wood'); chestOpen('wood', got, () => show('shop')); }); },
    adGems() { Portal.rewarded().then(ok => { if (!ok) return; rewards('💎', grant({ gems: 15 }), () => show('shop')); }); },
    buyGold(i) { const p = SHOP_GOLD[+i]; if (!spendGems(p.gems)) { noGems(); return; } rewards('🪙', grant({ gold: p.gold }), () => show('shop')); },
    iap(id) {
      Portal.purchase(id).then(ok => {
        if (!ok) { toast(L('Nákup se nepodařil', 'Purchase failed')); return; }
        S.purchases.push({ id, t: Date.now() });
        let got = [];
        if (id === 'starter') { S.starter = true; got = grant({ gems: STARTER_PACK.gems, gold: STARTER_PACK.gold, hero: STARTER_PACK.hero, chest: STARTER_PACK.chest }); }
        else if (id === 'no_ads') { S.noAds = true; got = [{ icon: '🚫', txt: L('Reklamy vypnuty', 'Ads removed') }]; }
        else if (id === 'bp_premium') { S.bp.premium = true; got = [{ icon: '👑', txt: 'Premium Pass' }]; }
        else { const p = SHOP_GEMS.find(x => x.id === id); if (p) got = grant({ gems: p.gems }); }
        save(true); closeModal(); rewards(L('Děkujeme!', 'Thank you!'), got, () => show(screen));
      });
    }
  };
  function noGems() { Audio2.play('error'); toast(L('Nedostatek gemů', 'Not enough gems')); }
  function checkCollections() {
    S.collDone = S.collDone || [];
    for (const k of ['melee', 'ranged']) TIERS.forEach((_, t) => { const id = k + t; if (skinOf(k, t).own.length === SKIN_SETS.length && !S.collDone.includes(id)) { S.collDone.push(id); addGems(100); toast('🏅 ' + L('Kolekce kompletní! +100 💎', 'Collection complete! +100 💎')); } });
  }

  /* ================= BITVA ================= */
  function startBattle(opts) {
    $('#modal').classList.add('hide');
    $('#screen').classList.add('hide');
    const b = $('#battle'); b.classList.remove('hide');
    b.innerHTML = `
      <div class="bt-top">
        <button class="ib" id="bpause" aria-label="pause">⏸</button>
        <div class="wallhp"><span>🏰</span><div class="bar hp"><i id="hpbar"></i><span id="hptxt"></span></div></div>
        <div class="wave" id="wave"></div>
        <div class="coins">🪙 <b id="coins">0</b></div>
        <button class="ib" id="bspeed" aria-label="speed">▶ ×1</button>
      </div>
      <div class="bt-bot">
        <button class="buy" id="bbuyM"><img src="${Art.soldier(1, eqSkin('melee', 1), 120, 'melee').toDataURL()}" width="66" height="66" alt=""><span>${L('Mečovník', 'Swordsman')}</span><b class="bcost">🪙 10</b></button>
        <button class="buy" id="bbuyR"><img src="${Art.soldier(1, eqSkin('ranged', 1), 120, 'ranged').toDataURL()}" width="66" height="66" alt=""><span>${L('Lučištník', 'Archer')}</span><b class="bcost">🪙 10</b></button>
        <button class="merge" id="bmerge"><i>⚡</i><span>${L('Spojit vše', 'Merge all')}</span></button>
        <button class="autom" id="bauto" aria-pressed="false"><i>🔁</i><span>Auto</span></button>
        <div class="abils">${ABILITIES.map((a, i) => `<button class="ab" data-ab="${i}"><i>${a.icon}</i><span>${N(a)}</span><em></em></button>`).join('')}</div>
      </div>
      <div id="banner" class="banner hide"></div>`;
    $('#bbuyM').onclick = () => { Audio2.unlock(); Game.buy('melee'); };
    $('#bbuyR').onclick = () => { Audio2.unlock(); Game.buy('ranged'); };
    $('#bmerge').onclick = () => { Audio2.unlock(); Game.mergeAll(); };
    $('#bauto').onclick = () => { S.autoMerge = !S.autoMerge; save(); syncAuto(); if (S.autoMerge) Game.mergeAll(); };
    syncAuto();
    setTimeout(() => { if (S.speed > 1 && Game.B) { Game.setSpeed(S.speed); $('#bspeed').textContent = '▶ ×' + S.speed; } }, 0);
    $('#bpause').onclick = () => pauseMenu();
    $('#bspeed').onclick = () => { const sp = Game.B.speed === 1 ? 2 : Game.B.speed === 2 ? 3 : 1; S.speed = sp; save(); Game.setSpeed(sp); $('#bspeed').textContent = '▶ ×' + sp; };
    b.querySelectorAll('[data-ab]').forEach(x => x.onclick = () => Game.useAbility(+x.dataset.ab));
    hudCache = {};
    Game.start(opts);
  }
  let hudCache = {};
  function battleHud(B) {
    if (!B) return;
    const set = (id, v) => { if (hudCache[id] !== v) { hudCache[id] = v; const e = document.getElementById(id); if (e) e.textContent = v; } };
    set('coins', fmt(B.coins));
    const cost = Game.buyCost();
    if (hudCache.bcost !== cost) { hudCache.bcost = cost; document.querySelectorAll('.bcost').forEach(e => e.textContent = '🪙 ' + fmt(cost)); }
    document.querySelectorAll('.buy').forEach(bb => bb.classList.toggle('cant', B.coins < cost));
    set('wave', B.endless ? '♾️ ' + L('Vlna ', 'Wave ') + B.wave : L('Vlna ', 'Wave ') + Math.max(1, B.wave) + '/10');
    battleTick(B);
  }
  function syncAuto() { const a = document.getElementById('bauto'); if (a) { a.classList.toggle('on', !!S.autoMerge); a.setAttribute('aria-pressed', !!S.autoMerge); } }
  let autoT = 0;
  function battleTick(B) {
    const mb = document.getElementById('bmerge'); if (mb) mb.classList.toggle('ready', Game.canMerge());
    if (S.autoMerge && !B.over && !B.paused && performance.now() - autoT > 700 && Game.canMerge()) { autoT = performance.now(); Game.mergeAll(); }
    const hp = document.getElementById('hpbar');
    if (hp) { hp.style.width = (B.wall / B.wallMaxV * 100) + '%'; const t = fmt(Math.max(0, B.wall)) + ' / ' + fmt(B.wallMaxV); if (hudCache.hpt !== t) { hudCache.hpt = t; document.getElementById('hptxt').textContent = t; } }
    document.querySelectorAll('[data-ab]').forEach((x, i) => {
      const cd = B.cds[i]; const f = cd > 0 ? cd / (ABILITIES[i].cd) : 0;
      x.style.setProperty('--cd', Math.min(1, f));
      x.classList.toggle('ready', cd <= 0);
      const em = x.querySelector('em'); const v = cd > 0 ? Math.ceil(cd) + 's' : '';
      if (em.textContent !== v) em.textContent = v;
    });
    { const c = Game.buyCost(); document.querySelectorAll('.buy').forEach(bb => bb.classList.toggle('cant', B.coins < c)); }
    const cn = document.getElementById('coins'); if (cn && hudCache.coins !== fmt(B.coins)) { hudCache.coins = fmt(B.coins); cn.textContent = hudCache.coins; }
    // tutoriál – šipka na tlačítko verbování
    const bbt = document.getElementById('bbuyR'); if (bbt) bbt.classList.toggle('hint', S.tutorial === 0);
    const bbm = document.getElementById('bbuyM'); if (bbm) bbm.classList.toggle('hint', S.tutorial === 2 && B.wave < 3);
  }
  function banner(txt, boss) {
    const b = document.getElementById('banner'); if (!b) return;
    b.textContent = txt; b.className = 'banner' + (boss ? ' boss' : '');
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.add('hide'), 1600);
  }
  function flash(id) { document.querySelectorAll(id === 'buy' ? '.buy' : '#' + id).forEach(e => { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }); }

  function pauseMenu() {
    Game.pause(true);
    const m = $('#modal');
    m.innerHTML = `<div class="mbox pause"><h2>⏸ ${L('Pauza', 'Paused')}</h2>
      <button class="btn big ok" id="pres">▶ ${L('Pokračovat', 'Resume')}</button>
      <button class="btn big" id="pset">⚙️ ${L('Nastavení', 'Settings')}</button>
      <button class="btn big no" id="pquit">🏳️ ${L('Opustit bitvu', 'Leave battle')}</button></div>`;
    m.classList.remove('hide'); m.dataset.open = '';
    m.onclick = null;
    $('#pres').onclick = () => { m.classList.add('hide'); m.innerHTML = ''; Game.pause(false); };
    $('#pset').onclick = () => { openModal('settings'); const x = m.querySelector('.x'); x.onclick = () => { pauseMenu(); }; };
    $('#pquit').onclick = () => { m.classList.add('hide'); m.innerHTML = ''; Game.stop(); show('home'); };
  }

  function result(r) {
    const m = $('#modal');
    const stars = r.win ? '<div class="stars3">' + [1, 2, 3].map(i => `<i class="${i <= r.stars ? 'on' : ''}" style="animation-delay:${i * 0.25}s">★</i>`).join('') + '</div>' : '';
    const title = r.win ? L('VÍTĚZSTVÍ!', 'VICTORY!') : r.endless ? (r.tournament ? L('Turnaj', 'Tournament') : L('Nekonečný režim', 'Endless')) : L('Hradba padla', 'The wall fell');
    const items = [['🪙', fmt(r.gold)], r.gems ? ['💎', r.gems] : null, ['🎖️', r.bp + ' XP'], r.chest ? ['🎁', N(CHESTS[r.chest])] : null].filter(Boolean);
    m.innerHTML = `<div class="mbox result ${r.win ? 'win' : 'lose'}">
      <h1>${title}</h1>${stars}
      ${r.endless ? `<p class="big-num">${L('Vlna', 'Wave')} <b>${r.wave}</b>${r.wave >= S.endlessBest ? ' · 🏆 ' + L('Nový rekord!', 'New record!') : ''}</p>` : r.win ? '' : `<p>${L('Vlna', 'Wave')} ${r.wave}/10 · ${L('Zkus vylepšit hrad nebo hrdinu.', 'Try upgrading your castle or hero.')}</p>`}
      <div class="rew">${items.map(([i, t]) => `<div><i>${i}</i><b>${t}</b></div>`).join('')}</div>
      <div class="row2">
        ${r.canRevive ? `<button class="btn ad big" id="rrev">▶ ${L('Oživit hradbu', 'Revive wall')}</button>` : ''}
        <button class="btn ad big" id="rx2">▶ ${L('Odměna ×2', 'Reward ×2')}</button>
        <button class="btn ok big" id="rok">${r.win ? L('Pokračovat', 'Continue') : L('Vybrat', 'Collect')}</button>
      </div>
      ${r.win && r.level < TOTAL_LEVELS ? `<button class="btn big next" id="rnext">⚔️ ${L('Další úroveň', 'Next level')} ${r.level + 1}</button>` : !r.win && !r.endless ? `<button class="btn big next" id="rretry">↻ ${L('Zkusit znovu', 'Try again')}</button>` : ''}
    </div>`;
    m.classList.remove('hide'); m.onclick = null; m.dataset.open = '';
    let claimed = false;
    const give = mult => {
      if (claimed) return; claimed = true;
      const got = grant({ gold: r.gold * mult, gems: r.gems * mult, bp: r.bp });
      if (r.chest) { const cg = openChest(r.chest); got.push(...cg); }
      save(true);
      return got;
    };
    const finish = (next, mult = 1) => {
      const got = give(mult);
      m.classList.add('hide'); m.innerHTML = '';
      Game.stop();
      const after = () => {
        Portal.interstitial().then(() => {
          if (next === 'next') startBattle({ level: r.level + 1 });
          else if (next === 'retry') startBattle({ level: r.level });
          else show(r.win && S.unlocked <= 3 ? 'home' : r.endless ? 'home' : 'map');
        });
      };
      if (got && got.length) rewards(r.win ? L('Odměny', 'Rewards') : L('Odměny', 'Rewards'), got, after); else after();
    };
    const rev = document.getElementById('rrev');
    if (rev) rev.onclick = () => Portal.rewarded().then(ok => { if (ok) { m.classList.add('hide'); m.innerHTML = ''; Game.revive(); } });
    document.getElementById('rx2').onclick = () => Portal.rewarded().then(ok => finish(r.win ? 'next' : 'menu', ok ? 2 : 1));
    document.getElementById('rok').onclick = () => finish('menu');
    const nx = document.getElementById('rnext'); if (nx) nx.onclick = () => finish('next');
    const rt = document.getElementById('rretry'); if (rt) rt.onclick = () => finish('retry');
  }

  /* ---------- drobnosti ---------- */
  function toast(t) {
    const box = $('#toasts'); if (!box) return;
    const e = el(`<div class="toast">${t}</div>`); box.appendChild(e);
    setTimeout(() => e.classList.add('out'), 1800); setTimeout(() => e.remove(), 2300);
  }
  function fakeAd(label, ms) {
    return new Promise(res => {
      const d = el(`<div class="fakead"><div><b>📺 ${label}</b><div class="bar"><i></i></div></div></div>`);
      document.getElementById('ui').appendChild(d);
      requestAnimationFrame(() => d.querySelector('i').style.transition = 'width ' + ms + 'ms linear');
      requestAnimationFrame(() => requestAnimationFrame(() => d.querySelector('i').style.width = '100%'));
      setTimeout(() => { d.remove(); res(); }, ms + 100);
    });
  }

  /* spuštění – uvítací řetězec odměn */
  function welcomeChain() {
    const steps = [];
    const ret = Returns.pending(); if (ret != null) steps.push(() => { const r = Returns.claim(); rewards('🎉 ' + L('Bonus za návrat – den ', 'Welcome back bonus – day ') + r.day, r.got, next); });
    if (Offline.pending() > 0) steps.push(() => { openModal('offline'); const m = $('#modal'); const obs = new MutationObserver(() => { if (m.classList.contains('hide')) { obs.disconnect(); next(); } }); obs.observe(m, { attributes: true }); });
    if (Daily.canClaim() && S.stats.levelsWon > 0) steps.push(() => { openModal('daily'); const m = $('#modal'); const obs = new MutationObserver(() => { if (m.classList.contains('hide')) { obs.disconnect(); next(); } }); obs.observe(m, { attributes: true }); });
    let i = 0;
    function next() { const f = steps[i++]; if (f) setTimeout(f, 200); }
    next();
  }

  function coinBump() { const e = document.querySelector('.coins'); if (!e) return; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  return { coinBump, show, hud, badges, toast, rewards, chestOpen, openModal, closeModal, startBattle, battleHud, battleTick, banner, flash, result, fakeAd, welcomeChain, get screen() { return screen; } };
})();
