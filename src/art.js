/* ==========================================================================
   Grafika – kreslené postavy, démoni, hradba, pozadí (vše kódem, bez obrázků)
   Sprity se předkreslí do mezipaměti kvůli výkonu.
   ========================================================================== */
'use strict';

const Art = (() => {
  const cache = new Map();
  const OUT = '#1b1420';

  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1);
  }
  function blob(x, ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function fillStroke(ctx, fill, lw = 3) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); }
  function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }

  /* barva podstavce podle úrovně (žádné zlaté svatozáře) */
  const TIER_BASE = ['#8b93a1', '#8b93a1', '#4f9be8', '#4f9be8', '#3fbf86', '#3fbf86', '#a05cf0', '#a05cf0', '#38c3e6', '#ff6a3d', '#5aa0ff', '#ff3d6e'];

  /* ---------------- voják ---------------- */
  function soldier(tier, setId, size = 96) {
    const key = 's' + tier + setId + size;
    if (cache.has(key)) return cache.get(key);
    const c = mk(size, size), x = c.getContext('2d');
    const sk = SKIN_SETS.find(s => s.id === setId) || SKIN_SETS[0];
    x.scale(size / 96, size / 96);
    x.lineJoin = 'round'; x.lineCap = 'round';
    const armor = sk.armor, cloth = sk.cloth, plume = sk.plume, skin = sk.skin;
    const big = tier >= 6;

    // stín
    x.fillStyle = 'rgba(0,0,0,.28)'; ell(x, 48, 86, 26, 7); x.fill();

    // nohy
    x.fillStyle = shade(cloth, -0.45);
    rr(x, 36, 66, 10, 18, 4); fillStroke(x, shade(cloth, -0.45), 2.5);
    rr(x, 50, 66, 10, 18, 4); fillStroke(x, shade(cloth, -0.45), 2.5);
    x.fillStyle = '#3a2a20'; rr(x, 33, 79, 15, 8, 3); fillStroke(x, '#4a3426', 2.5); rr(x, 48, 79, 15, 8, 3); fillStroke(x, '#4a3426', 2.5);

    // plášť pro vyšší úrovně
    if (tier >= 3) {
      x.beginPath(); x.moveTo(28, 46); x.quadraticCurveTo(22, 70, 26, 82); x.lineTo(70, 82); x.quadraticCurveTo(74, 70, 68, 46); x.closePath();
      fillStroke(x, shade(cloth, -0.25), 2.5);
    }
    // tělo
    x.beginPath(); x.moveTo(30, 46); x.quadraticCurveTo(28, 72, 34, 72); x.lineTo(62, 72); x.quadraticCurveTo(68, 72, 66, 46); x.quadraticCurveTo(48, 38, 30, 46); x.closePath();
    fillStroke(x, tier === 0 ? shade(cloth, 0.35) : armor, 3);
    // tunika / tabard
    if (tier > 0) {
      x.beginPath(); x.moveTo(40, 46); x.lineTo(56, 46); x.lineTo(58, 74); x.lineTo(38, 74); x.closePath(); fillStroke(x, cloth, 2.5);
      // znak
      x.fillStyle = tier >= 7 ? '#ffffff' : shade(cloth, 0.55);
      if (tier === 7 || tier === 5) { x.fillRect(46, 52, 4, 14); x.fillRect(42, 56, 12, 4); }
      else { ell(x, 48, 58, 4, 4); x.fill(); }
    } else {
      x.fillStyle = '#8a6a3c'; x.fillRect(32, 60, 32, 4);
    }
    // ramena
    if (tier >= 2) { ell(x, 30, 48, 8, 6); fillStroke(x, shade(armor, 0.15), 2.5); ell(x, 66, 48, 8, 6); fillStroke(x, shade(armor, 0.15), 2.5); }

    // hlava
    ell(x, 48, 32, 17, 16); fillStroke(x, skin, 3);
    // oči
    x.fillStyle = OUT; ell(x, 42, 34, 2.6, 3.2); x.fill(); ell(x, 54, 34, 2.6, 3.2); x.fill();
    x.fillStyle = '#fff'; ell(x, 42.8, 33, 0.9, 0.9); x.fill(); ell(x, 54.8, 33, 0.9, 0.9); x.fill();
    // obočí – odhodlání
    x.strokeStyle = OUT; x.lineWidth = 2.2; x.beginPath(); x.moveTo(38, 28); x.lineTo(45, 30); x.moveTo(58, 28); x.lineTo(51, 30); x.stroke();
    // ústa
    x.beginPath(); x.arc(48, 40, 3.2, 0.2, Math.PI - 0.2); x.stroke();

    helmet(x, tier, armor, cloth, plume);
    weapon(x, tier, armor, cloth);
    c._tier = tier;
    cache.set(key, c);
    return c;
  }

  function helmet(x, t, armor, cloth, plume) {
    const steel = armor, dark = shade(armor, -0.3);
    switch (t) {
      case 0: // slaměný klobouk
        ell(x, 48, 22, 24, 6); fillStroke(x, '#e2c36b', 2.5);
        x.beginPath(); x.moveTo(36, 22); x.quadraticCurveTo(48, 4, 60, 22); x.closePath(); fillStroke(x, '#d8b558', 2.5);
        x.fillStyle = '#b5482f'; x.fillRect(37, 18, 22, 3); break;
      case 1: // kotlík
        x.beginPath(); x.arc(48, 24, 17, Math.PI, 0); x.closePath(); fillStroke(x, steel, 3);
        ell(x, 48, 24, 23, 4); fillStroke(x, dark, 2.5); break;
      case 2: // kapuce
        x.beginPath(); x.moveTo(29, 36); x.quadraticCurveTo(30, 8, 48, 10); x.quadraticCurveTo(66, 8, 67, 36); x.quadraticCurveTo(64, 22, 48, 20); x.quadraticCurveTo(32, 22, 29, 36); x.closePath();
        fillStroke(x, shade(cloth, -0.1), 3);
        x.beginPath(); x.moveTo(60, 14); x.quadraticCurveTo(74, 8, 76, 18); x.stroke(); break;
      case 3: case 7: // velká přilba (templář s křížem)
        rr(x, 30, 12, 36, 30, 8); fillStroke(x, steel, 3);
        x.fillStyle = OUT; x.fillRect(35, 27, 26, 3.5);
        if (t === 7) { x.fillStyle = '#c23a3a'; x.fillRect(46, 14, 4, 26); x.fillRect(38, 31, 20, 4); }
        else { x.fillRect(46.5, 30, 3, 9); }
        // chochol
        x.beginPath(); x.moveTo(48, 12); x.quadraticCurveTo(40, -2, 60, 2); x.quadraticCurveTo(54, 6, 52, 13); x.closePath(); fillStroke(x, plume, 2.5); break;
      case 4: // sallet
        x.beginPath(); x.moveTo(28, 30); x.quadraticCurveTo(30, 10, 50, 12); x.quadraticCurveTo(66, 12, 70, 26); x.lineTo(76, 30); x.lineTo(64, 30); x.closePath(); fillStroke(x, steel, 3);
        x.fillStyle = OUT; x.fillRect(36, 26, 24, 3); break;
      case 5: // okřídlená přilba
        x.beginPath(); x.arc(48, 25, 17, Math.PI, 0); x.closePath(); fillStroke(x, steel, 3);
        [[30, -1], [66, 1]].forEach(([wx, d]) => { x.beginPath(); x.moveTo(wx, 22); x.quadraticCurveTo(wx - 14 * -d * -1, 6, wx - 16 * d, 2); x.quadraticCurveTo(wx - 8 * d, 16, wx, 26); x.closePath(); fillStroke(x, '#f4f6fb', 2.5); });
        break;
      case 6: // čarodějný klobouk
        ell(x, 48, 20, 24, 6); fillStroke(x, shade(cloth, -0.2), 2.5);
        x.beginPath(); x.moveTo(34, 20); x.quadraticCurveTo(44, 0, 64, -4); x.quadraticCurveTo(56, 6, 62, 20); x.closePath(); fillStroke(x, cloth, 2.5);
        x.fillStyle = '#9fe8ff'; ell(x, 52, 13, 3, 3); x.fill(); break;
      case 8: // ledová rohatá přilba
        x.beginPath(); x.arc(48, 25, 17, Math.PI, 0); x.closePath(); fillStroke(x, '#cdefff', 3);
        x.beginPath(); x.moveTo(32, 20); x.lineTo(20, 2); x.lineTo(38, 14); x.closePath(); fillStroke(x, '#8fd6ff', 2.5);
        x.beginPath(); x.moveTo(64, 20); x.lineTo(76, 2); x.lineTo(58, 14); x.closePath(); fillStroke(x, '#8fd6ff', 2.5); break;
      case 9: // ohnivá koruna
        x.beginPath(); x.arc(48, 25, 17, Math.PI, 0); x.closePath(); fillStroke(x, '#4a2a26', 3);
        for (let i = 0; i < 5; i++) { const fx = 34 + i * 7; x.beginPath(); x.moveTo(fx - 4, 14); x.quadraticCurveTo(fx, -2 - (i % 2) * 6, fx + 4, 14); x.closePath(); fillStroke(x, i % 2 ? '#ffb02e' : '#ff5a1f', 2); }
        break;
      case 10: // koruna bouří
        x.beginPath(); x.moveTo(30, 22); x.lineTo(32, 6); x.lineTo(40, 16); x.lineTo(48, 2); x.lineTo(56, 16); x.lineTo(64, 6); x.lineTo(66, 22); x.closePath(); fillStroke(x, '#cfe0ff', 3);
        x.fillStyle = '#5aa0ff'; ell(x, 48, 15, 3, 3); x.fill(); break;
      case 11: // dračí přilba
        x.beginPath(); x.moveTo(28, 30); x.quadraticCurveTo(28, 6, 48, 8); x.quadraticCurveTo(70, 6, 70, 30); x.lineTo(62, 22); x.lineTo(34, 22); x.closePath(); fillStroke(x, '#b3262f', 3);
        x.beginPath(); x.moveTo(34, 14); x.quadraticCurveTo(14, 6, 16, -2); x.quadraticCurveTo(26, 6, 40, 10); x.closePath(); fillStroke(x, '#ffd5a0', 2.5);
        x.beginPath(); x.moveTo(62, 14); x.quadraticCurveTo(82, 6, 80, -2); x.quadraticCurveTo(70, 6, 56, 10); x.closePath(); fillStroke(x, '#ffd5a0', 2.5);
        break;
    }
  }

  function weapon(x, t, armor, cloth) {
    const wood = '#8a5a2b', steel = '#e6ebf2';
    x.save();
    switch (t) {
      case 0: // vidle
        x.strokeStyle = OUT; x.lineWidth = 6; x.beginPath(); x.moveTo(70, 80); x.lineTo(80, 18); x.stroke();
        x.strokeStyle = wood; x.lineWidth = 3.5; x.stroke();
        x.strokeStyle = OUT; x.lineWidth = 3; x.beginPath(); x.moveTo(74, 22); x.lineTo(86, 22); x.moveTo(74, 22); x.lineTo(75, 10); x.moveTo(80, 22); x.lineTo(81, 8); x.moveTo(86, 22); x.lineTo(87, 10); x.stroke(); break;
      case 1: case 8: { // kopí / halapartna
        x.strokeStyle = OUT; x.lineWidth = 6; x.beginPath(); x.moveTo(70, 84); x.lineTo(80, 8); x.stroke(); x.strokeStyle = wood; x.lineWidth = 3.5; x.stroke();
        x.beginPath(); x.moveTo(80, 0); x.lineTo(85, 14); x.lineTo(76, 13); x.closePath(); fillStroke(x, t === 8 ? '#aee6ff' : steel, 2.5);
        if (t === 8) { x.beginPath(); x.moveTo(79, 16); x.quadraticCurveTo(94, 18, 90, 30); x.lineTo(78, 24); x.closePath(); fillStroke(x, '#aee6ff', 2.5); }
        break; }
      case 2: // luk
        x.strokeStyle = OUT; x.lineWidth = 5; x.beginPath(); x.arc(70, 50, 22, -1.2, 1.2); x.stroke(); x.strokeStyle = wood; x.lineWidth = 3; x.stroke();
        x.strokeStyle = '#eee'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(78, 30); x.lineTo(78, 70); x.stroke(); break;
      case 3: case 7: case 9: { // meč
        const blade = t === 9 ? '#ffb23a' : steel;
        x.translate(72, 56); x.rotate(-0.35);
        rr(x, -3, -40, 7, 40, 2); fillStroke(x, blade, 2.5);
        rr(x, -9, -2, 19, 5, 2); fillStroke(x, t === 7 ? '#c23a3a' : '#7a5a3a', 2.5);
        rr(x, -2.5, 3, 6, 11, 2); fillStroke(x, '#4a3426', 2.5);
        if (t === 9) { x.globalAlpha = 0.5; x.fillStyle = '#ff5a1f'; ell(x, 0, -24, 9, 22); x.fill(); }
        break; }
      case 4: // kuše
        x.translate(70, 52); rr(x, -4, -4, 24, 8, 3); fillStroke(x, wood, 2.5);
        x.strokeStyle = OUT; x.lineWidth = 4; x.beginPath(); x.arc(16, 0, 12, -1.6, 1.6, true); x.stroke(); x.strokeStyle = steel; x.lineWidth = 2; x.stroke(); break;
      case 5: // kladivo
        x.strokeStyle = OUT; x.lineWidth = 6; x.beginPath(); x.moveTo(68, 80); x.lineTo(78, 26); x.stroke(); x.strokeStyle = wood; x.lineWidth = 3.5; x.stroke();
        rr(x, 66, 12, 26, 16, 4); fillStroke(x, steel, 3); break;
      case 6: // hůl s koulí
        x.strokeStyle = OUT; x.lineWidth = 6; x.beginPath(); x.moveTo(70, 84); x.lineTo(78, 20); x.stroke(); x.strokeStyle = '#6b3f9e'; x.lineWidth = 3.5; x.stroke();
        x.fillStyle = 'rgba(120,220,255,.35)'; ell(x, 79, 14, 12, 12); x.fill();
        ell(x, 79, 14, 7, 7); fillStroke(x, '#7fe0ff', 2.5); break;
      case 10: // trojzubec s bleskem
        x.strokeStyle = OUT; x.lineWidth = 6; x.beginPath(); x.moveTo(70, 84); x.lineTo(80, 14); x.stroke(); x.strokeStyle = '#cfe0ff'; x.lineWidth = 3.5; x.stroke();
        x.strokeStyle = OUT; x.lineWidth = 3.5; x.beginPath(); x.moveTo(72, 16); x.lineTo(88, 18); x.moveTo(72, 16); x.lineTo(71, 2); x.moveTo(80, 17); x.lineTo(80, 0); x.moveTo(88, 18); x.lineTo(89, 4); x.stroke();
        x.strokeStyle = '#7fc4ff'; x.lineWidth = 2; x.beginPath(); x.moveTo(90, 30); x.lineTo(84, 40); x.lineTo(90, 42); x.lineTo(84, 54); x.stroke(); break;
      case 11: // dračí kopí
        x.strokeStyle = OUT; x.lineWidth = 7; x.beginPath(); x.moveTo(66, 86); x.lineTo(82, 6); x.stroke(); x.strokeStyle = '#7a1d24'; x.lineWidth = 4; x.stroke();
        x.beginPath(); x.moveTo(84, -4); x.lineTo(92, 16); x.lineTo(76, 14); x.closePath(); fillStroke(x, '#ff7a3d', 2.5);
        x.globalAlpha = 0.45; x.fillStyle = '#ff3d1f'; ell(x, 84, 6, 10, 12); x.fill(); break;
    }
    x.restore();
  }

  /* ---------------- démon ---------------- */
  function demon(type, tint, size) {
    const key = 'd' + type + tint + size;
    if (cache.has(key)) return cache.get(key);
    const d = DEMONS[type];
    const c = mk(size, size), x = c.getContext('2d');
    x.scale(size / 100, size / 100); x.lineJoin = 'round'; x.lineCap = 'round';
    const col = tint || d.col, dark = shade(col, -0.35), light = shade(col, 0.3);

    x.fillStyle = 'rgba(0,0,0,.3)'; ell(x, 50, 92, 30, 7); x.fill();
    if (d.fly) {
      // netopýří křídla
      [[-1, 22], [1, 78]].forEach(([s, wx]) => { x.beginPath(); x.moveTo(50, 50); x.quadraticCurveTo(wx, 18, wx + 18 * s, 30); x.lineTo(wx + 10 * s, 44); x.lineTo(wx + 14 * s, 56); x.lineTo(wx, 52); x.closePath(); fillStroke(x, dark, 3); });
    }
    // nohy
    if (!d.fly) { [36, 58].forEach(lx => { rr(x, lx, 70, 10, 18, 4); fillStroke(x, dark, 3); }); }
    // tělo
    const bw = type === 'brute' || type === 'boss' ? 34 : type === 'runner' ? 22 : 27;
    ell(x, 50, 58, bw, 28); fillStroke(x, col, 3.5);
    x.fillStyle = light; ell(x, 50, 64, bw * 0.55, 15); x.fill();
    // rohy
    x.beginPath(); x.moveTo(34, 36); x.quadraticCurveTo(22, 20, 26, 8); x.quadraticCurveTo(32, 22, 42, 32); x.closePath(); fillStroke(x, '#f1e3c8', 3);
    x.beginPath(); x.moveTo(66, 36); x.quadraticCurveTo(78, 20, 74, 8); x.quadraticCurveTo(68, 22, 58, 32); x.closePath(); fillStroke(x, '#f1e3c8', 3);
    // hlava
    ell(x, 50, 40, 22, 19); fillStroke(x, col, 3.5);
    // oči
    x.fillStyle = '#fff6a8'; ell(x, 42, 40, 6, 5, -0.3); x.fill(); x.stroke(); ell(x, 58, 40, 6, 5, 0.3); x.fill(); x.stroke();
    x.fillStyle = OUT; ell(x, 41, 41, 2.2, 3); x.fill(); ell(x, 57, 41, 2.2, 3); x.fill();
    // zlé obočí
    x.lineWidth = 3; x.beginPath(); x.moveTo(34, 32); x.lineTo(46, 36); x.moveTo(66, 32); x.lineTo(54, 36); x.stroke();
    // tlama se zuby
    x.beginPath(); x.moveTo(40, 50); x.quadraticCurveTo(50, 58, 60, 50); x.closePath(); fillStroke(x, '#3a0a12', 2.5);
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(43, 50); x.lineTo(46, 55); x.lineTo(48, 51); x.moveTo(52, 51); x.lineTo(54, 55); x.lineTo(57, 50); x.fill();
    // ruce + výbava
    if (type === 'brute' || type === 'boss') {
      x.strokeStyle = OUT; x.lineWidth = 8; x.beginPath(); x.moveTo(20, 66); x.lineTo(8, 30); x.stroke(); x.strokeStyle = '#7a4a26'; x.lineWidth = 5; x.stroke();
      ell(x, 8, 26, 9, 11); fillStroke(x, '#6b3f20', 3);
    }
    if (type === 'shaman') {
      x.strokeStyle = OUT; x.lineWidth = 6; x.beginPath(); x.moveTo(22, 88); x.lineTo(16, 24); x.stroke(); x.strokeStyle = '#5a3a1a'; x.lineWidth = 3; x.stroke();
      ell(x, 16, 20, 7, 7); fillStroke(x, '#e8f0d8', 2.5); x.fillStyle = '#7dffb0'; x.globalAlpha = 0.4; ell(x, 16, 20, 12, 12); x.fill(); x.globalAlpha = 1;
    }
    if (type === 'shield') {
      x.beginPath(); x.moveTo(8, 44); x.lineTo(30, 40); x.lineTo(32, 78); x.lineTo(18, 88); x.lineTo(6, 78); x.closePath(); fillStroke(x, '#7d8494', 3);
      x.fillStyle = '#b33a2a'; ell(x, 19, 62, 5, 7); x.fill();
    }
    if (type === 'boss') {
      // koruna
      x.beginPath(); x.moveTo(34, 26); x.lineTo(36, 10); x.lineTo(43, 20); x.lineTo(50, 6); x.lineTo(57, 20); x.lineTo(64, 10); x.lineTo(66, 26); x.closePath(); fillStroke(x, '#3d3d46', 3);
      x.fillStyle = '#ff3d3d'; ell(x, 50, 17, 3, 3); x.fill();
    }
    cache.set(key, c);
    return c;
  }

  /* ---------------- hradba ---------------- */
  function wall(skinId, w, h) {
    const key = 'w' + skinId + w + h;
    if (cache.has(key)) return cache.get(key);
    const sk = WALL_SKINS.find(s => s.id === skinId) || WALL_SKINS[0];
    const c = mk(w, h), x = c.getContext('2d');
    x.fillStyle = sk.b; x.fillRect(0, 0, w, h);
    const bh = 26, bw = 34;
    for (let row = 0; row * bh < h; row++) {
      for (let col = -1; col * bw < w; col++) {
        const ox = col * bw + (row % 2 ? bw / 2 : 0);
        rr(x, ox + 2, row * bh + 2, bw - 4, bh - 4, 4);
        x.fillStyle = (row + col) % 3 ? sk.a : shade(sk.a, -0.08); x.fill();
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(ox + 4, row * bh + 4, bw - 8, 4);
      }
    }
    x.lineWidth = 4; x.strokeStyle = OUT; x.strokeRect(2, 2, w - 4, h - 4);
    cache.set(key, c);
    return c;
  }

  /* ---------------- pozadí světa ---------------- */
  function background(worldIdx, w, h) {
    const key = 'bg' + worldIdx + w + h + S.settings.quality;
    if (cache.has(key)) return cache.get(key);
    const W = WORLDS[worldIdx];
    const c = mk(w, h), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, h * 0.55);
    g.addColorStop(0, W.sky[0]); g.addColorStop(1, W.sky[1]);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // vzdálené kopce
    for (let layer = 0; layer < 3; layer++) {
      x.fillStyle = shade(W.ground[1], -0.15 + layer * 0.12);
      x.globalAlpha = 0.35 + layer * 0.2;
      x.beginPath(); x.moveTo(0, h * 0.5);
      for (let i = 0; i <= 12; i++) x.lineTo(i * w / 12, h * (0.32 + layer * 0.06) + Math.sin(i * 1.7 + layer * 2 + worldIdx) * 26);
      x.lineTo(w, h * 0.5); x.closePath(); x.fill();
    }
    x.globalAlpha = 1;
    // země
    const gg = x.createLinearGradient(0, h * 0.42, 0, h);
    gg.addColorStop(0, W.ground[0]); gg.addColorStop(1, W.ground[1]);
    x.fillStyle = gg; x.fillRect(0, h * 0.42, w, h * 0.58);
    // cesta pro démony
    x.fillStyle = 'rgba(0,0,0,.08)';
    for (let i = 0; i < 40; i++) { ell(x, rnd(0, w), rnd(h * 0.45, h), rnd(10, 40), rnd(3, 8)); x.fill(); }
    // dekorace
    const rng = mulberry(worldIdx * 99 + 7);
    for (let i = 0; i < 9; i++) decor(x, W.deco, w * 0.45 + rng() * w * 0.55, h * (0.36 + rng() * 0.07), 0.6 + rng() * 0.5, worldIdx);
    cache.set(key, c);
    return c;
  }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function decor(x, type, px, py, s, wi) {
    x.save(); x.translate(px, py); x.scale(s, s); x.lineWidth = 3; x.strokeStyle = 'rgba(27,20,32,.6)';
    switch (type) {
      case 'tree': case 'pine':
        x.fillStyle = '#6b4a2a'; x.fillRect(-4, -10, 8, 22);
        x.fillStyle = type === 'pine' ? '#e8f6ff' : '#3f9a45';
        x.beginPath(); x.moveTo(0, -60); x.lineTo(26, -6); x.lineTo(-26, -6); x.closePath(); x.fill(); x.stroke();
        if (type === 'pine') { x.fillStyle = '#4f8f6a'; x.beginPath(); x.moveTo(0, -40); x.lineTo(18, -10); x.lineTo(-18, -10); x.closePath(); x.fill(); }
        break;
      case 'rock': x.fillStyle = '#8a8f99'; x.beginPath(); x.moveTo(-30, 10); x.lineTo(-18, -24); x.lineTo(6, -34); x.lineTo(28, 10); x.closePath(); x.fill(); x.stroke(); break;
      case 'cactus': x.fillStyle = '#4fa35a'; rr(x, -7, -50, 14, 60, 7); x.fill(); x.stroke(); rr(x, -24, -34, 10, 22, 5); x.fill(); x.stroke(); rr(x, 14, -40, 10, 24, 5); x.fill(); x.stroke(); break;
      case 'reed': x.strokeStyle = '#3f5a2a'; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 5, 10); x.quadraticCurveTo(i * 8, -20, i * 10, -46); x.stroke(); } break;
      case 'crystal': x.fillStyle = '#b28cff'; x.beginPath(); x.moveTo(0, -56); x.lineTo(14, -8); x.lineTo(0, 10); x.lineTo(-14, -8); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#e1d0ff'; x.beginPath(); x.moveTo(0, -56); x.lineTo(5, -10); x.lineTo(0, 0); x.closePath(); x.fill(); break;
      case 'ruin': x.fillStyle = '#9a9a8a'; x.fillRect(-12, -54, 24, 64); x.strokeRect(-12, -54, 24, 64); x.fillRect(-18, -58, 36, 8); break;
      case 'lava': x.fillStyle = '#ff6a1f'; ell(x, 0, 6, 34, 8); x.fill(); x.fillStyle = '#ffc33a'; ell(x, 0, 6, 18, 4); x.fill(); break;
      case 'spike': x.fillStyle = '#5b3f6b'; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 12 - 6, 10); x.lineTo(i * 12, -30 - Math.abs(i) * -6); x.lineTo(i * 12 + 6, 10); x.closePath(); x.fill(); x.stroke(); } break;
      case 'skull': x.fillStyle = '#e8dcc8'; ell(x, 0, -10, 16, 14); x.fill(); x.stroke(); x.fillStyle = '#2b0d0c'; ell(x, -6, -12, 4, 5); x.fill(); ell(x, 6, -12, 4, 5); x.fill(); break;
    }
    x.restore();
  }

  /* ikona truhly */
  function chest(type, size = 120) {
    const key = 'c' + type + size;
    if (cache.has(key)) return cache.get(key);
    const C = CHESTS[type];
    const c = mk(size, size), x = c.getContext('2d'); x.scale(size / 120, size / 120); x.lineJoin = 'round';
    x.fillStyle = 'rgba(0,0,0,.25)'; ell(x, 60, 106, 44, 8); x.fill();
    rr(x, 14, 52, 92, 52, 8); fillStroke(x, C.col, 4);
    x.beginPath(); x.moveTo(14, 56); x.quadraticCurveTo(14, 18, 60, 18); x.quadraticCurveTo(106, 18, 106, 56); x.closePath(); fillStroke(x, shade(C.col, 0.15), 4);
    x.fillStyle = shade(C.col, -0.35); x.fillRect(14, 50, 92, 8); x.strokeRect(14, 50, 92, 8);
    [[30], [86]].forEach(([bx]) => { x.fillStyle = shade(C.col, -0.4); x.fillRect(bx - 5, 20, 10, 84); x.strokeStyle = OUT; x.lineWidth = 3; x.strokeRect(bx - 5, 20, 10, 84); });
    rr(x, 50, 46, 20, 24, 4); fillStroke(x, '#3a3a46', 3);
    x.fillStyle = '#ffeaa0'; ell(x, 60, 58, 3, 4); x.fill();
    cache.set(key, c);
    return c;
  }

  return { soldier, demon, wall, background, chest, shade, TIER_BASE, rr, ell };
})();
