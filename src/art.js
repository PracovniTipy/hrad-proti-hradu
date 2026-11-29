/* ==========================================================================
   Grafika v2 – malované postavy, démoni, hradba a krajiny (vše vektorově
   kódem, předkresleno do mezipaměti). Světlo zleva shora, tmavé obrysy,
   stínování přechody, odlesky a lesk kovu.
   ========================================================================== */
'use strict';

const Art = (() => {
  const cache = new Map();
  const OUT = '#1f1320';

  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1);
  }
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); }
  function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }
  function path(ctx, d) { ctx.beginPath(); new Function('c', d)(ctx); }
  function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function rad(ctx, x, y, r0, r1, stops, fx, fy) { const g = ctx.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function fillOut(ctx, fill, lw = 2.4, out = OUT) { ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = out; ctx.stroke(); } }
  /* kov: světlý vlevo nahoře, tmavý vpravo dole + odlesk */
  function metal(ctx, x0, y0, x1, y1, base) {
    return lin(ctx, x0, y0, x1, y1, [[0, shade(base, 0.55)], [0.35, shade(base, 0.12)], [0.62, shade(base, -0.18)], [1, shade(base, -0.5)]]);
  }
  function cloth(ctx, x0, y0, x1, y1, base) { return lin(ctx, x0, y0, x1, y1, [[0, shade(base, 0.22)], [1, shade(base, -0.38)]]); }
  function shine(ctx, x, y, w, h, rot = -0.5, a = 0.55) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ell(ctx, x, y, w, h, rot); ctx.fill(); ctx.restore(); }
  function glow(ctx, x, y, r, col, a = 0.6) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, rgba(col, a)], [1, rgba(col, 0)]]); ell(ctx, x, y, r, r); ctx.fill(); ctx.restore(); }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* barva odznaku úrovně */
  const TIER_BASE = ['#9aa3b2', '#8fa0b8', '#4f9be8', '#3d86d8', '#3fbf86', '#2fa873', '#a05cf0', '#8a3fe0', '#38c3e6', '#ff6a3d', '#5aa0ff', '#ff3d6e'];
  /* doplňkové barvy podle úrovně: lem (trim) a drahokam */
  const TRIM = ['#9a7a4a', '#a8865a', '#c9a24a', '#d4ae4f', '#e0b84a', '#f0c75a', '#c9b6ff', '#f4f0e0', '#bfeaff', '#ffb04a', '#cfe6ff', '#ffcf5a'];
  const GEM = [null, null, '#3aa0ff', '#3aa0ff', '#2fd38a', '#2fd38a', '#b46bff', '#ff4b5a', '#7fe6ff', '#ff7a1f', '#7fc4ff', '#ff3d3d'];

  /* =================================================================
     VOJÁK  (96×96 logických jednotek, otočen doprava k nepříteli)
     ================================================================= */
  function soldier(tier, setId, size = 96, kind = 'melee') {
    const key = 's' + tier + setId + size + kind;
    if (cache.has(key)) return cache.get(key);
    const c = mk(size, size), x = c.getContext('2d');
    const sk = SKIN_SETS.find(s => s.id === setId) || SKIN_SETS[0];
    x.scale(size / 96, size / 96);
    x.lineJoin = 'round'; x.lineCap = 'round';
    const P = {
      armor: sk.armor, cloth: sk.cloth, plume: sk.plume, skinC: sk.skin, trim: TRIM[tier], gem: GEM[tier],
      leather: '#6b4423', tier, ranged: kind === 'ranged',
      w: (kind === 'ranged' ? RANGED : MELEE)[tier].w
    };
    const t = tier;
    // aura vysokých úrovní – jiskry (žádná svatozář)
    if (t >= 6) {
      const col = TIER_BASE[t];
      glow(x, 48, 54, 40, col, 0.35);
      const rng = mulberry(t * 31 + 7);
      for (let i = 0; i < 7; i++) { const a = rng() * 6.28, r = 26 + rng() * 14; star(x, 48 + Math.cos(a) * r, 50 + Math.sin(a) * r * 0.9, 1.6 + rng() * 2, shade(col, 0.5)); }
    }
    // stín na zemi
    x.fillStyle = rad(x, 46, 88, 2, 28, [[0, 'rgba(0,0,0,.42)'], [1, 'rgba(0,0,0,0)']]); ell(x, 46, 88, 28, 7); x.fill();

    if (t >= 2 && !(P.ranged && (P.w === 6 || P.w === 10))) cape(x, P);
    if (P.ranged && (P.w === 2 || P.w === 4)) quiver(x, P);
    if (P.ranged && (P.w === 6 || P.w === 10)) robe(x, P);
    legs(x, P);
    torso(x, P);
    // zadní ruka se zbraní (meč nad hlavou) – kreslená před tělem, aby byla vidět
    head(x, P);
    helmet(x, t, P);
    hands(x, P);
    cache.set(key, c);
    return c;
  }

  function star(x, cx, cy, r, col) {
    x.save(); x.fillStyle = col; x.globalAlpha = 0.9; x.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr0 = i % 2 ? r * 0.35 : r * 1.6; x.lineTo(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0); }
    x.closePath(); x.fill(); x.restore();
  }

  function cape(x, P) {
    const g = cloth(x, 20, 40, 60, 92, P.cloth);
    path(x, 'c.moveTo(34,40);c.bezierCurveTo(20,52,14,72,12,88);c.quadraticCurveTo(22,84,28,90);c.quadraticCurveTo(36,84,44,89);c.quadraticCurveTo(50,80,58,84);c.bezierCurveTo(56,66,58,52,60,42);c.closePath();');
    fillOut(x, g, 2.4);
    // záhyby
    x.strokeStyle = rgba(shade(P.cloth, -0.6), 0.55); x.lineWidth = 1.6;
    [[26, 52, 20, 84], [36, 52, 34, 86], [48, 52, 50, 84]].forEach(([a, b, c2, d]) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a - 4, (b + d) / 2, c2, d); x.stroke(); });
    // lem
    if (P.tier >= 5) { x.strokeStyle = P.trim; x.lineWidth = 2.2; x.beginPath(); x.moveTo(12, 88); x.quadraticCurveTo(22, 84, 28, 90); x.quadraticCurveTo(36, 84, 44, 89); x.quadraticCurveTo(50, 80, 58, 84); x.stroke(); }
  }
  function quiver(x, P) {
    x.save(); x.translate(30, 44); x.rotate(-0.45);
    rr(x, -6, -6, 12, 30, 4); fillOut(x, lin(x, -6, 0, 6, 0, [[0, '#8a5a2b'], [1, '#4a2d14']]), 2.2);
    for (let i = 0; i < 3; i++) { x.strokeStyle = '#d8c7a0'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-3 + i * 3, -6); x.lineTo(-3 + i * 3, -16); x.stroke(); x.fillStyle = ['#e8473c', '#ffffff', '#2f6fd6'][i]; poly(x, [[-5 + i * 3, -16], [-1 + i * 3, -16], [-3 + i * 3, -22]]); x.fill(); }
    x.fillStyle = P.trim; x.fillRect(-6, 4, 12, 3);
    x.restore();
  }
  function robe(x, P) {
    path(x, 'c.moveTo(30,50);c.quadraticCurveTo(24,72,20,88);c.lineTo(70,88);c.quadraticCurveTo(66,70,62,50);c.closePath();');
    fillOut(x, cloth(x, 24, 50, 70, 90, P.cloth), 2.4);
    x.strokeStyle = P.trim; x.lineWidth = 2.6; x.beginPath(); x.moveTo(21, 86); x.lineTo(69, 86); x.stroke();
    x.beginPath(); x.moveTo(46, 52); x.lineTo(46, 86); x.stroke();
  }
  function legs(x, P) {
    const pants = shade(P.cloth, -0.45);
    // zadní noha
    rr(x, 36, 62, 11, 20, 5); fillOut(x, cloth(x, 36, 62, 47, 82, pants));
    rr(x, 51, 62, 11, 20, 5); fillOut(x, cloth(x, 51, 62, 62, 82, pants));
    // holeně (kov od úrovně 2)
    if (P.tier >= 2) {
      [36, 51].forEach(lx => { rr(x, lx - 0.5, 70, 12, 12, 4); fillOut(x, metal(x, lx, 70, lx + 12, 82, P.armor), 2); shine(x, lx + 4, 73, 2, 4, 0, 0.5); });
    }
    // boty
    [[33, 79], [49, 79]].forEach(([bx, by]) => {
      path(x, `c.moveTo(${bx},${by});c.lineTo(${bx + 14},${by});c.quadraticCurveTo(${bx + 19},${by + 1},${bx + 19},${by + 6});c.lineTo(${bx},${by + 7});c.closePath();`);
      fillOut(x, lin(x, bx, by, bx, by + 7, [[0, '#7a4e2a'], [1, '#3a2414']]), 2.2);
      x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(bx + 2, by + 1.5, 9, 1.6);
    });
  }
  function torso(x, P) {
    const t = P.tier;
    // sukně / tunika
    path(x, 'c.moveTo(31,58);c.lineTo(65,58);c.lineTo(68,72);c.quadraticCurveTo(48,76,28,72);c.closePath();');
    fillOut(x, cloth(x, 30, 58, 66, 74, P.cloth));
    x.strokeStyle = rgba(shade(P.cloth, -0.6), 0.6); x.lineWidth = 1.4;
    [40, 48, 56].forEach(fx => { x.beginPath(); x.moveTo(fx, 60); x.lineTo(fx - 1, 72); x.stroke(); });
    if (P.ranged && (P.w === 6 || P.w === 10)) {
      // mág: róba bez brnění, šerpa
      path(x, 'c.moveTo(30,44);c.quadraticCurveTo(48,36,66,44);c.lineTo(66,62);c.quadraticCurveTo(48,66,30,62);c.closePath();');
      fillOut(x, cloth(x, 30, 40, 66, 64, P.cloth));
      x.strokeStyle = P.trim; x.lineWidth = 3; x.beginPath(); x.moveTo(34, 44); x.lineTo(60, 62); x.stroke();
      if (P.gem) { ell(x, 47, 53, 3, 3); fillOut(x, rad(x, 47, 53, 0, 4, [[0, '#fff'], [0.4, P.gem], [1, shade(P.gem, -0.4)]], 46, 52), 1.4); }
      return;
    }
    // hrudní pancíř nebo kabátec
    path(x, 'c.moveTo(30,46);c.quadraticCurveTo(48,36,66,46);c.quadraticCurveTo(68,56,64,62);c.quadraticCurveTo(48,66,32,62);c.quadraticCurveTo(28,56,30,46);c.closePath();');
    if (t === 0 && !P.ranged) {
      const jacket = mix(P.cloth, '#8a5a32', 0.75);
      fillOut(x, cloth(x, 30, 40, 66, 64, jacket));
      x.strokeStyle = rgba(shade(jacket, -0.5), 0.6); x.lineWidth = 1.3; x.beginPath(); x.moveTo(48, 44); x.lineTo(48, 62); x.stroke();
      // šátek
      path(x, 'c.moveTo(38,42);c.quadraticCurveTo(48,48,58,42);c.lineTo(56,47);c.quadraticCurveTo(48,52,40,47);c.closePath();'); fillOut(x, lin(x, 38, 42, 58, 50, [[0, '#ff5a4a'], [1, '#b3202a']]), 1.8);
      path(x, 'c.moveTo(42,46);c.lineTo(36,56);c.lineTo(42,54);c.closePath();'); fillOut(x, '#c62f3a', 1.6);
    }
    else if (t === 0) fillOut(x, cloth(x, 30, 40, 66, 64, shade(P.cloth, 0.25)));
    else if (P.ranged && t < 3) fillOut(x, lin(x, 30, 40, 66, 64, [[0, '#a8743f'], [1, '#5e3a1a']]));
    else {
      fillOut(x, metal(x, 30, 38, 66, 64, P.armor));
      // středová hrana a odlesk
      x.strokeStyle = rgba(shade(P.armor, -0.55), 0.6); x.lineWidth = 1.4; x.beginPath(); x.moveTo(48, 42); x.quadraticCurveTo(47, 52, 48, 63); x.stroke();
      shine(x, 38, 47, 6, 3, -0.4, 0.6);
      // tabard se znakem
      if (t >= 3) {
        path(x, 'c.moveTo(41,47);c.lineTo(55,47);c.lineTo(56,64);c.lineTo(48,68);c.lineTo(40,64);c.closePath();');
        fillOut(x, cloth(x, 40, 47, 56, 68, P.cloth), 1.8);
        emblem(x, 48, 56, P);
      }
    }
    // opasek s přezkou
    rr(x, 30, 59, 36, 5, 2); fillOut(x, lin(x, 30, 59, 30, 64, [[0, '#7a4a22'], [1, '#3e2410']]), 1.8);
    rr(x, 45, 58.5, 6, 6, 1.5); fillOut(x, metal(x, 45, 58, 51, 64, t >= 4 ? '#e8c04a' : '#b9b2a0'), 1.4);
    // nárameníky
    if (t >= 1 && !(P.ranged && t < 3)) {
      [[31, 47, -0.3], [65, 47, 0.3]].forEach(([px, py, r]) => {
        ell(x, px, py, 9, 6.5, r); fillOut(x, metal(x, px - 8, py - 6, px + 8, py + 6, P.armor), 2.2);
        if (t >= 4) { x.strokeStyle = P.trim; x.lineWidth = 1.8; ell(x, px, py + 1, 7, 4.5, r); x.stroke(); }
        shine(x, px - 3, py - 2.5, 3, 1.6, -0.3, 0.7);
      });
    }
  }
  function emblem(x, cx, cy, P) {
    x.save(); x.translate(cx, cy);
    const col = P.tier >= 7 ? '#ffffff' : shade(P.cloth, 0.6);
    x.fillStyle = col;
    if (P.tier === 5 || P.tier === 7) { x.fillRect(-1.5, -6, 3, 12); x.fillRect(-5, -2.5, 10, 3); }
    else if (P.tier >= 9) { poly(x, [[0, -7], [5, 0], [0, 7], [-5, 0]]); x.fill(); if (P.gem) { ell(x, 0, 0, 2, 2); x.fillStyle = P.gem; x.fill(); } }
    else { poly(x, [[-5, -5], [5, -5], [5, 1], [0, 6], [-5, 1]]); x.fill(); }
    x.restore();
  }

  function head(x, P) {
    // krk
    rr(x, 43, 40, 10, 6, 3); fillOut(x, shade(P.skinC, -0.15), 1.6);
    // hlava
    ell(x, 48, 30, 15.5, 15); fillOut(x, rad(x, 48, 30, 2, 17, [[0, shade(P.skinC, 0.25)], [0.7, P.skinC], [1, shade(P.skinC, -0.25)]], 43, 25), 2.6);
    // ucho
    ell(x, 35, 32, 3, 4.2); fillOut(x, shade(P.skinC, -0.08), 1.8);
    // tváře
    x.fillStyle = 'rgba(255,110,110,.3)'; ell(x, 53, 36, 3.6, 2.2); x.fill(); ell(x, 41, 36, 3, 2); x.fill();
    // oči (dívá se doprava)
    [[45, 31], [55, 31]].forEach(([ex, ey]) => {
      ell(x, ex, ey, 3.4, 4); fillOut(x, '#ffffff', 1.4);
      ell(x, ex + 1, ey + 0.6, 2.2, 2.8); x.fillStyle = P.tier >= 8 ? '#3aa0ff' : '#5a3a22'; x.fill();
      ell(x, ex + 1.3, ey + 0.8, 1.2, 1.6); x.fillStyle = '#120a10'; x.fill();
      ell(x, ex + 0.2, ey - 0.8, 0.9, 0.9); x.fillStyle = '#fff'; x.fill();
    });
    // obočí
    x.strokeStyle = '#3a2416'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(41.5, 25.8); x.lineTo(47.5, 27); x.moveTo(52, 26.8); x.lineTo(58.5, 25.4); x.stroke();
    // nos a ústa
    x.strokeStyle = shade(P.skinC, -0.35); x.lineWidth = 1.5; x.beginPath(); x.moveTo(51, 33); x.quadraticCurveTo(53, 35, 51, 36); x.stroke();
    x.strokeStyle = '#5a2a22'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(46, 39.5); x.quadraticCurveTo(50, 41.5, 54, 39); x.stroke();
  }

  function helmet(x, t, P) {
    const A = P.armor, tr = P.trim;
    const M = (x0, y0, x1, y1) => metal(x, x0, y0, x1, y1, A);
    switch (t) {
      case 0: if (!P.ranged) { // kotlíková přilba rolníka
        path(x, 'c.moveTo(33,26);c.quadraticCurveTo(34,11,48,11);c.quadraticCurveTo(62,11,63,26);c.closePath();'); fillOut(x, M(33, 11, 63, 26), 2.6);
        ell(x, 48, 25.5, 21, 4.2); fillOut(x, M(27, 22, 69, 30), 2.4);
        shine(x, 41, 16, 5, 2.4, -0.5, 0.65);
        break;
      }
      // slaměný klobouk + vlasy (lovec)
        path(x, 'c.moveTo(33,26);c.quadraticCurveTo(36,14,48,14);c.quadraticCurveTo(60,14,63,26);c.quadraticCurveTo(48,20,33,26);c.closePath();'); fillOut(x, '#6b3f1f', 2);
        ell(x, 48, 21, 23, 5.5); fillOut(x, lin(x, 25, 18, 71, 26, [[0, '#f4d98a'], [1, '#c89a3e']]), 2.4);
        path(x, 'c.moveTo(37,20);c.quadraticCurveTo(48,2,59,20);c.closePath();'); fillOut(x, lin(x, 37, 6, 59, 20, [[0, '#f8e0a0'], [1, '#c89a3e']]), 2.4);
        x.fillStyle = '#b5482f'; rr(x, 37.5, 16, 21, 3.2, 1.5); x.fill();
        x.strokeStyle = 'rgba(120,80,20,.5)'; x.lineWidth = 1; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(30 + i * 7, 20); x.lineTo(28 + i * 7, 24); x.stroke(); }
        break;
      case 1: // kotlíková přilba
        path(x, 'c.moveTo(32,26);c.quadraticCurveTo(33,10,48,10);c.quadraticCurveTo(63,10,64,26);c.closePath();'); fillOut(x, M(32, 10, 64, 26), 2.6);
        ell(x, 48, 25.5, 24, 4.6); fillOut(x, M(24, 22, 72, 30), 2.4);
        x.fillStyle = '#d8d0c0'; [38, 48, 58].forEach(rx => { ell(x, rx, 25.5, 1.2, 1.2); x.fill(); });
        shine(x, 41, 15, 5, 2.4, -0.5, 0.6);
        break;
      case 2: // kožená přilba / kapuce lovce
        if (P.ranged) {
          path(x, 'c.moveTo(31,36);c.quadraticCurveTo(29,10,48,10);c.quadraticCurveTo(67,10,65,36);c.quadraticCurveTo(63,22,48,21);c.quadraticCurveTo(33,22,31,36);c.closePath();');
          fillOut(x, cloth(x, 30, 10, 66, 36, shade(P.cloth, -0.1)), 2.6);
          path(x, 'c.moveTo(58,13);c.quadraticCurveTo(74,6,78,14);c.quadraticCurveTo(70,12,62,18);c.closePath();'); fillOut(x, cloth(x, 58, 6, 78, 18, shade(P.cloth, -0.1)), 2);
          x.strokeStyle = P.plume; x.lineWidth = 2.4; x.beginPath(); x.moveTo(40, 13); x.quadraticCurveTo(36, 4, 30, 2); x.stroke();
        } else {
          path(x, 'c.moveTo(32,28);c.quadraticCurveTo(32,9,48,9);c.quadraticCurveTo(64,9,64,28);c.lineTo(60,28);c.lineTo(60,22);c.lineTo(36,22);c.lineTo(36,28);c.closePath();'); fillOut(x, M(32, 9, 64, 28), 2.6);
          rr(x, 46.5, 22, 3, 12, 1.5); fillOut(x, M(46, 22, 50, 34), 1.6);
          shine(x, 40, 14, 5, 2.4, -0.5, 0.6);
        }
        break;
      case 3: case 7: { // velká přilba (templář s křížem), chochol
        rr(x, 31, 10, 34, 30, 9); fillOut(x, M(31, 10, 65, 40), 2.8);
        x.fillStyle = OUT; rr(x, 36, 24, 25, 3.6, 1.5); x.fill();
        x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 4; i++) { ell(x, 52 + i * 3, 32, 0.9, 0.9); x.fill(); }
        if (t === 7) { x.fillStyle = '#c62f3a'; rr(x, 46, 11, 4.4, 28, 1.5); x.fill(); rr(x, 36, 30, 24, 4.2, 1.5); x.fill(); }
        x.strokeStyle = tr; x.lineWidth = 2; rr(x, 32.5, 11.5, 31, 27, 8); x.stroke();
        shine(x, 38, 16, 4, 6, 0.2, 0.55);
        plume(x, 48, 10, P.plume, t === 7 ? 1.25 : 1);
        break; }
      case 4: // sallet s hledím
        path(x, 'c.moveTo(29,30);c.quadraticCurveTo(29,10,49,10);c.quadraticCurveTo(66,10,70,26);c.lineTo(77,31);c.lineTo(62,31);c.lineTo(60,26);c.lineTo(36,26);c.lineTo(36,31);c.closePath();'); fillOut(x, M(29, 10, 70, 31), 2.6);
        x.fillStyle = OUT; rr(x, 37, 21.5, 23, 3, 1.4); x.fill();
        x.strokeStyle = tr; x.lineWidth = 1.8; x.beginPath(); x.moveTo(34, 14); x.quadraticCurveTo(49, 8, 64, 16); x.stroke();
        shine(x, 41, 14, 6, 2.4, -0.3, 0.6);
        break;
      case 5: // okřídlená přilba
        path(x, 'c.moveTo(31,28);c.quadraticCurveTo(31,9,48,9);c.quadraticCurveTo(65,9,65,28);c.closePath();'); fillOut(x, M(31, 9, 65, 28), 2.6);
        x.strokeStyle = tr; x.lineWidth = 2.4; x.beginPath(); x.moveTo(32, 26); x.lineTo(64, 26); x.stroke();
        [[33, -1], [63, 1]].forEach(([wx, d]) => {
          path(x, `c.moveTo(${wx},20);c.quadraticCurveTo(${wx - 10 * d},6,${wx - 20 * d},2);c.quadraticCurveTo(${wx - 14 * d},10,${wx - 18 * d},12);c.quadraticCurveTo(${wx - 10 * d},14,${wx - 12 * d},18);c.quadraticCurveTo(${wx - 6 * d},20,${wx},25);c.closePath();`);
          fillOut(x, lin(x, wx - 20 * d, 2, wx, 25, [[0, '#ffffff'], [1, '#c8d0e0']]), 2.2);
        });
        if (P.gem) { ell(x, 48, 17, 3, 3.4); fillOut(x, rad(x, 48, 17, 0, 4, [[0, '#fff'], [0.4, P.gem], [1, shade(P.gem, -0.4)]], 47, 16), 1.4); }
        shine(x, 41, 14, 5, 2.2, -0.5, 0.55);
        break;
      case 6: // čarodějný klobouk / bojová přilba s chocholem
        if (P.ranged) {
          ell(x, 48, 20, 24, 5.5); fillOut(x, cloth(x, 24, 16, 72, 26, shade(P.cloth, -0.15)), 2.4);
          path(x, 'c.moveTo(35,20);c.quadraticCurveTo(42,4,60,-2);c.quadraticCurveTo(64,0,58,4);c.quadraticCurveTo(54,10,61,20);c.closePath();'); fillOut(x, cloth(x, 35, -2, 62, 20, P.cloth), 2.4);
          x.fillStyle = tr; rr(x, 36, 16.5, 25, 3.4, 1.5); x.fill();
          ell(x, 50, 12, 2.6, 2.6); fillOut(x, rad(x, 50, 12, 0, 3, [[0, '#fff'], [1, '#7fe0ff']]), 1.2);
        } else {
          rr(x, 31, 10, 34, 28, 10); fillOut(x, M(31, 10, 65, 38), 2.8);
          x.fillStyle = OUT; path(x, 'c.moveTo(37,24);c.lineTo(60,24);c.lineTo(58,28);c.lineTo(39,28);c.closePath();'); x.fill();
          x.strokeStyle = tr; x.lineWidth = 2.2; x.beginPath(); x.moveTo(48, 11); x.lineTo(48, 23); x.stroke();
          plume(x, 48, 9, P.plume, 1.35);
          shine(x, 38, 15, 4, 5, 0.2, 0.55);
        }
        break;
      case 8: { // ledová rohatá přilba
        const ice = '#bfeaff';
        path(x, 'c.moveTo(31,28);c.quadraticCurveTo(31,9,48,9);c.quadraticCurveTo(65,9,65,28);c.closePath();'); fillOut(x, metal(x, 31, 9, 65, 28, '#9ccfee'), 2.6);
        [[33, -1], [63, 1]].forEach(([hx, d]) => { path(x, `c.moveTo(${hx},20);c.quadraticCurveTo(${hx - 8 * d},6,${hx - 16 * d},-2);c.quadraticCurveTo(${hx - 6 * d},4,${hx + 4 * d},14);c.closePath();`); fillOut(x, lin(x, hx - 16 * d, -2, hx, 20, [[0, '#ffffff'], [1, ice]]), 2); });
        x.fillStyle = OUT; rr(x, 37, 22, 22, 3, 1.4); x.fill();
        glow(x, 48, 16, 10, '#9fe8ff', 0.4);
        shine(x, 41, 14, 5, 2.2, -0.5, 0.6);
        break; }
      case 9: { // ohnivá koruna nad přilbou
        path(x, 'c.moveTo(31,28);c.quadraticCurveTo(31,10,48,10);c.quadraticCurveTo(65,10,65,28);c.closePath();'); fillOut(x, metal(x, 31, 10, 65, 28, '#6e3a2e'), 2.6);
        x.fillStyle = OUT; rr(x, 37, 22, 22, 3, 1.4); x.fill();
        glow(x, 48, 8, 18, '#ff8a1f', 0.55);
        for (let i = 0; i < 5; i++) { const fx = 35 + i * 6.5, h = 10 + (i % 2) * 7; path(x, `c.moveTo(${fx - 4},14);c.quadraticCurveTo(${fx - 3},${14 - h},${fx},${12 - h});c.quadraticCurveTo(${fx + 2},${14 - h * 0.6},${fx + 4},14);c.closePath();`); fillOut(x, lin(x, fx, 12 - h, fx, 14, [[0, '#fff2a0'], [0.5, '#ffb02e'], [1, '#ff4b1f']]), 1.6); }
        break; }
      case 10: { // koruna bouří
        path(x, 'c.moveTo(31,28);c.quadraticCurveTo(31,11,48,11);c.quadraticCurveTo(65,11,65,28);c.closePath();'); fillOut(x, M(31, 11, 65, 28), 2.6);
        poly(x, [[31, 18], [32, 2], [39, 12], [48, -2], [57, 12], [64, 2], [65, 18]]); fillOut(x, metal(x, 31, -2, 65, 18, '#dfe9ff'), 2.4);
        ell(x, 48, 10, 3, 3.4); fillOut(x, rad(x, 48, 10, 0, 4, [[0, '#fff'], [0.4, '#5aa0ff'], [1, '#1f4fae']], 47, 9), 1.4);
        x.fillStyle = OUT; rr(x, 37, 22, 22, 3, 1.4); x.fill();
        x.strokeStyle = '#bfe0ff'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(70, 6); x.lineTo(66, 12); x.lineTo(70, 13); x.lineTo(66, 20); x.stroke();
        break; }
      case 11: { // dračí přilba
        path(x, 'c.moveTo(29,32);c.quadraticCurveTo(28,8,48,8);c.quadraticCurveTo(70,8,70,30);c.lineTo(78,34);c.lineTo(62,32);c.lineTo(60,24);c.lineTo(36,24);c.lineTo(36,32);c.closePath();'); fillOut(x, metal(x, 29, 8, 70, 32, '#b3262f'), 2.6);
        // šupiny
        x.strokeStyle = rgba('#5a0f16', 0.6); x.lineWidth = 1.2; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(38 + i * 5, 14 + (i % 2) * 3, 3, 0, Math.PI); x.stroke(); }
        [[34, -1], [62, 1]].forEach(([hx, d]) => { path(x, `c.moveTo(${hx},14);c.quadraticCurveTo(${hx - 14 * d},6,${hx - 18 * d},-4);c.quadraticCurveTo(${hx - 8 * d},2,${hx + 6 * d},10);c.closePath();`); fillOut(x, lin(x, hx - 18 * d, -4, hx, 14, [[0, '#fff2d8'], [1, '#c9a070']]), 2); });
        ell(x, 60, 20, 2.4, 2.4); x.fillStyle = '#ffd23f'; x.fill();
        glow(x, 60, 20, 6, '#ff8a1f', 0.6);
        break; }
    }
  }
  function plume(x, px, py, col, s = 1) {
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.22;
      x.save(); x.translate(px, py); x.rotate(a); x.scale(s, s);
      path(x, 'c.moveTo(0,0);c.quadraticCurveTo(-6,-10,-2,-22);c.quadraticCurveTo(4,-12,3,0);c.closePath();');
      fillOut(x, lin(x, 0, -22, 0, 0, [[0, shade(col, 0.4)], [1, shade(col, -0.3)]]), 1.4);
      x.restore();
    }
  }

  /* ruce + zbraně */
  function hands(x, P) {
    const w = P.w, skin = P.skinC, glove = P.tier >= 3 ? metal(x, 0, 0, 8, 8, P.armor) : shade(skin, -0.05);
    const fist = (fx, fy) => { ell(x, fx, fy, 4.4, 4); fillOut(x, P.tier >= 3 ? metal(x, fx - 4, fy - 4, fx + 4, fy + 4, P.armor) : skin, 2); };
    if (P.ranged) {
      if (w === 2) bow(x, P, fist);
      else if (w === 4) crossbow(x, P, fist);
      else staff(x, P, fist, w);
      return;
    }
    // zbraň v zadní ruce (vlevo nahoře), štít vpředu
    meleeWeapon(x, P, w, fist);
    if (P.tier >= 1 && P.tier <= 8 && w !== 7 && w !== 8) shield(x, P);
  }
  function meleeWeapon(x, P, w, fist) {
    x.save();
    const blade = w === 9 ? '#ffb23a' : w === 11 ? '#ff6a3d' : '#e9eef5';
    switch (w) {
      case 0: // vidle
        x.translate(26, 82); x.rotate(-0.2);
        rr(x, -2, -60, 4.4, 64, 2); fillOut(x, lin(x, -2, 0, 3, 0, [[0, '#a87444'], [1, '#5e3a1a']]), 2);
        rr(x, -9, -64, 18, 4, 1.5); fillOut(x, metal(x, -9, -64, 9, -60, '#9aa0ac'), 1.6);
        [-8, 0, 8].forEach(px => { path(x, `c.moveTo(${px - 1.6},-63);c.lineTo(${px - 1.2},-77);c.lineTo(${px},-81);c.lineTo(${px + 1.2},-77);c.lineTo(${px + 1.6},-63);c.closePath();`); fillOut(x, metal(x, px - 2, -81, px + 2, -63, '#b8bec8'), 1.4); });
        x.restore(); fist(26, 52); fist(31, 38); return;
      case 1: // kopí
        x.translate(28, 66); x.rotate(-0.25);
        rr(x, -2, -64, 4.4, 70, 2); fillOut(x, lin(x, -2, 0, 3, 0, [[0, '#a87444'], [1, '#5e3a1a']]), 2);
        path(x, 'c.moveTo(0,-80);c.lineTo(6,-64);c.lineTo(0,-60);c.lineTo(-6,-64);c.closePath();'); fillOut(x, metal(x, -6, -80, 6, -60, '#d8dee8'), 2);
        x.restore(); fist(26, 52); return;
      case 3: case 7: case 9: case 11: { // meč / obouruční / ohnivý / dračí
        const L0 = w === 7 || w === 11 ? 46 : 36;
        x.translate(25, 50); x.rotate(-0.55);
        if (w === 9 || w === 11) glow(x, 0, -L0 / 2 - 6, 16, w === 9 ? '#ff8a1f' : '#ff3d3d', 0.5);
        path(x, `c.moveTo(-3.6,-6);c.lineTo(-3.6,${-L0});c.lineTo(0,${-L0 - 7});c.lineTo(3.6,${-L0});c.lineTo(3.6,-6);c.closePath();`);
        fillOut(x, lin(x, -4, 0, 4, 0, [[0, shade(blade, 0.4)], [0.5, blade], [0.51, shade(blade, -0.2)], [1, shade(blade, -0.45)]]), 2.2);
        x.strokeStyle = rgba('#5a6070', 0.5); x.lineWidth = 1; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, -L0 + 2); x.stroke();
        rr(x, -10, -7, 20, 4.6, 2); fillOut(x, metal(x, -10, -7, 10, -2, P.tier >= 5 ? '#e8c04a' : '#9a8a70'), 1.8);
        rr(x, -2.4, -3, 4.8, 10, 2); fillOut(x, '#4a2d14', 1.6);
        ell(x, 0, 8.5, 3, 3); fillOut(x, P.gem ? P.gem : '#c9b080', 1.4);
        x.restore(); fist(25, 51); return; }
      case 5: // válečné kladivo
        x.translate(26, 52); x.rotate(-0.5);
        rr(x, -2.2, -40, 4.4, 46, 2); fillOut(x, lin(x, -2, 0, 3, 0, [[0, '#8a5a2b'], [1, '#4a2d14']]), 2);
        rr(x, -11, -50, 22, 14, 3); fillOut(x, metal(x, -11, -50, 11, -36, '#c9d1dc'), 2.4);
        x.fillStyle = P.trim; rr(x, -11, -44.5, 22, 3, 1); x.fill();
        x.restore(); fist(25, 52); return;
      case 8: // halapartna mrazu
        x.translate(28, 68); x.rotate(-0.2);
        rr(x, -2.2, -70, 4.4, 76, 2); fillOut(x, lin(x, -2, 0, 3, 0, [[0, '#6aa0c8'], [1, '#2f5a7a']]), 2);
        path(x, 'c.moveTo(2,-70);c.quadraticCurveTo(20,-66,18,-50);c.quadraticCurveTo(10,-58,2,-56);c.closePath();'); fillOut(x, lin(x, 2, -70, 18, -50, [[0, '#ffffff'], [1, '#7fd0ff']]), 2);
        path(x, 'c.moveTo(0,-86);c.lineTo(4,-70);c.lineTo(-4,-70);c.closePath();'); fillOut(x, '#e8f8ff', 1.8);
        glow(x, 8, -64, 14, '#9fe8ff', 0.5);
        x.restore(); fist(27, 54); fist(33, 40); return;
    }
    x.restore();
  }
  function shield(x, P) {
    x.save(); x.translate(64, 56);
    const big = P.tier >= 4;
    if (P.tier <= 2) { // kulatý dřevěný
      ell(x, 0, 0, 12, 13); fillOut(x, lin(x, -12, -13, 12, 13, [[0, '#b07a44'], [1, '#5e3a1a']]), 2.4);
      x.strokeStyle = rgba('#3a2010', 0.6); x.lineWidth = 1.2; [-5, 0, 5].forEach(sx => { x.beginPath(); x.moveTo(sx, -12); x.lineTo(sx, 12); x.stroke(); });
      ell(x, 0, 0, 4, 4); fillOut(x, metal(x, -4, -4, 4, 4, '#c9d1dc'), 1.6);
      x.strokeStyle = '#8a8f99'; x.lineWidth = 2.2; ell(x, 0, 0, 11, 12); x.stroke();
    } else { // erbovní štít
      const s = big ? 1.15 : 1;
      x.scale(s, s);
      path(x, 'c.moveTo(-12,-14);c.lineTo(12,-14);c.lineTo(12,0);c.quadraticCurveTo(10,12,0,17);c.quadraticCurveTo(-10,12,-12,0);c.closePath();');
      fillOut(x, metal(x, -12, -14, 12, 17, P.armor), 2.6);
      path(x, 'c.moveTo(-8.5,-10.5);c.lineTo(8.5,-10.5);c.lineTo(8.5,0);c.quadraticCurveTo(7,9,0,13);c.quadraticCurveTo(-7,9,-8.5,0);c.closePath();');
      fillOut(x, cloth(x, -9, -11, 9, 13, P.cloth), 1.4);
      emblem(x, 0, 0, P);
      x.strokeStyle = P.trim; x.lineWidth = 1.6; path(x, 'c.moveTo(-12,-14);c.lineTo(12,-14);c.lineTo(12,0);c.quadraticCurveTo(10,12,0,17);c.quadraticCurveTo(-10,12,-12,0);c.closePath();'); x.stroke();
      shine(x, -6, -8, 3, 5, 0.3, 0.45);
    }
    x.restore();
  }
  function bow(x, P, fist) {
    const elv = P.tier >= 7;
    x.save(); x.translate(70, 46);
    const g = lin(x, 0, -26, 0, 26, [[0, elv ? '#f4f0e0' : '#a87444'], [0.5, elv ? '#d8c07a' : '#7a4e26'], [1, elv ? '#f4f0e0' : '#a87444']]);
    path(x, 'c.moveTo(-2,-26);c.quadraticCurveTo(14,-14,8,0);c.quadraticCurveTo(14,14,-2,26);c.lineTo(0,26);c.quadraticCurveTo(17,14,11,0);c.quadraticCurveTo(17,-14,0,-26);c.closePath();');
    fillOut(x, g, 2);
    x.strokeStyle = '#efe6d0'; x.lineWidth = 1; x.beginPath(); x.moveTo(-1, -26); x.lineTo(-14, 0); x.lineTo(-1, 26); x.stroke();
    // šíp
    x.strokeStyle = OUT; x.lineWidth = 3.4; x.beginPath(); x.moveTo(-15, 0); x.lineTo(16, 0); x.stroke();
    x.strokeStyle = '#d8c7a0'; x.lineWidth = 1.8; x.stroke();
    poly(x, [[22, 0], [15, -3.4], [15, 3.4]]); fillOut(x, P.tier >= 7 ? '#fff6c8' : '#c9d1dc', 1.2);
    x.fillStyle = P.plume; poly(x, [[-15, 0], [-19, -4], [-12, -1]]); x.fill(); poly(x, [[-15, 0], [-19, 4], [-12, 1]]); x.fill();
    if (P.tier >= 7) glow(x, 18, 0, 10, '#fff6c8', 0.5);
    x.restore();
    fist(72, 46); fist(57, 46);
  }
  function crossbow(x, P, fist) {
    x.save(); x.translate(58, 50);
    rr(x, -6, -3.4, 30, 7, 3); fillOut(x, lin(x, 0, -4, 0, 4, [[0, '#a87444'], [1, '#5e3a1a']]), 2);
    path(x, 'c.moveTo(20,-16);c.quadraticCurveTo(28,0,20,16);c.lineTo(17,16);c.quadraticCurveTo(24,0,17,-16);c.closePath();');
    fillOut(x, metal(x, 17, -16, 28, 16, P.tier >= 10 ? '#cfe0ff' : '#8a929e'), 2);
    x.strokeStyle = '#efe6d0'; x.lineWidth = 1; x.beginPath(); x.moveTo(18, -16); x.lineTo(6, 0); x.lineTo(18, 16); x.stroke();
    rr(x, 4, -1.6, 22, 3.2, 1.2); fillOut(x, '#d8dee8', 1.2);
    x.restore(); fist(58, 54); fist(70, 50);
  }
  function staff(x, P, fist, w) {
    const orb = P.tier === 8 ? '#9fe8ff' : P.tier === 9 ? '#ff8a1f' : w === 10 ? '#7fc4ff' : '#b47bff';
    x.save(); x.translate(68, 84); x.rotate(0.12);
    rr(x, -2.4, -78, 4.8, 80, 2); fillOut(x, lin(x, -3, 0, 3, 0, [[0, '#8a5a3a'], [1, '#3e2414']]), 2);
    // hlavice
    path(x, 'c.moveTo(-7,-78);c.quadraticCurveTo(-10,-92,0,-96);c.quadraticCurveTo(10,-92,7,-78);c.closePath();');
    x.strokeStyle = OUT; x.lineWidth = 2; x.fillStyle = 'rgba(0,0,0,0)';
    glow(x, 0, -86, 20, orb, 0.65);
    ell(x, 0, -86, 7, 7); fillOut(x, rad(x, 0, -86, 0, 8, [[0, '#ffffff'], [0.35, orb], [1, shade(orb, -0.5)]], -2, -88), 1.8);
    x.strokeStyle = P.trim; x.lineWidth = 2.4; x.beginPath(); x.arc(0, -86, 9, 0.4, Math.PI - 0.4); x.stroke();
    if (w === 10) { x.strokeStyle = '#dff0ff'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(10, -98); x.lineTo(6, -90); x.lineTo(11, -89); x.lineTo(6, -80); x.stroke(); }
    x.restore();
    fist(68, 46); fist(64, 62);
  }

  /* =================================================================
     DÉMONI (100×100, otočeni doleva)
     ================================================================= */
  function demon(type, tint, size) {
    const key = 'd' + type + tint + size;
    if (cache.has(key)) return cache.get(key);
    const d = DEMONS[type];
    const c = mk(size, size), x = c.getContext('2d');
    x.scale(size / 100, size / 100); x.lineJoin = 'round'; x.lineCap = 'round';
    const col = tint || d.col;
    const body = (x0, y0, x1, y1) => rad(x, (x0 + x1) / 2 - 4, (y0 + y1) / 2 - 6, 2, Math.max(x1 - x0, y1 - y0) * 0.7, [[0, shade(col, 0.35)], [0.55, col], [1, shade(col, -0.45)]], (x0 + x1) / 2 - 8, y0 + 6);
    x.fillStyle = rad(x, 50, 92, 2, 34, [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]); ell(x, 50, 92, 34, 8); x.fill();

    if (d.fly) {
      // netopýří křídla s žilkami
      [[1, 64], [-1, 36]].forEach(([s, wx]) => {
        x.save(); x.translate(wx, 46); x.scale(s, 1);
        path(x, 'c.moveTo(0,0);c.quadraticCurveTo(14,-30,40,-26);c.lineTo(34,-12);c.quadraticCurveTo(30,-4,36,4);c.quadraticCurveTo(26,0,22,8);c.quadraticCurveTo(16,2,8,12);c.closePath();');
        fillOut(x, lin(x, 0, -26, 40, 12, [[0, shade(col, -0.1)], [1, shade(col, -0.55)]]), 2.4);
        x.strokeStyle = rgba(shade(col, -0.7), 0.7); x.lineWidth = 1.4;
        [[34, -12], [22, 8], [36, 4]].forEach(([a, b]) => { x.beginPath(); x.moveTo(2, 0); x.quadraticCurveTo(a * 0.5, b * 0.5 - 8, a, b); x.stroke(); });
        x.restore();
      });
    }
    // ocas
    if (!d.fly) {
      path(x, 'c.moveTo(68,70);c.quadraticCurveTo(90,72,90,56);c.quadraticCurveTo(92,48,86,46);');
      x.strokeStyle = OUT; x.lineWidth = 6; x.stroke(); x.strokeStyle = shade(col, -0.2); x.lineWidth = 3.4; x.stroke();
      poly(x, [[86, 40], [93, 46], [84, 50]]); fillOut(x, shade(col, -0.3), 1.8);
    }
    // nohy s drápy
    if (!d.fly) {
      [[34, 68], [56, 68]].forEach(([lx, ly], i) => {
        path(x, `c.moveTo(${lx},${ly});c.quadraticCurveTo(${lx - 6},${ly + 14},${lx - 2},${ly + 20});c.lineTo(${lx + 12},${ly + 20});c.quadraticCurveTo(${lx + 10},${ly + 10},${lx + 12},${ly});c.closePath();`);
        fillOut(x, body(lx - 6, ly, lx + 12, ly + 20), 2.4);
        x.fillStyle = '#f1e3c8'; [0, 4, 8].forEach(k => { poly(x, [[lx - 4 + k, ly + 20], [lx - 6 + k, ly + 24], [lx - 1 + k, ly + 21]]); x.fill(); });
      });
    }
    const big = type === 'brute' || type === 'boss';
    const bw = big ? 34 : type === 'runner' ? 23 : type === 'shield' ? 28 : 27;
    // tělo
    if (type === 'shaman') {
      path(x, 'c.moveTo(30,44);c.quadraticCurveTo(50,36,70,44);c.lineTo(76,88);c.quadraticCurveTo(50,94,24,88);c.closePath();');
      fillOut(x, lin(x, 24, 40, 76, 92, [[0, '#3d6b4a'], [1, '#1a3324']]), 2.6);
      x.strokeStyle = '#c9a24a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(26, 86); x.quadraticCurveTo(50, 92, 74, 86); x.stroke();
      x.fillStyle = '#e8dcc0'; [[38, 60], [50, 62], [62, 60]].forEach(([a, b]) => { ell(x, a, b, 3, 3.4); x.fill(); x.stroke(); });
    } else {
      ell(x, 50, 58, bw, 27); fillOut(x, body(50 - bw, 31, 50 + bw, 85), 3);
      // břišní pláty
      x.fillStyle = rgba(shade(col, 0.45), 0.7);
      for (let i = 0; i < 3; i++) { rr(x, 50 - bw * 0.42, 54 + i * 8, bw * 0.84, 6.4, 3); x.fill(); }
      // svaly
      x.strokeStyle = rgba(shade(col, -0.65), 0.55); x.lineWidth = 1.6;
      x.beginPath(); x.arc(50 - bw * 0.45, 46, bw * 0.4, 0.2, 1.6); x.stroke(); x.beginPath(); x.arc(50 + bw * 0.45, 46, bw * 0.4, 1.5, 2.9); x.stroke();
      // trny na zádech
      x.fillStyle = '#2a1018';
      for (let i = 0; i < 4; i++) { const sx = 60 + i * 5, sy = 38 + i * 6; poly(x, [[sx, sy], [sx + 9, sy - 4], [sx + 3, sy + 5]]); x.fill(); }
    }
    // paže s drápy
    const armL = (ax, ay, tx, ty) => {
      x.strokeStyle = OUT; x.lineWidth = big ? 13 : 10; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + tx) / 2 - 6, (ay + ty) / 2 + 6, tx, ty); x.stroke();
      x.strokeStyle = shade(col, -0.1); x.lineWidth = big ? 8.5 : 6; x.stroke();
      ell(x, tx, ty, big ? 7 : 5.4, big ? 6 : 4.6); fillOut(x, shade(col, 0.05), 2.2);
      x.fillStyle = '#f1e3c8'; [[-6, -3], [-7, 1], [-5, 5]].forEach(([a, b]) => { poly(x, [[tx + a, ty + b], [tx + a - 5, ty + b + 1], [tx + a + 1, ty + b + 2]]); x.fill(); });
    };
    if (type !== 'shaman') armL(36, 50, 18, 64);
    // rohy
    const horn = (hx, hy, s, len) => {
      x.save(); x.translate(hx, hy); x.scale(s, 1);
      path(x, `c.moveTo(-5,4);c.quadraticCurveTo(-14,${-len * 0.4},-8,${-len});c.quadraticCurveTo(-2,${-len * 0.45},6,0);c.closePath();`);
      fillOut(x, lin(x, -8, -len, 0, 4, [[0, '#fff8e8'], [0.6, '#d8c4a0'], [1, '#8a7050']]), 2.4);
      x.strokeStyle = rgba('#6a5030', 0.6); x.lineWidth = 1.1; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(-9 + i, -len * i / 5); x.lineTo(-2 + i * 0.6, -len * i / 5 + 2); x.stroke(); }
      x.restore();
    };
    const hornLen = big ? 22 : 16;
    horn(37, 28, 1, hornLen); horn(63, 28, -1, hornLen);
    // hlava
    const hr = big ? 21 : 19;
    ell(x, 48, 36, hr + 2, hr); fillOut(x, body(26, 16, 70, 56), 3);
    // uši
    if (type === 'imp' || type === 'runner' || type === 'flyer') {
      [[25, 34, -1], [71, 34, 1]].forEach(([ex, ey, s]) => { poly(x, [[ex, ey - 4], [ex + 12 * s, ey - 12], [ex + 2 * s, ey + 5]]); fillOut(x, shade(col, -0.1), 2); });
    }
    // kápě šamana
    if (type === 'shaman') {
      path(x, 'c.moveTo(25,44);c.quadraticCurveTo(24,12,48,12);c.quadraticCurveTo(72,12,71,44);c.quadraticCurveTo(66,28,48,27);c.quadraticCurveTo(30,28,25,44);c.closePath();');
      fillOut(x, lin(x, 24, 12, 72, 44, [[0, '#4d8a5e'], [1, '#1a3324']]), 2.4);
    }
    // oči – svítí
    const eyeCol = type === 'shaman' ? '#7dffb0' : type === 'flyer' ? '#ff6af0' : '#ffe14a';
    [[39, 36, -0.35], [55, 36, 0.35]].forEach(([ex, ey, rot]) => {
      glow(x, ex, ey, 10, eyeCol, 0.55);
      ell(x, ex, ey, 6, 4.6, rot); fillOut(x, rad(x, ex, ey, 0, 6, [[0, '#ffffff'], [0.5, eyeCol], [1, shade(eyeCol, -0.4)]]), 1.8);
      ell(x, ex - 1.4, ey + 0.4, 1.6, 3.2); x.fillStyle = '#1a0608'; x.fill();
    });
    // zlé obočí
    x.strokeStyle = OUT; x.lineWidth = 3.4; x.beginPath(); x.moveTo(30, 28); x.lineTo(44, 33); x.moveTo(64, 28); x.lineTo(50, 33); x.stroke();
    // tlama
    path(x, 'c.moveTo(36,46);c.quadraticCurveTo(46,56,60,46);c.quadraticCurveTo(48,50,36,46);c.closePath();');
    fillOut(x, '#3a0a12', 2.2);
    x.fillStyle = '#ffffff'; [[39, 47], [44, 49], [50, 49], [55, 47]].forEach(([a, b], i) => { poly(x, [[a, b], [a + 3, b], [a + 1.5, b + (i % 3 ? 4 : 6)]]); x.fill(); });
    // výbava
    if (type === 'brute' || type === 'boss') {
      // obří kyj s hroty
      x.save(); x.translate(18, 64); x.rotate(-0.5);
      rr(x, -3.6, -46, 7.2, 50, 3); fillOut(x, lin(x, -4, 0, 4, 0, [[0, '#9a6a3a'], [1, '#4a2d14']]), 2.4);
      ell(x, 0, -48, 11, 14); fillOut(x, lin(x, -11, -62, 11, -34, [[0, '#8a5a2b'], [1, '#3e2410']]), 2.4);
      x.fillStyle = '#d8d8e0'; for (let i = 0; i < 6; i++) { const a = i * 1.05; poly(x, [[Math.cos(a) * 10, -48 + Math.sin(a) * 13], [Math.cos(a) * 17, -48 + Math.sin(a) * 19], [Math.cos(a + 0.3) * 10, -48 + Math.sin(a + 0.3) * 13]]); x.fill(); x.lineWidth = 1.2; x.stroke(); }
      x.restore();
      armL(36, 50, 18, 64);
    }
    if (type === 'shaman') {
      x.save(); x.translate(20, 88);
      rr(x, -2.4, -70, 4.8, 72, 2); fillOut(x, lin(x, -3, 0, 3, 0, [[0, '#6a4a2a'], [1, '#2e1c0c']]), 2);
      glow(x, 0, -76, 18, '#7dffb0', 0.6);
      ell(x, 0, -76, 8, 8.5); fillOut(x, rad(x, -2, -78, 0, 9, [[0, '#ffffff'], [1, '#c8c0a8']]), 2);
      x.fillStyle = '#1a1010'; ell(x, -3, -77, 2, 2.4); x.fill(); ell(x, 3, -77, 2, 2.4); x.fill();
      x.restore();
      armL(34, 52, 22, 58);
    }
    if (type === 'shield') {
      // věžový štít s hroty
      path(x, 'c.moveTo(6,34);c.lineTo(30,30);c.lineTo(32,80);c.lineTo(18,92);c.lineTo(4,82);c.closePath();');
      fillOut(x, metal(x, 4, 30, 32, 92, '#7d8494'), 3);
      x.strokeStyle = '#3a3e48'; x.lineWidth = 2; x.beginPath(); x.moveTo(18, 34); x.lineTo(18, 88); x.stroke();
      ell(x, 18, 60, 6, 8); fillOut(x, rad(x, 18, 60, 0, 8, [[0, '#ff8a6a'], [1, '#8a1a14']]), 2);
      x.fillStyle = '#d8dce6'; [[6, 34], [30, 30], [4, 82]].forEach(([a, b]) => { poly(x, [[a - 3, b], [a + 3, b], [a, b - 8]]); x.fill(); x.lineWidth = 1.2; x.stroke(); });
      shine(x, 12, 42, 3, 8, 0.1, 0.4);
      // helma
      path(x, 'c.moveTo(28,30);c.quadraticCurveTo(30,12,48,12);c.quadraticCurveTo(66,12,68,30);c.quadraticCurveTo(48,24,28,30);c.closePath();'); fillOut(x, metal(x, 28, 12, 68, 30, '#6d7484'), 2.4);
    }
    if (type === 'boss') {
      // koruna, náramky, plášť lemovaný ohněm
      poly(x, [[30, 20], [32, 2], [39, 12], [48, -2], [57, 12], [64, 2], [66, 20]]); fillOut(x, metal(x, 30, -2, 66, 20, '#4a4a58'), 2.6);
      [[39, 12], [48, 4], [57, 12]].forEach(([a, b]) => { glow(x, a, b + 4, 6, '#ff3d3d', 0.6); ell(x, a, b + 5, 2.4, 2.8); fillOut(x, '#ff3d3d', 1.2); });
      // rozžhavené runy na hrudi
      x.strokeStyle = '#ff8a3a'; x.lineWidth = 2; x.globalAlpha = 0.9;
      x.beginPath(); x.moveTo(44, 62); x.lineTo(50, 56); x.lineTo(56, 62); x.moveTo(50, 56); x.lineTo(50, 72); x.moveTo(42, 70); x.lineTo(58, 70); x.stroke(); x.globalAlpha = 1;
      glow(x, 50, 64, 16, '#ff5a1f', 0.4);
    }
    // přední paže
    if (type === 'imp' || type === 'runner' || type === 'flyer') armL(62, 52, 78, 62);
    cache.set(key, c);
    return c;
  }

  /* =================================================================
     HRADBA – kamenná zeď s cimbuřím, mechem, pochodněmi a praporci
     ================================================================= */
  function wall(skinId, w, h) {
    const key = 'w' + skinId + w + h;
    if (cache.has(key)) return cache.get(key);
    const sk = WALL_SKINS.find(s => s.id === skinId) || WALL_SKINS[0];
    const pad = 30;
    const c = mk(w + pad * 2, h + 60), x = c.getContext('2d');
    x.translate(pad, 40);
    const rng = mulberry(w * 7 + h);
    // stín zdi
    x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(w - 4, 8, 22, h - 8);
    // tělo zdi
    x.fillStyle = lin(x, 0, 0, w, 0, [[0, shade(sk.a, 0.1)], [0.7, sk.a], [1, shade(sk.b, -0.2)]]); x.fillRect(0, 0, w, h);
    const bh = 22, bw = 26;
    for (let row = 0; row * bh < h; row++) {
      for (let col = -1; col * bw < w + bw; col++) {
        const ox = col * bw + (row % 2 ? bw / 2 : 0), oy = row * bh;
        const v = (rng() - 0.5) * 0.16;
        rr(x, ox + 1.5, oy + 1.5, bw - 3, bh - 3, 4);
        x.fillStyle = lin(x, ox, oy, ox, oy + bh, [[0, shade(sk.a, 0.12 + v)], [1, shade(sk.a, -0.12 + v)]]); x.fill();
        x.strokeStyle = rgba(shade(sk.b, -0.5), 0.7); x.lineWidth = 1.6; x.stroke();
        x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(ox + 4, oy + 3, bw - 10, 2);
        if (rng() < 0.12) { x.strokeStyle = rgba(shade(sk.b, -0.6), 0.6); x.lineWidth = 1; x.beginPath(); x.moveTo(ox + 6, oy + 4); x.lineTo(ox + 10, oy + 10); x.lineTo(ox + 8, oy + 16); x.stroke(); }
      }
    }
    // mech
    for (let i = 0; i < 9; i++) { const mx = rng() * w, my = h * 0.5 + rng() * h * 0.5; x.fillStyle = rgba('#4f8a35', 0.55); ell(x, mx, my, 4 + rng() * 6, 2 + rng() * 3); x.fill(); }
    // tmavší pata a horní římsa
    x.fillStyle = lin(x, 0, h - 30, 0, h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.35)']]); x.fillRect(0, h - 30, w, 30);
    rr(x, -6, -6, w + 12, 14, 4); fillOut(x, lin(x, 0, -6, 0, 8, [[0, shade(sk.a, 0.25)], [1, shade(sk.a, -0.15)]]), 2.4);
    // cimbuří
    for (let i = 0; i < 2; i++) {
      const mx = -6 + i * (w / 2 + 3);
      rr(x, mx, -30, w / 2 - 3, 26, 3); fillOut(x, lin(x, mx, -30, mx, -4, [[0, shade(sk.a, 0.2)], [1, shade(sk.a, -0.1)]]), 2.4);
    }
    x.strokeStyle = OUT; x.lineWidth = 3; x.strokeRect(0, 0, w, h);
    cache.set(key, c);
    c._pad = pad; c._top = 40;
    return c;
  }
  /* pochodeň (animovaný plamen se kreslí ve hře) */
  function torch(ctx, x0, y0, t) {
    ctx.save(); ctx.translate(x0, y0);
    rr(ctx, -3, 0, 6, 18, 2); fillOut(ctx, lin(ctx, -3, 0, 3, 0, [[0, '#8a5a2b'], [1, '#3e2410']]), 1.8);
    rr(ctx, -5, -2, 10, 6, 2); fillOut(ctx, '#5a5a66', 1.6);
    const f = Math.sin(t * 14) * 1.5 + Math.sin(t * 9.3) * 1;
    glow(ctx, 0, -10, 30, '#ffa040', 0.45);
    path(ctx, `c.moveTo(-6,-2);c.quadraticCurveTo(-8,${-14 + f},0,${-24 + f});c.quadraticCurveTo(8,${-14 - f},6,-2);c.closePath();`);
    ctx.fillStyle = lin(ctx, 0, -24, 0, 0, [[0, '#fff3b0'], [0.45, '#ffb02e'], [1, '#ff4b1f']]); ctx.fill();
    ctx.restore();
  }
  function banner(ctx, x0, y0, t, col, emblemCol) {
    ctx.save(); ctx.translate(x0, y0);
    ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64); ctx.stroke();
    ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 2; ctx.stroke();
    ell(ctx, 0, -66, 3.4, 3.4); fillOut(ctx, '#e8c04a', 1.4);
    const wv = k => Math.sin(t * 3 + k) * 3;
    path(ctx, `c.moveTo(0,-60);c.quadraticCurveTo(12,${-62 + wv(0)},26,${-58 + wv(1)});c.lineTo(${26 + wv(2) * 0.4},-26);c.lineTo(13,${-32 + wv(3)});c.lineTo(0,-26);c.closePath();`);
    fillOut(ctx, lin(ctx, 0, -60, 26, -26, [[0, shade(col, 0.25)], [1, shade(col, -0.35)]]), 2.2);
    ctx.fillStyle = emblemCol; ell(ctx, 12, -44, 5, 5); ctx.fill();
    ctx.restore();
  }

  /* =================================================================
     KRAJINA – malované vrstvy s mlhou, světlem a hradem v dálce
     ================================================================= */
  function background(worldIdx, w, h) {
    const key = 'bg' + worldIdx + w + h + (S ? S.settings.quality : '');
    if (cache.has(key)) return cache.get(key);
    const Wd = WORLDS[worldIdx];
    const c = mk(w, h), x = c.getContext('2d');
    const rng = mulberry(worldIdx * 99 + 7);
    const hz = h * 0.42;            // horizont
    const dark = worldIdx >= 5;
    // nebe
    x.fillStyle = lin(x, 0, 0, 0, hz + 40, [[0, shade(Wd.sky[0], -0.15)], [0.55, Wd.sky[0]], [1, Wd.sky[1]]]); x.fillRect(0, 0, w, hz + 60);
    // slunce / měsíc se září
    const sx = w * 0.78, sy = h * 0.14;
    x.fillStyle = rad(x, sx, sy, 0, 260, [[0, rgba(dark ? '#ffd0e0' : '#fff6d0', dark ? 0.35 : 0.7)], [1, rgba('#ffffff', 0)]]); x.fillRect(0, 0, w, hz + 60);
    ell(x, sx, sy, 34, 34); x.fillStyle = dark ? '#f4e8ff' : '#fff8dc'; x.fill();
    // paprsky
    if (!dark) { x.save(); x.globalAlpha = 0.08; x.fillStyle = '#ffffff'; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(sx, sy); const a = 1.9 + i * 0.22; x.lineTo(sx + Math.cos(a) * 900, sy + Math.sin(a) * 900); x.lineTo(sx + Math.cos(a + 0.07) * 900, sy + Math.sin(a + 0.07) * 900); x.closePath(); x.fill(); } x.restore(); }
    // hvězdy v tmavých světech
    if (dark) for (let i = 0; i < 90; i++) { x.fillStyle = rgba('#ffffff', 0.3 + rng() * 0.6); x.fillRect(rng() * w, rng() * hz * 0.8, 1.6, 1.6); }
    // mraky
    for (let i = 0; i < 6; i++) cloud(x, rng() * w, 30 + rng() * hz * 0.45, 0.6 + rng() * 0.8, dark ? rgba(shade(Wd.sky[1], -0.2), 0.5) : 'rgba(255,255,255,.85)', rng);
    // horské vrstvy (vzdušná perspektiva)
    for (let layer = 0; layer < 4; layer++) {
      const base = hz - 70 + layer * 26;
      const col = mix(shade(Wd.ground[1], -0.25 + layer * 0.05), Wd.sky[1], 0.65 - layer * 0.18);
      x.fillStyle = col; x.beginPath(); x.moveTo(0, hz + 80);
      let px = 0;
      while (px <= w + 40) { const peak = base - (layer < 2 ? 60 + rng() * 90 : 20 + rng() * 40); x.lineTo(px, peak); px += 60 + rng() * 90; x.lineTo(px, base - rng() * 20); px += 30 + rng() * 40; }
      x.lineTo(w, hz + 80); x.closePath(); x.fill();
      if (layer === 0 && (worldIdx === 3 || worldIdx === 1)) { x.save(); x.clip(); x.fillStyle = 'rgba(255,255,255,.65)'; x.fillRect(0, 0, w, base - 90); x.restore(); }
      if (layer === 1) castleSilhouette(x, w * (0.62 + rng() * 0.2), base - 30, mix(col, '#000000', 0.18), dark);
    }
    // mlha nad horizontem
    x.fillStyle = lin(x, 0, hz - 30, 0, hz + 40, [[0, rgba(Wd.sky[1], 0)], [1, rgba(Wd.sky[1], 0.65)]]); x.fillRect(0, hz - 30, w, 70);
    // země
    x.fillStyle = lin(x, 0, hz + 10, 0, h, [[0, shade(Wd.ground[0], 0.08)], [0.5, Wd.ground[0]], [1, shade(Wd.ground[1], -0.2)]]);
    x.fillRect(0, hz + 10, w, h - hz);
    // textura trávy / písku
    for (let i = 0; i < (S && S.settings.quality === 'low' ? 500 : 1600); i++) {
      const gx = rng() * w, gy = hz + 14 + Math.pow(rng(), 0.8) * (h - hz);
      const dk = rng() < 0.5;
      x.fillStyle = rgba(dk ? shade(Wd.ground[1], -0.3) : shade(Wd.ground[0], 0.3), 0.16 + rng() * 0.2);
      if (worldIdx === 2 || worldIdx === 3) { x.fillRect(gx, gy, 2 + rng() * 4, 1.4); }
      else { x.fillRect(gx, gy, 1.4, 3 + rng() * 5); }
    }
    // cesta démonů (vpravo, rozšiřuje se k nám)
    x.save(); x.globalAlpha = 0.28; x.fillStyle = shade(Wd.ground[1], -0.35);
    path(x, `c.moveTo(${w * 0.46},${h});c.quadraticCurveTo(${w * 0.6},${hz + 120},${w},${hz + 40});c.lineTo(${w},${h});c.closePath();`); x.fill(); x.restore();
    // dekorace (vzdálené menší)
    const decoN = 14;
    const items = [];
    for (let i = 0; i < decoN; i++) items.push({ x: w * 0.47 + rng() * w * 0.55, y: hz + 4 + rng() * 34, s: 0.45 + rng() * 0.35 });
    for (let i = 0; i < 5; i++) items.push({ x: w * 0.55 + rng() * w * 0.45, y: h * 0.86 + rng() * 40, s: 0.9 + rng() * 0.4 });
    items.sort((a, b) => a.y - b.y).forEach(it => decor(x, Wd.deco, it.x, it.y, it.s, rng));
    // vinětace
    x.fillStyle = rad(x, w / 2, h / 2, h * 0.3, w * 0.75, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.38)']]); x.fillRect(0, 0, w, h);
    cache.set(key, c);
    return c;
  }
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round((pa >> 16) * (1 - t) + (pb >> 16) * t), g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t), bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  function cloud(x, cx, cy, s, col, rng) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = col;
    for (let i = 0; i < 6; i++) { ell(x, -50 + i * 20 + rng() * 10, (i % 2) * -10 - rng() * 8, 26 + rng() * 14, 16 + rng() * 10); x.fill(); }
    x.fillStyle = 'rgba(0,0,0,.05)'; ell(x, 0, 12, 70, 8); x.fill();
    x.restore();
  }
  function castleSilhouette(x, cx, by, col, dark) {
    x.save(); x.fillStyle = col;
    const tw = (tx, th, tw0) => { x.fillRect(tx, by - th, tw0, th); for (let i = 0; i < tw0 / 6; i++) if (i % 2 === 0) x.fillRect(tx + i * 6, by - th - 6, 5, 6); };
    tw(cx - 70, 50, 26); tw(cx - 40, 80, 34); tw(cx, 60, 30); tw(cx + 34, 40, 40);
    poly(x, [[cx - 42, by - 80], [cx - 23, by - 112], [cx - 4, by - 80]]); x.fill();
    x.fillRect(cx - 70, by - 22, 150, 22);
    x.fillStyle = rgba('#ffd27a', dark ? 0.85 : 0.5); [[cx - 30, by - 60], [cx - 20, by - 60], [cx + 10, by - 40], [cx + 48, by - 26]].forEach(([a, b]) => x.fillRect(a, b, 3, 5));
    x.restore();
  }
  function decor(x, type, px, py, s, rng) {
    x.save(); x.translate(px, py); x.scale(s, s); x.lineWidth = 2.4; x.strokeStyle = 'rgba(31,19,32,.75)';
    // stín
    x.fillStyle = 'rgba(0,0,0,.18)'; ell(x, 8, 4, 30, 6); x.fill();
    switch (type) {
      case 'tree': {
        rr(x, -5, -26, 10, 30, 3); fillOut(x, lin(x, -5, 0, 5, 0, [[0, '#8a5a32'], [1, '#4a2d18']]), 2);
        [[0, -62, 26], [-18, -44, 20], [18, -44, 20], [0, -38, 22]].forEach(([a, b, r]) => { ell(x, a, b, r, r * 0.9); fillOut(x, rad(x, a - r * 0.3, b - r * 0.3, 2, r * 1.2, [[0, '#7fd05a'], [0.6, '#3f9a45'], [1, '#246a32']]), 2.2); });
        break; }
      case 'pine': {
        rr(x, -4, -14, 8, 18, 2); fillOut(x, '#5a3a22', 2);
        for (let i = 0; i < 3; i++) { poly(x, [[0, -80 + i * 18], [22 - i * -4, -30 + i * 10], [-22 - i * 4, -30 + i * 10]]); fillOut(x, lin(x, -22, 0, 22, 0, [[0, '#4f8f6a'], [1, '#24553a']]), 2); x.fillStyle = 'rgba(255,255,255,.85)'; poly(x, [[0, -80 + i * 18], [10, -58 + i * 14], [-10, -58 + i * 14]]); x.fill(); }
        break; }
      case 'rock': {
        poly(x, [[-34, 4], [-24, -26], [0, -40], [22, -30], [34, 4]]); fillOut(x, lin(x, -30, -40, 30, 4, [[0, '#b8bcc6'], [1, '#5e6270']]), 2.4);
        x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, -40); x.lineTo(-4, 2); x.stroke();
        x.fillStyle = rgba('#5aa040', 0.7); ell(x, -10, -2, 12, 4); x.fill();
        break; }
      case 'cactus': {
        [[0, -56, 16, 60], [-22, -36, 11, 26], [18, -42, 11, 28]].forEach(([a, b, ww, hh]) => { rr(x, a - ww / 2, b, ww, hh, ww / 2); fillOut(x, lin(x, a - ww / 2, 0, a + ww / 2, 0, [[0, '#7fcf6a'], [1, '#2f7a3a']]), 2.2); });
        x.strokeStyle = 'rgba(20,60,20,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -54); x.lineTo(0, 2); x.stroke();
        break; }
      case 'reed': {
        for (let i = -3; i <= 3; i++) { x.strokeStyle = '#3f5a2a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(i * 5, 2); x.quadraticCurveTo(i * 8, -24, i * 10, -48 - (i % 2) * 8); x.stroke(); if (i % 2) { ell(x, i * 10, -50 - (i % 2) * 8, 3, 8); fillOut(x, '#6b4a2a', 1.4); } }
        break; }
      case 'crystal': {
        [[0, -64, 14], [-16, -40, 9], [14, -44, 10]].forEach(([a, b, r]) => { poly(x, [[a, b], [a + r, b + r * 3], [a, b + r * 4.4], [a - r, b + r * 3]]); fillOut(x, lin(x, a - r, b, a + r, b + r * 4, [[0, '#f0e0ff'], [0.4, '#b28cff'], [1, '#5b3fae']]), 2); glow(x, a, b + r * 2, r * 2.4, '#c8a8ff', 0.35); });
        break; }
      case 'ruin': {
        rr(x, -14, -70, 28, 74, 2); fillOut(x, lin(x, -14, 0, 14, 0, [[0, '#b8b8a8'], [1, '#6e6e62']]), 2.2);
        x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 5; i++) x.fillRect(-14, -66 + i * 14, 28, 2);
        poly(x, [[-20, -74], [20, -74], [14, -80], [-6, -84]]); fillOut(x, '#9a9a8a', 2);
        x.fillStyle = rgba('#4a7a35', 0.7); ell(x, 6, -20, 8, 14); x.fill();
        break; }
      case 'lava': {
        ell(x, 0, 0, 40, 10); fillOut(x, rad(x, 0, 0, 2, 40, [[0, '#fff2a0'], [0.4, '#ff8a1f'], [1, '#a82a12']]), 2.4);
        glow(x, 0, -4, 40, '#ff6a1f', 0.4);
        break; }
      case 'spike': {
        for (let i = -2; i <= 2; i++) { poly(x, [[i * 12 - 7, 4], [i * 12, -36 - (2 - Math.abs(i)) * 10], [i * 12 + 7, 4]]); fillOut(x, lin(x, i * 12 - 7, -40, i * 12 + 7, 4, [[0, '#8a6aa0'], [1, '#3d2b47']]), 2); }
        glow(x, 0, -10, 26, '#c06aff', 0.25);
        break; }
      case 'skull': {
        ell(x, 0, -14, 18, 16); fillOut(x, rad(x, -4, -18, 2, 20, [[0, '#fff8ea'], [1, '#bca88a']]), 2.4);
        rr(x, -9, -4, 18, 10, 3); fillOut(x, '#d8c8a8', 2);
        x.fillStyle = '#2b0d0c'; ell(x, -7, -15, 5, 6); x.fill(); ell(x, 7, -15, 5, 6); x.fill();
        glow(x, -7, -15, 8, '#ff3d1f', 0.5); glow(x, 7, -15, 8, '#ff3d1f', 0.5);
        break; }
    }
    x.restore();
  }

  /* =================================================================
     BOJIŠTĚ – celé shora/šikmo (jeden pohled pro všechno)
     zones: {wallX, wallW, top, bot, fieldX, boardL, boardR}
     ================================================================= */
  function battlefield(worldIdx, w, h, Z) {
    const key = 'bf' + worldIdx + w + h + (S ? S.settings.quality : '');
    if (cache.has(key)) return cache.get(key);
    const Wd = WORLDS[worldIdx];
    const c = mk(w, h), x = c.getContext('2d');
    const rng = mulberry(worldIdx * 131 + 3);
    const g0 = Wd.ground[0], g1 = Wd.ground[1];
    // základ země (světlo zleva shora)
    x.fillStyle = lin(x, 0, 0, w, h, [[0, shade(g0, 0.12)], [0.5, g0], [1, shade(g1, -0.1)]]); x.fillRect(0, 0, w, h);
    // velké skvrny barvy
    for (let i = 0; i < 26; i++) { const r = 60 + rng() * 140; x.fillStyle = rgba(rng() < 0.5 ? shade(g0, 0.18) : shade(g1, -0.12), 0.22); ell(x, rng() * w, rng() * h, r, r * 0.6); x.fill(); }
    // jemná textura
    const lowQ = S && S.settings.quality === 'low';
    for (let i = 0; i < (lowQ ? 900 : 3200); i++) {
      const gx = rng() * w, gy = rng() * h;
      x.fillStyle = rgba(rng() < 0.5 ? shade(g1, -0.35) : shade(g0, 0.35), 0.18 + rng() * 0.18);
      if (worldIdx === 2 || worldIdx === 3) x.fillRect(gx, gy, 2 + rng() * 5, 1.2);
      else { x.save(); x.translate(gx, gy); x.rotate(-0.3 + rng() * 0.6); x.fillRect(0, 0, 1.4, 3 + rng() * 5); x.restore(); }
    }
    // pole démonů: udusaná cesta zprava k hradbě
    const fx0 = Z.fieldX - 10;
    x.save();
    x.beginPath(); x.moveTo(fx0, Z.top - 10);
    for (let px = fx0; px <= w + 20; px += 40) x.lineTo(px, Z.top - 20 + Math.sin(px * 0.03) * 10 + rng() * 8);
    for (let px = w + 20; px >= fx0; px -= 40) x.lineTo(px, Z.bot + 30 + Math.sin(px * 0.025 + 1) * 12 + rng() * 8);
    x.closePath();
    const road = worldIdx === 3 ? '#cfe2f2' : worldIdx >= 7 ? shade(g1, -0.25) : mix(g1, '#8a6a42', 0.55);
    x.fillStyle = lin(x, fx0, 0, w, 0, [[0, rgba(road, 0.9)], [1, rgba(road, 0.75)]]); x.fill();
    x.clip();
    for (let i = 0; i < (lowQ ? 200 : 700); i++) { x.fillStyle = rgba(rng() < 0.5 ? shade(road, -0.35) : shade(road, 0.3), 0.25); ell(x, fx0 + rng() * (w - fx0), Z.top + rng() * (Z.bot - Z.top), 1 + rng() * 3, 0.8 + rng() * 2); x.fill(); }
    // stopy kopyt / drápů
    x.strokeStyle = rgba(shade(road, -0.45), 0.35); x.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const sx = fx0 + 40 + rng() * (w - fx0 - 40), sy = Z.top + 20 + rng() * (Z.bot - Z.top - 40); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 6, sy - 3); x.moveTo(sx + 1, sy + 4); x.lineTo(sx + 7, sy + 1); x.stroke(); }
    x.restore();
    // okraj cesty – tráva přerůstá
    x.strokeStyle = rgba(shade(g0, -0.2), 0.6); x.lineWidth = 3;
    // dekorace mimo cestu a desku (nahoře, dole, vlevo)
    const spots = [];
    for (let i = 0; i < 34; i++) {
      const sx = rng() * w, sy = rng() < 0.5 ? 70 + rng() * (Z.top - 90) : Z.bot + 50 + rng() * (h - Z.bot - 30);
      if (sy > Z.top - 30 && sy < Z.bot + 40) continue;
      spots.push([sx, sy, 0.55 + rng() * 0.5]);
    }
    for (let i = 0; i < 6; i++) spots.push([Z.fieldX + 150 + rng() * (w - Z.fieldX - 200), Z.bot + 60 + rng() * 40, 0.7 + rng() * 0.3]);
    spots.sort((a, b) => a[1] - b[1]).forEach(([sx, sy, sc], i) => topProp(x, Wd.deco, sx, sy, sc, rng, i));
    // jemná vinětace
    x.fillStyle = rad(x, w * 0.55, h * 0.5, h * 0.35, w * 0.72, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.32)']]); x.fillRect(0, 0, w, h);
    cache.set(key, c);
    return c;
  }
  /* rekvizity šikmo shora: stín na zemi, kmen krátký, koruna nad ním */
  function topProp(x, type, px, py, s, rng, i) {
    x.save(); x.translate(px, py); x.scale(s, s); x.lineJoin = 'round';
    const sh = () => { x.fillStyle = 'rgba(0,0,0,.28)'; ell(x, 10, 6, 34, 14); x.fill(); };
    const alt = i % 4 === 3;   // občas keř / kámen pro pestrost
    switch (alt ? 'rock' : type) {
      case 'tree': case 'reed': {
        sh(); rr(x, -5, -18, 10, 22, 3); fillOut(x, '#6b4428', 2);
        [[0, -40, 30], [-16, -28, 20], [16, -26, 20], [0, -24, 22]].forEach(([a, b, r]) => { ell(x, a, b, r, r * 0.85); fillOut(x, rad(x, a - r * 0.35, b - r * 0.4, 2, r * 1.15, [[0, type === 'reed' ? '#9fbf6a' : '#8ee06a'], [0.55, type === 'reed' ? '#5f8a45' : '#45a84a'], [1, type === 'reed' ? '#3a5a2a' : '#226a30']]), 2.2); });
        break; }
      case 'pine': {
        sh(); for (let k = 0; k < 3; k++) { ell(x, 0, -14 - k * 14, 28 - k * 7, (28 - k * 7) * 0.7); fillOut(x, rad(x, -6, -20 - k * 14, 2, 30, [[0, '#ffffff'], [0.45, '#d8ecf8'], [1, '#5f8f7a']]), 2); }
        break; }
      case 'cactus': {
        sh(); [[0, -46, 14, 50], [-18, -30, 10, 22], [16, -34, 10, 24]].forEach(([a, b, ww, hh]) => { rr(x, a - ww / 2, b, ww, hh, ww / 2); fillOut(x, lin(x, a - ww / 2, 0, a + ww / 2, 0, [[0, '#8fdf7a'], [1, '#2f7a3a']]), 2); });
        break; }
      case 'crystal': {
        sh(); [[0, -50, 12], [-14, -30, 8], [12, -34, 9]].forEach(([a, b, r]) => { poly(x, [[a, b], [a + r, b + r * 3], [a, b + r * 4.4], [a - r, b + r * 3]]); fillOut(x, lin(x, a - r, b, a + r, b + r * 4, [[0, '#f0e0ff'], [0.4, '#b28cff'], [1, '#5b3fae']]), 2); glow(x, a, b + r * 2, r * 2.6, '#c8a8ff', 0.3); });
        break; }
      case 'ruin': {
        sh(); rr(x, -26, -14, 52, 22, 4); fillOut(x, lin(x, 0, -14, 0, 8, [[0, '#c8c8b8'], [1, '#7a7a6e']]), 2.2);
        rr(x, -14, -40, 16, 30, 3); fillOut(x, lin(x, -14, 0, 2, 0, [[0, '#d0d0c0'], [1, '#8a8a7c']]), 2.2);
        x.fillStyle = rgba('#4a7a35', 0.7); ell(x, 10, -6, 10, 5); x.fill();
        break; }
      case 'lava': {
        ell(x, 0, 0, 44, 18); fillOut(x, rad(x, 0, 0, 2, 44, [[0, '#fff2a0'], [0.35, '#ff8a1f'], [1, '#7a1a0a']]), 2.4);
        glow(x, 0, 0, 50, '#ff6a1f', 0.35);
        break; }
      case 'spike': {
        sh(); for (let k = -2; k <= 2; k++) { poly(x, [[k * 11 - 7, 4], [k * 11, -30 - (2 - Math.abs(k)) * 8], [k * 11 + 7, 4]]); fillOut(x, lin(x, k * 11 - 7, -40, k * 11 + 7, 4, [[0, '#9a7ab0'], [1, '#3d2b47']]), 2); }
        break; }
      case 'skull': {
        sh(); [[-12, 0], [10, 2], [0, -10]].forEach(([a, b]) => { ell(x, a, b, 11, 10); fillOut(x, rad(x, a - 3, b - 3, 1, 12, [[0, '#fff8ea'], [1, '#b8a486']]), 2); x.fillStyle = '#2b0d0c'; ell(x, a - 4, b - 1, 3, 3.4); x.fill(); ell(x, a + 4, b - 1, 3, 3.4); x.fill(); });
        break; }
      default: { // kámen
        sh(); poly(x, [[-26, 4], [-20, -16], [0, -26], [20, -18], [26, 4], [8, 10], [-14, 10]]); fillOut(x, lin(x, -20, -26, 20, 10, [[0, '#d0d4dc'], [0.5, '#9aa0ac'], [1, '#5e6270']]), 2.2);
        x.fillStyle = 'rgba(255,255,255,.35)'; poly(x, [[-18, -14], [0, -24], [-4, -10]]); x.fill();
        if (rng() < 0.6) { x.fillStyle = rgba('#5aa040', 0.75); ell(x, -10, 6, 10, 4); x.fill(); }
      }
    }
    x.restore();
  }

  /* HRADBA shora: ochoz z kamene, cimbuří po obou okrajích, kulaté věže na koncích */
  function rampart(skinId, wx, ww, y0, y1, H) {
    const key = 'rp' + skinId + wx + ww + y0 + y1;
    if (cache.has(key)) return cache.get(key);
    const sk = WALL_SKINS.find(s => s.id === skinId) || WALL_SKINS[0];
    const pad = 70;
    const c = mk(ww + pad * 2, H), x = c.getContext('2d');
    x.translate(pad, 0);
    const rng = mulberry(ww * 3 + y1);
    const A = sk.a, Bc = sk.b;
    // vržený stín na zem (vpravo dole)
    x.fillStyle = 'rgba(0,0,0,.32)'; x.fillRect(ww - 2, y0 + 14, 22, y1 - y0);
    // čelní (jižní) plocha zdi dole – výška zdi
    const wallH = 26;
    // tělo zdi – vrchní plocha (ochoz)
    rr(x, -6, y0, ww + 12, y1 - y0, 6);
    fillOut(x, lin(x, -6, 0, ww + 6, 0, [[0, shade(A, 0.18)], [1, shade(A, -0.12)]]), 3);
    // dlažba ochozu
    const ph = 18;
    for (let yy = y0 + 4, r = 0; yy < y1 - 4; yy += ph, r++) {
      for (let k = 0; k < 3; k++) {
        const xx = 4 + k * ((ww - 8) / 3) + (r % 2 ? 6 : 0);
        rr(x, xx, yy, (ww - 8) / 3 - 2, ph - 2, 3);
        x.fillStyle = shade(A, (rng() - 0.5) * 0.12 + 0.04); x.fill();
        x.strokeStyle = rgba(shade(Bc, -0.5), 0.45); x.lineWidth = 1; x.stroke();
      }
    }
    // cimbuří – zuby po obou okrajích (vrch světlý, jižní stěna tmavá)
    const merlon = (mx, my) => {
      rr(x, mx, my, 12, 14, 2); fillOut(x, lin(x, mx, my, mx + 12, my + 14, [[0, shade(A, 0.35)], [1, shade(A, 0.05)]]), 2);
      x.fillStyle = shade(Bc, -0.25); x.fillRect(mx + 1, my + 14, 10, 5); x.strokeStyle = OUT; x.lineWidth = 1.6; x.strokeRect(mx + 1, my + 14, 10, 5);
    };
    for (let yy = y0 + 10; yy < y1 - 20; yy += 26) { merlon(-8, yy); merlon(ww - 4, yy); }
    // mech
    for (let i = 0; i < 10; i++) { x.fillStyle = rgba('#4f8a35', 0.5); ell(x, rng() * ww, y0 + rng() * (y1 - y0), 3 + rng() * 5, 2 + rng() * 2); x.fill(); }
    // věže na koncích
    [[y0, 0], [y1, 1]].forEach(([ty]) => {
      const cxT = ww / 2, R = ww * 0.95;
      x.fillStyle = 'rgba(0,0,0,.32)'; ell(x, cxT + 14, ty + 18, R, R * 0.8); x.fill();
      // válec – viditelná jižní stěna
      x.fillStyle = lin(x, cxT - R, 0, cxT + R, 0, [[0, shade(A, 0.1)], [0.5, shade(A, -0.05)], [1, shade(Bc, -0.35)]]);
      x.beginPath(); x.ellipse(cxT, ty, R, R * 0.8, 0, 0, Math.PI); x.lineTo(cxT - R, ty + wallH); x.ellipse(cxT, ty + wallH, R, R * 0.8, 0, Math.PI, 0, true); x.closePath(); x.fill(); x.lineWidth = 3; x.strokeStyle = OUT; x.stroke();
      // řady kamenů na válci
      x.strokeStyle = rgba(shade(Bc, -0.5), 0.5); x.lineWidth = 1.2;
      for (let k = 1; k < 3; k++) { x.beginPath(); x.ellipse(cxT, ty + k * 9, R, R * 0.8, 0, 0.15, Math.PI - 0.15); x.stroke(); }
      // vrch věže
      ell(x, cxT, ty, R, R * 0.8); fillOut(x, rad(x, cxT - R * 0.3, ty - R * 0.3, 2, R * 1.2, [[0, shade(A, 0.3)], [1, shade(A, -0.1)]]), 3);
      ell(x, cxT, ty, R * 0.68, R * 0.54); fillOut(x, lin(x, cxT, ty - R, cxT, ty + R, [[0, '#7a6a5a'], [1, '#4a3e34']]), 2);
      // zuby věže
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * Math.PI * 2, mx = cxT + Math.cos(a) * R * 0.86, my = ty + Math.sin(a) * R * 0.69;
        rr(x, mx - 5, my - 5, 10, 10, 2); fillOut(x, shade(A, 0.3), 1.6);
      }
    });
    cache.set(key, c);
    c._pad = pad;
    return c;
  }

  /* dlaždice desky: kamenná za hradbou, hlína s kůly před ní */
  function tile(melee, size = 82, v = 0) {
    const key = 't' + melee + size + v;
    if (cache.has(key)) return cache.get(key);
    const c = mk(size, size), x = c.getContext('2d');
    const rng = mulberry(v * 13 + (melee ? 5 : 1));
    if (!melee) {
      rr(x, 3, 3, size - 6, size - 6, 10);
      x.fillStyle = lin(x, 0, 0, size, size, [[0, v % 2 ? '#c9bca4' : '#bfb196'], [1, v % 2 ? '#9a8c74' : '#8e8068']]); x.fill();
      x.strokeStyle = 'rgba(60,40,20,.55)'; x.lineWidth = 2.4; x.stroke();
      x.fillStyle = 'rgba(255,255,255,.22)'; rr(x, 7, 6, size - 14, 4, 2); x.fill();
      x.fillStyle = 'rgba(0,0,0,.16)'; rr(x, 7, size - 10, size - 14, 4, 2); x.fill();
      for (let i = 0; i < 10; i++) { x.fillStyle = rgba('#5a4a36', 0.15 + rng() * 0.15); ell(x, 8 + rng() * (size - 16), 8 + rng() * (size - 16), 1 + rng() * 2.4, 1 + rng() * 2); x.fill(); }
      if (rng() < 0.4) { x.strokeStyle = 'rgba(60,40,20,.35)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(12, 20); x.lineTo(20, 30); x.lineTo(18, 42); x.stroke(); }
    } else {
      rr(x, 4, 4, size - 8, size - 8, 14);
      x.fillStyle = rad(x, size / 2, size / 2, 4, size * 0.6, [[0, '#a87848'], [1, '#6e4a26']]); x.fill();
      x.strokeStyle = 'rgba(50,30,10,.45)'; x.lineWidth = 2; x.stroke();
      for (let i = 0; i < 16; i++) { x.fillStyle = rgba(rng() < 0.5 ? '#4a3018' : '#c8a070', 0.2 + rng() * 0.2); ell(x, 8 + rng() * (size - 16), 8 + rng() * (size - 16), 1 + rng() * 3, 1 + rng() * 2); x.fill(); }
      // tráva po okrajích
      x.strokeStyle = 'rgba(80,140,50,.7)'; x.lineWidth = 1.6;
      for (let i = 0; i < 8; i++) { const gx = 6 + rng() * (size - 12); x.beginPath(); x.moveTo(gx, size - 6); x.lineTo(gx + rng() * 4 - 2, size - 12 - rng() * 6); x.stroke(); }
    }
    cache.set(key, c);
    return c;
  }

  /* truhla */
  function chest(type, size = 120) {
    const key = 'c' + type + size;
    if (cache.has(key)) return cache.get(key);
    const C = CHESTS[type];
    const c = mk(size, size), x = c.getContext('2d'); x.scale(size / 120, size / 120); x.lineJoin = 'round';
    const wood = type === 'wood' ? '#a8692f' : type === 'silver' ? '#7a4a8a' : type === 'gold' ? '#3a5ab0' : '#8a1a2a';
    const band = type === 'wood' ? '#8a8f99' : type === 'silver' ? '#e0e6ef' : type === 'gold' ? '#ffcf3f' : '#ffb03a';
    x.fillStyle = rad(x, 60, 108, 4, 50, [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]); ell(x, 60, 108, 50, 9); x.fill();
    if (type === 'legend') glow(x, 60, 60, 60, '#ff8a1f', 0.45);
    if (type === 'gold') glow(x, 60, 60, 54, '#ffe27a', 0.3);
    // tělo
    rr(x, 14, 54, 92, 52, 8); fillOut(x, lin(x, 14, 54, 106, 106, [[0, shade(wood, 0.25)], [1, shade(wood, -0.4)]]), 3.4);
    x.strokeStyle = rgba(shade(wood, -0.6), 0.5); x.lineWidth = 1.4; [68, 82, 96].forEach(yy => { x.beginPath(); x.moveTo(16, yy); x.lineTo(104, yy); x.stroke(); });
    // víko
    path(x, 'c.moveTo(14,58);c.quadraticCurveTo(14,20,60,20);c.quadraticCurveTo(106,20,106,58);c.closePath();');
    fillOut(x, lin(x, 14, 20, 106, 58, [[0, shade(wood, 0.35)], [1, shade(wood, -0.3)]]), 3.4);
    // kování
    [[24], [90]].forEach(([bx]) => { rr(x, bx - 6, 21, 12, 85, 3); fillOut(x, metal(x, bx - 6, 21, bx + 6, 106, band), 2.4); x.fillStyle = shade(band, -0.4); [34, 60, 92].forEach(yy => { ell(x, bx, yy, 1.8, 1.8); x.fill(); }); });
    rr(x, 12, 52, 96, 9, 3); fillOut(x, metal(x, 12, 52, 108, 61, band), 2.4);
    // zámek
    path(x, 'c.moveTo(48,50);c.lineTo(72,50);c.lineTo(72,70);c.quadraticCurveTo(60,80,48,70);c.closePath();'); fillOut(x, metal(x, 48, 50, 72, 78, band), 2.6);
    x.fillStyle = '#1f1320'; ell(x, 60, 61, 3, 3.6); x.fill(); x.fillRect(58.8, 61, 2.4, 7);
    shine(x, 34, 32, 12, 4, -0.2, 0.35);
    if (type === 'legend') { ell(x, 60, 36, 6, 6); fillOut(x, rad(x, 60, 36, 0, 7, [[0, '#fff'], [0.4, '#ff3d6e'], [1, '#7a0a24']], 58, 34), 2); }
    cache.set(key, c);
    return c;
  }

  return { soldier, demon, wall, background, battlefield, rampart, chest, tile, torch, banner, shade, mix, rgba, glow, TIER_BASE, rr, ell, metal, lin, rad };
})();
