/* PackArt – ručně kreslené ilustrace balíčků gemů (canvas), 5 úrovní:
   0 sametový měšec · 1 kožená brašna · 2 kovaná truhla · 3 zlatá královská truhla · 4 dračí poklad */
const PackArt = (() => {
  const cache = {};
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const GEM = [ // [světlá, střední, tmavá]
    ['#e9fbff', '#38c8ff', '#0a5fa8'], ['#fff0fb', '#ff4fb4', '#8a0f5c'], ['#f0ffe9', '#3fe07a', '#0b7a3a'],
    ['#fff8e0', '#ffc433', '#a86500'], ['#f3ecff', '#a46bff', '#4a1aa8'], ['#ffeceb', '#ff4a4a', '#8a0c0c']];
  function gem(x, c, cx, cy, r, ang, col) {
    const [hi, mid, lo] = GEM[col % GEM.length];
    x.save(); x.translate(cx, cy); x.rotate(ang);
    // stín
    x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(r * .12, r * .95, r * .8, r * .22, 0, 0, 7); x.fill();
    // obrys briliantu: koruna + pavilon
    const top = -r * .55, gird = -r * .05, w = r, tw = r * .55;
    const P = (a, b) => [a, b];
    const crownL = P(-tw, top), crownR = P(tw, top), gL = P(-w, gird), gR = P(w, gird), tip = P(0, r * 1.0);
    const g = x.createLinearGradient(-w, top, w, r);
    g.addColorStop(0, hi); g.addColorStop(.45, mid); g.addColorStop(1, lo);
    x.fillStyle = g; x.beginPath(); x.moveTo(...crownL); x.lineTo(...crownR); x.lineTo(...gR); x.lineTo(...tip); x.lineTo(...gL); x.closePath(); x.fill();
    // fasety koruny
    const facet = (pts, a) => { x.fillStyle = a; x.beginPath(); x.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) x.lineTo(...pts[i]); x.closePath(); x.fill(); };
    const m1 = P(-tw * .35, top), m2 = P(tw * .35, top), q1 = P(-w * .5, gird), q2 = P(0, gird), q3 = P(w * .5, gird);
    facet([crownL, m1, q1, gL], 'rgba(255,255,255,.38)');
    facet([m1, m2, q2], 'rgba(255,255,255,.55)');
    facet([m1, q1, q2], 'rgba(255,255,255,.22)');
    facet([m2, q2, q3], 'rgba(0,0,0,.08)');
    facet([m2, crownR, gR, q3], 'rgba(0,0,0,.18)');
    // fasety pavilonu
    facet([gL, q1, tip], 'rgba(255,255,255,.18)');
    facet([q1, q2, tip], 'rgba(255,255,255,.06)');
    facet([q2, q3, tip], 'rgba(0,0,0,.14)');
    facet([q3, gR, tip], 'rgba(0,0,0,.3)');
    // obrys + rondista
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = Math.max(1, r * .05);
    x.beginPath(); x.moveTo(...gL); x.lineTo(...gR); x.stroke();
    x.strokeStyle = lo; x.lineWidth = Math.max(1, r * .06); x.lineJoin = 'round';
    x.beginPath(); x.moveTo(...crownL); x.lineTo(...crownR); x.lineTo(...gR); x.lineTo(...tip); x.lineTo(...gL); x.closePath(); x.stroke();
    // odlesk
    x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(-tw * .45, top + r * .16, r * .16, r * .07, -.5, 0, 7); x.fill();
    x.restore();
  }
  function sparkle(x, cx, cy, r, a) {
    x.save(); x.globalAlpha = a; x.translate(cx, cy);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.fillStyle = '#fff';
    for (const rot of [0, Math.PI / 2]) { x.save(); x.rotate(rot); x.beginPath(); x.moveTo(-r * 1.6, 0); x.quadraticCurveTo(0, -r * .12, r * 1.6, 0); x.quadraticCurveTo(0, r * .12, -r * 1.6, 0); x.fill(); x.restore(); }
    x.restore();
  }
  function coin(x, cx, cy, r, tilt) {
    x.save(); x.translate(cx, cy); x.scale(1, tilt);
    x.fillStyle = '#8a5a00'; x.beginPath(); x.ellipse(0, r * .18, r, r, 0, 0, 7); x.fill();
    const g = x.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r); g.addColorStop(0, '#fff3b0'); g.addColorStop(.5, '#ffc52e'); g.addColorStop(1, '#b77800');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.strokeStyle = 'rgba(120,70,0,.7)'; x.lineWidth = r * .1; x.beginPath(); x.arc(0, 0, r * .72, 0, 7); x.stroke();
    // korunka na minci
    x.fillStyle = 'rgba(140,85,0,.75)'; x.beginPath(); x.moveTo(-r * .38, r * .18); x.lineTo(-r * .38, -r * .16); x.lineTo(-r * .19, 0); x.lineTo(0, -r * .26); x.lineTo(r * .19, 0); x.lineTo(r * .38, -r * .16); x.lineTo(r * .38, r * .18); x.closePath(); x.fill();
    x.restore();
  }
  function wood(x, X, Y, W, H, base, dark, R) {
    const g = x.createLinearGradient(X, Y, X, Y + H); g.addColorStop(0, base); g.addColorStop(1, dark);
    x.fillStyle = g; x.fillRect(X, Y, W, H);
    // léta dřeva
    x.strokeStyle = 'rgba(40,18,4,.28)'; x.lineWidth = Math.max(1, H * .02);
    for (let i = 0; i < 7; i++) { const yy = Y + H * (.1 + i * .13) + R() * 4; x.beginPath(); x.moveTo(X, yy); for (let k = 1; k <= 8; k++) x.quadraticCurveTo(X + W * (k - .5) / 8, yy + (R() - .5) * H * .08, X + W * k / 8, yy + (R() - .5) * 3); x.stroke(); }
    // suky
    for (let i = 0; i < 2; i++) { x.strokeStyle = 'rgba(40,18,4,.35)'; x.beginPath(); x.ellipse(X + W * (.2 + R() * .6), Y + H * (.3 + R() * .4), W * .03, H * .05, 0, 0, 7); x.stroke(); }
  }
  function metalBand(x, X, Y, W, H, gold) {
    const g = x.createLinearGradient(X, Y, X, Y + H);
    if (gold) { g.addColorStop(0, '#fff1a8'); g.addColorStop(.4, '#f0b52a'); g.addColorStop(1, '#8a5600'); }
    else { g.addColorStop(0, '#e6ecf2'); g.addColorStop(.45, '#8c99a8'); g.addColorStop(1, '#3a4450'); }
    x.fillStyle = g; x.fillRect(X, Y, W, H);
    x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(X, Y, W, H * .15);
  }
  function rivet(x, cx, cy, r, gold) {
    const g = x.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r);
    g.addColorStop(0, gold ? '#fff7c4' : '#ffffff'); g.addColorStop(1, gold ? '#9a6200' : '#4a5562');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
  function rays(x, cx, cy, R, col, n, a) {
    x.save(); x.translate(cx, cy); x.globalAlpha = a;
    for (let i = 0; i < n; i++) { x.rotate(Math.PI * 2 / n); const g = x.createLinearGradient(0, 0, 0, -R); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-R * .05, 0); x.lineTo(0, -R); x.lineTo(R * .05, 0); x.fill(); }
    x.restore();
  }
  function glow(x, cx, cy, r, col) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
  function pile(x, R, cx, cy, w, h, n, sz, cols) {
    const items = [];
    for (let i = 0; i < n; i++) { const t = R(), u = R(); items.push({ x: cx + (t - .5) * w * (1 - u * .5), y: cy - u * h + (R() - .5) * h * .2, r: sz * (.75 + R() * .5), a: (R() - .5) * .9, c: cols[Math.floor(R() * cols.length)], coin: R() < .35 }); }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.coin ? coin(x, it.x, it.y, it.r * .7, .55 + R() * .4) : gem(x, null, it.x, it.y, it.r, it.a, it.c);
  }

  // ---------- jednotlivé balíčky ----------
  function pouch(x, S, R) { // 0: sametový měšec se šňůrkou a 3 gemy
    glow(x, S * .5, S * .55, S * .45, 'rgba(120,200,255,.35)');
    const cx = S * .5, by = S * .86;
    x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(cx, by + S * .02, S * .28, S * .05, 0, 0, 7); x.fill();
    const g = x.createRadialGradient(cx - S * .1, S * .55, S * .05, cx, S * .62, S * .32); g.addColorStop(0, '#5b7cff'); g.addColorStop(.6, '#2a3fb8'); g.addColorStop(1, '#101a5c');
    x.fillStyle = g; x.beginPath();
    x.moveTo(cx - S * .12, S * .38); x.bezierCurveTo(cx - S * .36, S * .48, cx - S * .34, by, cx, by); x.bezierCurveTo(cx + S * .34, by, cx + S * .36, S * .48, cx + S * .12, S * .38); x.closePath(); x.fill();
    // záhyby látky
    x.strokeStyle = 'rgba(255,255,255,.15)'; x.lineWidth = S * .012;
    for (const k of [-.12, 0, .1]) { x.beginPath(); x.moveTo(cx + S * k * .6, S * .42); x.quadraticCurveTo(cx + S * k * 1.6, S * .62, cx + S * k * 1.1, by - S * .04); x.stroke(); }
    // límec
    x.fillStyle = '#1b2a8a'; x.beginPath(); x.moveTo(cx - S * .17, S * .36); x.quadraticCurveTo(cx, S * .3, cx + S * .17, S * .36); x.quadraticCurveTo(cx, S * .44, cx - S * .17, S * .36); x.fill();
    // zlatá šňůrka a střapce
    x.strokeStyle = '#ffcc3d'; x.lineWidth = S * .022; x.beginPath(); x.moveTo(cx - S * .15, S * .4); x.quadraticCurveTo(cx, S * .46, cx + S * .15, S * .4); x.stroke();
    x.lineWidth = S * .012; x.beginPath(); x.moveTo(cx + S * .02, S * .44); x.bezierCurveTo(cx + S * .12, S * .5, cx + S * .1, S * .58, cx + S * .16, S * .62); x.stroke();
    for (let i = 0; i < 6; i++) { x.strokeStyle = i % 2 ? '#ffe28a' : '#d9961a'; x.beginPath(); x.moveTo(cx + S * .16, S * .62); x.lineTo(cx + S * (.13 + i * .012), S * .7); x.stroke(); }
    // gemy na vršku
    gem(x, 0, cx - S * .06, S * .3, S * .07, -.3, 0); gem(x, 0, cx + S * .07, S * .29, S * .065, .35, 1); gem(x, 0, cx, S * .25, S * .075, 0, 4);
    sparkle(x, cx + S * .2, S * .24, S * .03, .9); sparkle(x, cx - S * .22, S * .5, S * .02, .7);
  }
  function satchel(x, S, R) { // 1: kožená brašna, gemy se sypou ven
    glow(x, S * .5, S * .55, S * .48, 'rgba(255,120,200,.3)');
    const cx = S * .5;
    x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(cx, S * .88, S * .36, S * .05, 0, 0, 7); x.fill();
    // popruh
    x.strokeStyle = '#5a2e12'; x.lineWidth = S * .035; x.beginPath(); x.moveTo(cx - S * .26, S * .5); x.bezierCurveTo(cx - S * .3, S * .12, cx + S * .3, S * .12, cx + S * .26, S * .5); x.stroke();
    x.strokeStyle = 'rgba(255,220,180,.25)'; x.lineWidth = S * .006; x.setLineDash([S * .012, S * .01]); x.beginPath(); x.moveTo(cx - S * .25, S * .5); x.bezierCurveTo(cx - S * .29, S * .14, cx + S * .29, S * .14, cx + S * .25, S * .5); x.stroke(); x.setLineDash([]);
    // tělo
    const g = x.createLinearGradient(0, S * .45, 0, S * .88); g.addColorStop(0, '#b0622a'); g.addColorStop(1, '#5a2a0e');
    x.fillStyle = g; x.beginPath(); x.moveTo(cx - S * .3, S * .48); x.quadraticCurveTo(cx - S * .34, S * .86, cx - S * .18, S * .87); x.lineTo(cx + S * .18, S * .87); x.quadraticCurveTo(cx + S * .34, S * .86, cx + S * .3, S * .48); x.closePath(); x.fill();
    // prošití
    x.strokeStyle = 'rgba(255,225,190,.55)'; x.lineWidth = S * .006; x.setLineDash([S * .014, S * .01]);
    x.beginPath(); x.moveTo(cx - S * .27, S * .52); x.quadraticCurveTo(cx - S * .3, S * .83, cx - S * .17, S * .84); x.lineTo(cx + S * .17, S * .84); x.quadraticCurveTo(cx + S * .3, S * .83, cx + S * .27, S * .52); x.stroke(); x.setLineDash([]);
    // gemy uvnitř (vykukují)
    pile(x, R, cx, S * .5, S * .5, S * .12, 9, S * .06, [0, 1, 4, 2]);
    // klopa
    const f = x.createLinearGradient(0, S * .4, 0, S * .66); f.addColorStop(0, '#c97a3a'); f.addColorStop(1, '#7a3a14');
    x.fillStyle = f; x.beginPath(); x.moveTo(cx - S * .31, S * .47); x.quadraticCurveTo(cx, S * .42, cx + S * .31, S * .47); x.lineTo(cx + S * .2, S * .62); x.quadraticCurveTo(cx, S * .7, cx - S * .2, S * .62); x.closePath(); x.fill();
    // přezka
    x.fillStyle = '#e8b13a'; x.fillRect(cx - S * .045, S * .6, S * .09, S * .07); x.fillStyle = '#5a2a0e'; x.fillRect(cx - S * .025, S * .615, S * .05, S * .04);
    // gemy vysypané vedle
    gem(x, 0, cx + S * .33, S * .82, S * .055, .5, 1); gem(x, 0, cx + S * .24, S * .86, S * .045, -.3, 2); coin(x, cx - S * .33, S * .84, S * .04, .5);
    sparkle(x, cx + S * .3, S * .3, S * .03, 1); sparkle(x, cx - S * .3, S * .36, S * .022, .8);
  }
  function chest(x, S, R, gold) { // 2: kovaná truhla, 3: zlatá královská
    const cx = S * .5, W = S * .66, X = cx - W / 2, Y = S * .5, H = S * .3;
    if (gold) { rays(x, cx, S * .48, S * .55, 'rgba(255,220,120,.9)', 18, .55); glow(x, cx, S * .45, S * .5, 'rgba(255,200,60,.45)'); }
    else glow(x, cx, S * .5, S * .45, 'rgba(120,255,170,.3)');
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(cx, Y + H + S * .02, W * .58, S * .05, 0, 0, 7); x.fill();
    // otevřené víko (za pokladem)
    x.save(); x.beginPath(); x.moveTo(X + S * .02, Y); x.lineTo(X + S * .06, Y - S * .25); x.quadraticCurveTo(cx, Y - S * .36, X + W - S * .06, Y - S * .25); x.lineTo(X + W - S * .02, Y); x.closePath(); x.clip();
    wood(x, X, Y - S * .4, W, S * .4, gold ? '#8a2b1e' : '#7a4a22', gold ? '#3e0e08' : '#3a1e0a', R);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(X, Y - S * .1, W, S * .1);
    x.restore();
    metalBand(x, X + S * .03, Y - S * .27, W - S * .06, S * .025, gold);
    // poklad
    if (gold) glow(x, cx, Y - S * .02, S * .28, 'rgba(255,240,170,.8)');
    pile(x, R, cx, Y + S * .02, W * .95, S * .16, gold ? 26 : 16, S * (gold ? .07 : .065), gold ? [3, 1, 0, 4, 5, 2] : [2, 0, 1, 4]);
    // tělo truhly
    wood(x, X, Y, W, H, gold ? '#9a3322' : '#8a5428', gold ? '#4a120a' : '#45220c', R);
    for (const yy of [Y, Y + H * .45, Y + H - S * .03]) metalBand(x, X - S * .01, yy, W + S * .02, S * .035, gold);
    for (const xx of [X + S * .04, X + W - S * .08]) metalBand(x, xx, Y, S * .04, H, gold);
    for (const [xx, yy] of [[X + S * .06, Y + S * .02], [X + W - S * .06, Y + S * .02], [X + S * .06, Y + H - S * .015], [X + W - S * .06, Y + H - S * .015]]) rivet(x, xx, yy, S * .011, gold);
    // zámek
    const lg = x.createLinearGradient(0, Y + H * .3, 0, Y + H * .7); lg.addColorStop(0, gold ? '#fff1a8' : '#dfe6ee'); lg.addColorStop(1, gold ? '#9a6200' : '#4a5562');
    x.fillStyle = lg; x.beginPath(); x.moveTo(cx - S * .055, Y + H * .3); x.lineTo(cx + S * .055, Y + H * .3); x.lineTo(cx + S * .055, Y + H * .62); x.quadraticCurveTo(cx, Y + H * .78, cx - S * .055, Y + H * .62); x.closePath(); x.fill();
    x.fillStyle = '#1a0c04'; x.beginPath(); x.arc(cx, Y + H * .44, S * .012, 0, 7); x.fill(); x.fillRect(cx - S * .005, Y + H * .44, S * .01, S * .03);
    if (gold) { // koruna na vršku + rubín v zámku
      gem(x, 0, cx, Y + H * .52, S * .022, 0, 5);
      const ky = Y - S * .2, kc = cx;
      x.save(); x.translate(kc, ky); x.rotate(-.12);
      const cg = x.createLinearGradient(0, -S * .1, 0, S * .04); cg.addColorStop(0, '#fff3b0'); cg.addColorStop(.5, '#ffc22e'); cg.addColorStop(1, '#a86500');
      x.fillStyle = cg; x.beginPath(); x.moveTo(-S * .12, S * .04); x.lineTo(-S * .13, -S * .06); x.lineTo(-S * .065, -S * .015); x.lineTo(0, -S * .1); x.lineTo(S * .065, -S * .015); x.lineTo(S * .13, -S * .06); x.lineTo(S * .12, S * .04); x.closePath(); x.fill();
      x.strokeStyle = '#8a5600'; x.lineWidth = S * .006; x.stroke();
      for (const [px, py, c] of [[-S * .13, -S * .065, 1], [0, -S * .105, 5], [S * .13, -S * .065, 0]]) { x.fillStyle = GEM[c][1]; x.beginPath(); x.arc(px, py, S * .016, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px - S * .005, py - S * .005, S * .005, 0, 7); x.fill(); }
      gem(x, 0, 0, S * .005, S * .028, 0, 4);
      x.restore();
    }
    for (let i = 0; i < (gold ? 7 : 4); i++) sparkle(x, cx + (R() - .5) * W * 1.1, Y - S * .05 - R() * S * .3, S * (.015 + R() * .02), .7 + R() * .3);
  }
  function hoard(x, S, R) { // 4: dračí poklad – hora pokladu, drak z obrysu, hvězdný třpyt
    // noční jeskyně
    const bg = x.createRadialGradient(S * .5, S * .55, S * .05, S * .5, S * .5, S * .5); bg.addColorStop(0, 'rgba(255,190,80,.55)'); bg.addColorStop(.5, 'rgba(160,40,140,.35)'); bg.addColorStop(1, 'rgba(20,0,40,0)');
    x.fillStyle = bg; x.fillRect(0, 0, S, S);
    rays(x, S * .5, S * .62, S * .48, 'rgba(255,230,150,.95)', 24, .45);
    // silueta draka obtočeného kolem pokladu (křídla, krk, hlava)
    x.save(); x.fillStyle = 'rgba(60,10,70,.9)';
    x.beginPath(); x.moveTo(S * .1, S * .78); x.bezierCurveTo(S * .02, S * .45, S * .18, S * .2, S * .34, S * .3); x.bezierCurveTo(S * .26, S * .36, S * .24, S * .5, S * .3, S * .58);
    x.bezierCurveTo(S * .34, S * .4, S * .46, S * .22, S * .62, S * .18); x.bezierCurveTo(S * .7, S * .16, S * .78, S * .2, S * .8, S * .14); x.lineTo(S * .86, S * .2); x.bezierCurveTo(S * .8, S * .26, S * .72, S * .26, S * .66, S * .3);
    x.bezierCurveTo(S * .7, S * .36, S * .78, S * .32, S * .92, S * .3); x.bezierCurveTo(S * .98, S * .5, S * .9, S * .7, S * .9, S * .8); x.closePath(); x.fill();
    // blány křídel
    x.strokeStyle = 'rgba(200,120,255,.35)'; x.lineWidth = S * .008;
    for (const [a, b, c, d] of [[.14, .72, .22, .34], [.2, .74, .3, .32], [.86, .74, .9, .36], [.8, .76, .84, .34]]) { x.beginPath(); x.moveTo(S * a, S * b); x.quadraticCurveTo(S * (a + c) / 2 - S * .04, S * (b + d) / 2, S * c, S * d); x.stroke(); }
    // oko
    x.fillStyle = '#ffd23a'; x.beginPath(); x.ellipse(S * .79, S * .19, S * .018, S * .009, -.3, 0, 7); x.fill(); x.fillStyle = '#300'; x.fillRect(S * .788, S * .182, S * .004, S * .016);
    x.restore();
    glow(x, S * .5, S * .7, S * .34, 'rgba(255,230,150,.85)');
    // hora pokladu
    pile(x, R, S * .5, S * .86, S * .8, S * .3, 46, S * .065, [3, 3, 1, 0, 4, 5, 2]);
    // velký diamant na vrcholu
    glow(x, S * .5, S * .5, S * .16, 'rgba(255,255,255,.9)');
    gem(x, 0, S * .5, S * .5, S * .11, 0, 4);
    // pohár a koruna
    x.save(); x.translate(S * .25, S * .66); x.rotate(-.25);
    const cg = x.createLinearGradient(-S * .05, 0, S * .05, 0); cg.addColorStop(0, '#9a6200'); cg.addColorStop(.5, '#fff1a8'); cg.addColorStop(1, '#9a6200');
    x.fillStyle = cg; x.beginPath(); x.moveTo(-S * .05, -S * .08); x.quadraticCurveTo(-S * .05, S * .0, 0, S * .01); x.quadraticCurveTo(S * .05, S * .0, S * .05, -S * .08); x.closePath(); x.fill();
    x.fillRect(-S * .008, S * .01, S * .016, S * .05); x.fillRect(-S * .035, S * .055, S * .07, S * .012);
    gem(x, 0, 0, -S * .045, S * .018, 0, 5); x.restore();
    for (let i = 0; i < 12; i++) sparkle(x, S * (.08 + R() * .84), S * (.08 + R() * .6), S * (.012 + R() * .025), .6 + R() * .4);
  }

  function draw(tier, size) {
    const key = tier + ':' + size;
    if (cache[key]) return cache[key];
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), R = rng(1234 + tier * 97);
    [pouch, satchel, (a, b, r) => chest(a, b, r, false), (a, b, r) => chest(a, b, r, true), hoard][Math.max(0, Math.min(4, tier))](x, size, R);
    return (cache[key] = c);
  }
  return { draw, url: (t, s) => draw(t, s).toDataURL() };
})();
/* Idle Castle Empire – Královská pokladnice (nákupy za skutečné peníze, jen Android aplikace) */
(() => {
  const DEV = /shopdev/.test(location.search);
  const P = () => window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.NativePurchases;
  if (!P() && !DEV) return;
  const X = () => window.ICX;
  const cs = () => { try { return X().s.lang === 'cs'; } catch (e) { return true; } };
  const L = (a, b) => cs() ? a : b;
  const PACKS = [
    { id: 'gems_29', price: '29 Kč', kc: 29, gems: 80, boost: 1, gold: 0, cs: 'Poutníkův měšec', en: "Pilgrim's Pouch", dcs: 'Sametový měšec se šňůrkou', den: 'A velvet pouch with a drawstring', art: 0 },
    { id: 'gems_59', price: '59 Kč', kc: 59, gems: 170, boost: 1, gold: 1, cs: 'Panošův váček', en: "Squire's Purse", dcs: 'Kožený váček s mosaznou přezkou', den: 'Leather purse with a brass buckle', art: 0 },
    { id: 'gems_89', price: '89 Kč', kc: 89, gems: 270, boost: 2, gold: 3, cs: 'Kupecká brašna', en: "Merchant's Satchel", dcs: 'Kožená brašna z dálkové stezky', den: 'Leather satchel from the trade road', art: 1 },
    { id: 'gems_139', price: '139 Kč', kc: 139, gems: 460, boost: 4, gold: 6, hot: true, cs: 'Kovaná truhla', en: 'Iron-bound Chest', dcs: 'Truhla z hradního sklepení', den: 'A chest from the castle vault', art: 2 },
    { id: 'gems_199', price: '199 Kč', kc: 199, gems: 650, boost: 6, gold: 8, cs: 'Rytířská truhlice', en: "Knight's Coffer", dcs: 'Okovaná truhlice s erbem', den: 'An iron-bound coffer with a crest', art: 2 },
    { id: 'gems_299', price: '299 Kč', kc: 299, gems: 1000, boost: 10, gold: 12, cs: 'Hraběcí pokladnice', en: "Earl's Strongbox", dcs: 'Těžká pokladnice s trojím zámkem', den: 'A heavy strongbox with three locks', art: 3 },
    { id: 'gems_449', price: '449 Kč', kc: 449, gems: 1550, boost: 16, gold: 16, cs: 'Vévodův poklad', en: "Duke's Treasure", dcs: 'Zlato a drahokamy z vévodské síně', den: 'Gold and gems from the ducal hall', art: 3 },
    { id: 'gems_600', price: '600 Kč', kc: 600, gems: 2240, boost: 24, gold: 24, skins: ['emperor'], cs: 'Královský poklad', en: 'Royal Treasure', dcs: 'Zlatá truhla s korunou', den: 'Golden chest with a crown', art: 3 },
    { id: 'gems_899', price: '899 Kč', kc: 899, gems: 3250, boost: 36, gold: 36, cs: 'Císařská komnata', en: 'Imperial Vault', dcs: 'Komnata plná zlatých truhel', den: 'A chamber full of golden chests', art: 4 },
    { id: 'gems_1199', price: '1 199 Kč', kc: 1199, gems: 4400, boost: 48, gold: 48, cs: 'Poklad tří korun', en: 'Treasure of Three Crowns', dcs: 'Bohatství tří království', den: 'The wealth of three kingdoms', art: 4 },
    { id: 'gems_1499', price: '1 499 Kč', kc: 1499, gems: 6200, boost: 72, gold: 72, skins: ['dragonknight', 'phoenix', 'warlock'], cs: 'Dračí hora pokladů', en: "Dragon's Hoard", dcs: 'Celý poklad, který drak hlídal staletí', den: 'The hoard a dragon guarded for centuries', art: 4 },
    { id: 'gems_1999', price: '1 999 Kč', kc: 1999, gems: 7800, boost: 96, gold: 96, best: true, cs: 'Poklad věků', en: 'Hoard of the Ages', dcs: 'Největší poklad celé říše', den: 'The greatest treasure of the realm', art: 4 }
  ];
  PACKS.forEach(p => { const b = Math.round((p.gems / p.kc / (80 / 29) - 1) * 100); if (b >= 5) p.bonus = b; });
  const PERKS = [
    { id: 'starter_49', once: true, price: '49 Kč', icon: '🎁', cs: 'Startovní balíček', en: 'Starter Pack', gems: 300, boost: 12, skins: ['deathknight'], dcs: 'Jen jednou – nejvýhodnější začátek', den: 'Once only – the best start' },
    { id: 'boost_39', price: '39 Kč', icon: '⚡', cs: '2× příjem na 6 hodin', en: '2× income for 6 hours', gems: 0, boost: 6, dcs: 'Hrad vydělává dvojnásobek', den: 'Your castle earns double' },
    { id: 'boost_99', price: '99 Kč', icon: '⚡', cs: '2× příjem na 24 hodin', en: '2× income for 24 hours', gems: 0, boost: 24, dcs: 'Celý den dvojnásobný příjem', den: 'A whole day of double income' },
    { id: 'boost_199', price: '199 Kč', icon: '⚡', cs: '2× příjem na 3 dny', en: '2× income for 3 days', gems: 0, boost: 72, dcs: 'Tři dny dvojnásobný příjem', den: 'Three days of double income' },
    { id: 'gold_49', price: '49 Kč', icon: '🪙', cs: 'Vůz zlaťáků', en: 'Cart of Gold', gems: 0, gold: 8, dcs: 'Zlato za 8 hodin práce hradu', den: '8 hours of castle income' },
    { id: 'gold_99', price: '99 Kč', icon: '🪙', cs: 'Sud zlaťáků', en: 'Barrel of Gold', gems: 0, gold: 24, dcs: 'Zlato za celý den', den: 'A full day of income' },
    { id: 'gold_249', price: '249 Kč', icon: '🪙', cs: 'Zlatá hora', en: 'Mountain of Gold', gems: 0, gold: 72, dcs: 'Zlato za tři dny', den: 'Three days of income' }
  ];
  const SKN = {
    emperor: ['Zlatý císař', 'Golden Emperor'], dragonknight: ['Dračí rytíř', 'Dragon Knight'], phoenix: ['Fénixova královna', 'Phoenix Queen'], warlock: ['Černokněžník Morgoth', 'Warlock Morgoth'],
    deathknight: ['Rytíř smrti', 'Death Knight'], emberlord: ['Pán žáru', 'Ember Lord'], archmage: ['Arcimág Zikmund', 'Archmage Zikmund'], nightblade: ['Noční čepel', 'Nightblade'], sunpriest: ['Kněžka slunce', 'Sun Priestess'],
    stormrider: ['Jezdec bouře', 'Storm Rider'], boneking: ['Kostěný král', 'Bone King'], forestspirit: ['Duch lesa', 'Forest Spirit'], paladin2: ['Svatý paladin', 'Holy Paladin'], plaguedoc: ['Morový lékař', 'Plague Doctor'],
    ghostcaptain: ['Přízračný kapitán', 'Ghost Captain'], crownthief: ['Zloděj korun', 'Crown Thief'], eternal: ['Věčný strážce', 'Eternal Warden'], lichqueen: ['Královna liček', 'Lich Queen'], titan: ['Kamenný titán', 'Stone Titan'],
    celestial: ['Nebeský mág', 'Celestial Mage'], voidknight: ['Rytíř prázdnoty', 'Void Knight']
  };
  const LEG = ['deathknight', 'emberlord', 'archmage', 'nightblade', 'sunpriest', 'stormrider', 'boneking', 'forestspirit', 'paladin2', 'plaguedoc'];
  const MYT = ['dragonknight', 'ghostcaptain', 'crownthief', 'eternal', 'lichqueen', 'titan', 'celestial', 'voidknight', 'phoenix', 'emperor'];
  const HPRICE = { dragonknight: 99, ghostcaptain: 99, crownthief: 119, eternal: 119, lichqueen: 149, titan: 149, celestial: 169, voidknight: 169, phoenix: 199, emperor: 249 };
  const HEROES = MYT.map(k => ({ id: 'hero_' + k, once: true, price: HPRICE[k] + ' Kč', icon: '👑', cs: SKN[k][0], en: SKN[k][1], gems: 0, skins: [k], myth: true, dcs: 'Mýtický hrdina navždy', den: 'Mythic hero forever' }))
    .concat([
      { id: 'heroes_legend', once: true, price: '299 Kč', icon: '🛡️', cs: 'Všech 10 legendárních hrdinů', en: 'All 10 legendary heroes', gems: 200, skins: LEG, dcs: LEG.map(k => SKN[k][0]).join(', '), den: LEG.map(k => SKN[k][1]).join(', ') },
      { id: 'heroes_mythic', once: true, price: '999 Kč', icon: '✨', cs: 'Všech 10 mýtických hrdinů', en: 'All 10 mythic heroes', gems: 800, skins: MYT, dcs: MYT.map(k => SKN[k][0]).join(', '), den: MYT.map(k => SKN[k][1]).join(', ') },
      { id: 'heroes_all', once: true, price: '1 499 Kč', icon: '🏆', cs: 'Celá síň hrdinů', en: 'The whole Hall of Heroes', gems: 3000, boost: 48, skins: LEG.concat(MYT, ['warlock']), dcs: 'Všech 21 vzácných hrdinů + 3 000 💎 + 2× příjem na 48 h', den: 'All 21 rare heroes + 3,000 💎 + 2× income for 48 h' }
    ]);
  const ALL = PACKS.concat(PERKS, HEROES);
  const fmt = n => Math.round(n).toLocaleString(cs() ? 'cs' : 'en');
  const goldFor = h => { const s = X().s; let inc = 0; try { inc = X().inc(); } catch (e) {} return Math.round(Math.max(inc * 3600 * h, 1500 * h * Math.pow(s.castle || 1, .7))); };
  const owned = p => { const s = X().s; return p.once && ((s.iapOnce || []).includes(p.id)); };

  function grant(p, quiet) {
    const x = X(), s = x.s;
    s.gems += p.gems || 0;
    if (p.boost) s.boostEnd = Math.max(Date.now(), s.boostEnd || 0) + p.boost * 3600e3;
    let g = 0; if (p.gold) { g = goldFor(p.gold); s.coins += g; }
    for (const k of p.skins || []) if (!s.ownSkins.includes(k)) s.ownSkins.push(k);
    if (p.once) { s.iapOnce = s.iapOnce || []; if (!s.iapOnce.includes(p.id)) s.iapOnce.push(p.id); }
    x.save(); if (quiet) return; x.snd('j_steel4');
    burst();
    x.toast((p.gems ? '💎 +' + fmt(p.gems) + ' ' : '') + (g ? '🪙 +' + fmt(g) + ' ' : '') + (p.boost ? '⚡ 2× ' + p.boost + ' h ' : '') + (p.skins ? '👑 ' + L('noví hrdinové!', 'new heroes!') : ''));
  }

  async function buy(p, btn) {
    if (owned(p)) return;
    btn.disabled = true;
    try {
      const pl = P();
      if (pl) {
        const r = await pl.purchaseProduct({ productIdentifier: p.id, productType: 'inapp', quantity: 1 });
        const tok = r && r.purchaseToken;
        if (r && (r.transactionId || tok)) {
          const s = X().s; s.iapDone = s.iapDone || [];
          if (!tok || !s.iapDone.includes(tok)) { if (tok) s.iapDone.push(tok); grant(p); }
          if (tok && !p.once) { try { await pl.consumePurchase({ purchaseToken: tok }); } catch (e) {} }
        }
      } else if (DEV) grant(p);
    } catch (e) {}
    btn.disabled = false; render();
  }

  async function restore() {
    try {
      const pl = P(); if (!pl || !X()) return;
      const r = await pl.getPurchases({ productType: 'inapp' });
      const s = X().s; s.iapDone = s.iapDone || [];
      for (const q of (r && r.purchases) || []) {
        const id = q.productIdentifier || q.productId, tok = q.purchaseToken, p = ALL.find(z => z.id === id);
        if (!p || !tok) continue;
        if (p.once) { if (!owned(p)) grant(p, true); s.iapDone.includes(tok) || s.iapDone.push(tok); continue; }
        if (!s.iapDone.includes(tok)) { s.iapDone.push(tok); grant(p); }
        try { await pl.consumePurchase({ purchaseToken: tok }); } catch (e) {}
      }
      X().save();
    } catch (e) {}
  }

  /* --- vzhled --- */
  const css = document.createElement('style');
  css.textContent = `
#hGem{position:relative;cursor:pointer;pointer-events:auto}
#hGem .gplus{position:absolute;right:-10px;top:-8px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:400 20px/1 'Lilita One';color:#fff;background:radial-gradient(circle at 35% 30%,#9dff7a,#1f9a2a);box-shadow:0 0 0 2px #e8ffd0,0 2px 0 #0e4a12;animation:gpl 1.6s ease-in-out infinite}
@keyframes gpl{50%{transform:scale(1.18)}}
#ishop .box{width:min(96vw,760px);background:radial-gradient(120% 70% at 50% 0%,#4a2a7a,#1a0e34 55%,#0f0820)}
#ishop .box h2{display:flex;align-items:center;gap:10px}
#ishop .lead{margin:0 4px 12px;font:800 14px Nunito;color:#d8c8ff;text-align:center}
.ipk{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:14px}
.ipc{position:relative;border-radius:20px;padding:12px 12px 14px;text-align:center;overflow:hidden;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.02));box-shadow:inset 0 0 0 2px rgba(255,211,77,.35),0 6px 18px rgba(0,0,0,.35)}
.ipc.t3{background:linear-gradient(180deg,rgba(255,200,60,.2),rgba(120,60,0,.12));box-shadow:inset 0 0 0 2.5px #ffc83a,0 0 24px rgba(255,190,40,.25)}
.ipc.t4{grid-column:1/-1;display:grid;grid-template-columns:200px 1fr;gap:14px;align-items:center;text-align:left;background:radial-gradient(90% 120% at 15% 50%,rgba(255,90,40,.3),rgba(60,10,40,.2) 60%,rgba(20,8,30,.3));box-shadow:inset 0 0 0 3px #ff9a2a,0 0 34px rgba(255,110,30,.35)}
.ipc::after{content:"";position:absolute;inset:-40% -60%;background:linear-gradient(105deg,transparent 42%,rgba(255,255,255,.16) 50%,transparent 58%);transform:translateX(-60%);animation:ish 4.5s ease-in-out infinite;pointer-events:none}
.ipc.t4::after{animation-duration:3s}
@keyframes ish{60%,100%{transform:translateX(60%)}}
.ipc img{width:150px;height:150px;display:block;margin:2px auto 0;filter:drop-shadow(0 8px 10px rgba(0,0,0,.5))}
.ipc.t4 img{width:200px;height:200px;margin:0;animation:ifl 3.2s ease-in-out infinite}
@keyframes ifl{50%{transform:translateY(-6px) rotate(-1.5deg)}}
.ipc h3{margin:4px 0 0;font:400 21px 'Lilita One';color:#ffd34d;text-shadow:0 2px 0 #4a2000}
.ipc.t4 h3{font-size:28px}
.ipc .ds{font:800 12px Nunito;color:#bfaee8;margin:2px 0 8px}
.ipc ul{list-style:none;margin:0 0 10px;padding:0;font:900 14px Nunito;display:flex;flex-direction:column;gap:4px}
.ipc li{display:flex;align-items:center;gap:6px;justify-content:center}
.ipc.t4 li{justify-content:flex-start}
.ipc li .ico{width:20px;height:20px}
.ipc li.sk{color:#ffb4f0}
.ipc .tag{position:absolute;left:10px;top:10px;z-index:2;padding:3px 9px;border-radius:10px;font:900 12px Nunito;background:linear-gradient(180deg,#6aef5a,#249a2a);box-shadow:0 2px 0 #0e4a12}
.ipc .rib{position:absolute;right:-44px;top:22px;z-index:2;transform:rotate(38deg);width:180px;text-align:center;padding:4px 0;font:900 10px Nunito;letter-spacing:.4px;background:linear-gradient(180deg,#ff6a6a,#c81e3a);box-shadow:0 2px 6px rgba(0,0,0,.4)}
.ipc.t4 .rib{background:linear-gradient(180deg,#ffe066,#e08a10);color:#3a1a00}
.ipc .btn{position:relative;z-index:2;justify-content:center;min-width:130px;font:400 20px 'Lilita One';padding:10px 18px}
.ipc .bn{font:800 11px Nunito;color:#9d8fc4;margin-top:6px}
.itabs{display:flex;gap:8px;justify-content:center;margin:0 0 12px;flex-wrap:wrap}.itabs button{font:400 17px 'Lilita One';color:#fff;padding:8px 14px;border-radius:14px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 2px rgba(255,211,77,.35);cursor:pointer}.itabs button.on{background:linear-gradient(180deg,#ffd34d,#d07a10);color:#3a1a00}
.ipc.perk .pico{font-size:54px;line-height:1.1;margin-top:4px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5))}.ipc.myth{background:linear-gradient(180deg,rgba(255,61,138,.22),rgba(60,10,60,.2));box-shadow:inset 0 0 0 2.5px #ff5aa8,0 0 22px rgba(255,61,138,.3)}.ipc.big{grid-column:1/-1;background:radial-gradient(90% 120% at 15% 50%,rgba(255,200,60,.25),rgba(60,10,40,.2) 60%,rgba(20,8,30,.3));box-shadow:inset 0 0 0 3px #ffc83a}
#bShop{background:linear-gradient(180deg,#ffd34d,#d07a10)!important;box-shadow:0 0 0 2.5px #fff2b0,0 4px 0 #6a3a00,0 0 18px rgba(255,200,60,.6)!important;font-size:30px;animation:gpl 1.8s ease-in-out infinite}
.ishnote{margin:14px 4px 0;font:800 11px Nunito;color:#8c7fb4;text-align:center}
.icfx{position:fixed;z-index:60;pointer-events:none;font-size:26px;animation:icf 1.3s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes icf{to{transform:translate(var(--dx),var(--dy)) rotate(var(--r));opacity:0}}
@media (max-width:520px){.ipc.t4{grid-template-columns:1fr;text-align:center}.ipc.t4 img{margin:0 auto;width:170px;height:170px}.ipc.t4 li{justify-content:center}}
`;
  document.head.appendChild(css);
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'ishop';
  m.innerHTML = '<div class="box"><h2 id="ishT"></h2><button class="x" id="ishX">✕</button><div class="body" id="ishB"></div></div>';
  document.body.appendChild(m);
  m.querySelector('#ishX').onclick = () => m.classList.remove('on');
  m.addEventListener('pointerdown', e => { if (e.target === m) m.classList.remove('on'); });

  let tab = 'gems';
  function render() {
    m.querySelector('#ishT').textContent = L('Královská pokladnice', 'Royal Treasury');
    const li = (ico, t, c = '') => `<li class="${c}">${ico}<span>${t}</span></li>`;
    const gi = '<i class="ico gem"></i>', ci = '<i class="ico coin"></i>';
    const tabs = [['gems', '💎', L('Drahokamy', 'Gems')], ['perks', '⚡', L('Výhody', 'Perks')], ['heroes', '👑', L('Hrdinové', 'Heroes')]];
    let body = '';
    if (tab === 'gems') body = '<div class="ipk">' + PACKS.map((p, k) => `<div class="ipc t${Math.min(3, p.art)}${p.best ? ' t4' : ''}">${p.bonus ? `<span class="tag">+${p.bonus} %</span>` : ''}${p.hot ? `<span class="rib">${L('NEJOBLÍBENĚJŠÍ', 'POPULAR')}</span>` : ''}${p.best ? `<span class="rib">${L('NEJVÝHODNĚJŠÍ', 'BEST VALUE')}</span>` : ''}
        <img src="${PackArt.url(p.art, 300)}" alt=""><div><h3>${L(p.cs, p.en)}</h3><div class="ds">${L(p.dcs, p.den)}</div><ul>
        ${li(gi, fmt(p.gems) + ' ' + L('drahokamů', 'gems'))}
        ${p.boost ? li('⚡', L('2× příjem na ', '2× income for ') + p.boost + ' h') : ''}
        ${p.gold ? li(ci, fmt(goldFor(p.gold)) + ' ' + L('zlaťáků', 'gold')) : ''}
        ${(p.skins || []).map(s => li('👑', L(SKN[s][0], SKN[s][1]), 'sk')).join('')}
        </ul><button class="btn gold" data-b="${p.id}">${p.price}</button></div></div>`).join('') + '</div>';
    else {
      const list = tab === 'perks' ? PERKS : HEROES;
      body = '<div class="ipk">' + list.map(p => {
        const own = owned(p);
        return `<div class="ipc perk${p.myth ? ' myth' : ''}${p.skins && p.skins.length > 1 ? ' big' : ''}"><div class="pico">${p.icon}</div><h3>${L(p.cs, p.en)}</h3><div class="ds">${L(p.dcs, p.den)}</div><ul>
          ${p.gems ? li(gi, fmt(p.gems) + ' ' + L('drahokamů', 'gems')) : ''}
          ${p.boost ? li('⚡', L('2× příjem na ', '2× income for ') + p.boost + ' h') : ''}
          ${p.gold ? li(ci, fmt(goldFor(p.gold)) + ' ' + L('zlaťáků', 'gold')) : ''}
          ${p.skins && p.skins.length === 1 && !p.myth ? li('👑', L(SKN[p.skins[0]][0], SKN[p.skins[0]][1]), 'sk') : ''}
          </ul>${own ? `<button class="btn" disabled>✔ ${L('Vlastníš', 'Owned')}</button>` : `<button class="btn gold" data-b="${p.id}">${p.price}</button>`}</div>`;
      }).join('') + '</div>';
    }
    m.querySelector('#ishB').innerHTML = `<div class="itabs">${tabs.map(([id, ic, n]) => `<button class="${tab === id ? 'on' : ''}" data-t="${id}">${ic} ${n}</button>`).join('')}</div>` + body +
      `<p class="ishnote">${L('Platba probíhá přes Google Play. Odměny se připíšou ihned po zaplacení. Hrdiny najdeš v šatníku.', 'Payment is handled by Google Play. Rewards are added right after payment. Find heroes in the wardrobe.')}</p>`;
    m.querySelectorAll('[data-b]').forEach(b => b.onclick = () => buy(ALL.find(z => z.id === b.dataset.b), b));
    m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); m.querySelector('.body').scrollTop = 0; });
  }
  function open() { if (!X()) return; render(); m.classList.add('on'); try { X().snd('open'); } catch (e) {} }
  function burst() {
    for (let i = 0; i < 26; i++) {
      const e = document.createElement('div'); e.className = 'icfx'; e.textContent = i % 3 ? '💎' : '✨';
      e.style.left = (innerWidth / 2) + 'px'; e.style.top = (innerHeight / 2) + 'px';
      const a = Math.random() * 6.28, d = 120 + Math.random() * 260;
      e.style.setProperty('--dx', Math.cos(a) * d + 'px'); e.style.setProperty('--dy', Math.sin(a) * d + 'px'); e.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      document.body.appendChild(e); setTimeout(() => e.remove(), 1400);
    }
  }
  function hook() {
    const g = document.getElementById('hGem');
    if (!g || !X()) return setTimeout(hook, 500);
    const pl = document.createElement('span'); pl.className = 'gplus'; pl.textContent = '+'; g.appendChild(pl);
    g.addEventListener('pointerdown', e => { e.stopPropagation(); }, true);
    g.addEventListener('click', e => { e.stopPropagation(); open(); });
    const sd = document.getElementById('side');
    if (sd && !document.getElementById('bShop')) { const b = document.createElement('button'); b.className = 'mb'; b.id = 'bShop'; b.textContent = '🛒'; b.title = 'Shop'; b.addEventListener('click', e => { e.stopPropagation(); open(); }); sd.insertBefore(b, sd.firstChild); }
    setTimeout(restore, 3000);
  }
  window.ICShop = { open };
  hook();
})();
