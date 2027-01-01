# Castle Merge: fixes from the closed-test feedback (day 1 and 2)
import sys
p=sys.argv[1];s=open(p,encoding='utf8').read()
def r(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n:raise SystemExit(f'{c}x: {a[:140]}')
    s=s.replace(a,b)
# 1) a merged soldier is always stronger than the two it was made of (and than one of every lower level together)
r("TIERS.forEach((T, i) => { T.en","/* síla za sekundu roste na každé úrovni 2,16× – spojení se vždy vyplatí */\nTIERS.forEach((T, i) => { T.dmg = Math.round(6 * Math.pow(2.16, i) / T.rate * 10) / 10; });\nTIERS.forEach((T, i) => { T.en")
r("90 * Math.pow(1.85, tier)","240 * Math.pow(2.02, tier)")
# 2) each kind has its own price: a mixed army costs the same as before, spamming one kind costs more
r("function buyCost() { return Math.max(1, Math.round(10 * (3 + B.L * 0.35) / 3.35 * Math.pow(1.075, B.buys) *","function buyCost(kind) { return Math.max(1, Math.round(10 * (3 + B.L * 0.35) / 3.35 * Math.pow(1.04, B.buys) * Math.pow(1.045, B.bk[kind === 'melee' ? 'melee' : 'ranged']) *")
r("buys: 0, starT: 12,","buys: 0, bk: { melee: 0, ranged: 0 }, starT: 12,")
r("""    const cost = buyCost();
    // naverbuje""","""    const cost = buyCost(want);
    // naverbuje""")
r("B.coins -= cost; B.buys++;","B.coins -= cost; B.buys++; B.bk[kind]++;")
r("buyCost: () => (B ? buyCost() : 0)","buyCost: k0 => (B ? buyCost(k0) : 0)")
r("""    const cost = Game.buyCost();
    if (hudCache.bcost !== cost) { hudCache.bcost = cost; document.querySelectorAll('.bcost').forEach(e => e.textContent = '🪙 ' + fmt(cost)); }
    document.querySelectorAll('.buy').forEach(bb => bb.classList.toggle('cant', B.coins < cost));""","""    for (const [id, kd] of [['bbuyM', 'melee'], ['bbuyR', 'ranged']]) { const cost = Game.buyCost(kd); if (hudCache[id] !== cost) { hudCache[id] = cost; const e = document.querySelector('#' + id + ' .bcost'); if (e) e.textContent = '🪙 ' + fmt(cost); } }""")
r("""{ const c = Game.buyCost(); document.querySelectorAll('.buy').forEach(bb => bb.classList.toggle('cant', B.coins < c)); }""","""for (const [id, kd] of [['bbuyM', 'melee'], ['bbuyR', 'ranged']]) { const e = document.getElementById(id); if (e) e.classList.toggle('cant', B.coins < Game.buyCost(kd)); }""")
# swordsmen hold the line: more health, stronger blow that also hits demons next to the target, and they reach flyers above them
r("        hitDemon(tg, T.dmg * 2.1 * dmul * (1 + sb.d / 100) * (isCrit ? 2.5 : 1), isCrit, 'slash');","""        const md = T.dmg * MELEE_DMG * dmul * (1 + sb.d / 100) * (isCrit ? 2.5 : 1);
        for (const m of B.demons.slice()) if (m !== tg && m.hp > 0 && Math.abs(m.x - tg.x) < 75 && Math.abs(m.y - tg.y) < CELL * 0.9) hitDemon(m, md * 0.5, false, 'slash');
        hitDemon(tg, md, isCrit, 'slash');""")
r("if (m.hp <= 0 || m.d.fly) continue;\n          const dx","if (m.hp <= 0) continue;\n          const dx")
r("function meleeHp(tier) {","const MELEE_DMG = 4;\n  function meleeHp(tier) {")
# 3) demons are drawn on a bigger canvas, wings and horns are no longer cut off
r("""    const c = mk(size, size), x = c.getContext('2d');
    x.scale(size / 100, size / 100); x.lineJoin = 'round'; x.lineCap = 'round';
    const col = tint || d.col;""","""    const c = mk(size * 1.6, size * 1.6), x = c.getContext('2d');
    x.scale(size / 100, size / 100); x.translate(30, 30); x.lineJoin = 'round'; x.lineCap = 'round';
    const col = tint || d.col;""")
r("cx.drawImage(dimg, -size / 2, -size * 0.92, size, size);","cx.drawImage(dimg, -size * 0.8, -size * 1.22, size * 1.6, size * 1.6);",2)
r("cx.drawImage(img, -size / 2, -size * 0.92, size, size);","cx.drawImage(img, -size * 0.8, -size * 1.22, size * 1.6, size * 1.6);",2)
# 4) an ad that does not load never freezes the battle
r("if (name === 'android' && window.BWAdMob && BWAdMob.available()) { BWAdMob.rewarded().then(ok => resolve(done(ok))); return; }","""if (name === 'android' && window.BWAdMob && BWAdMob.available()) {
          UI.adWait(true);
          BWAdMob.rewarded({ wait: 8000, onShow: () => UI.adWait(false) }).then(ok => ok, () => false).then(ok => { UI.adWait(false); if (!ok) UI.toast(L('Reklama teď není k dispozici', 'No ad available right now')); resolve(done(ok)); });
          return;
        }""")
r("function pauseMenu() {","""function adWait(on) {
    let e = document.getElementById('adwait');
    if (!on) { if (e) e.remove(); return; }
    if (e) return;
    e = el(`<div id="adwait" class="fakead"><div><b>${L('Načítám reklamu…', 'Loading the ad…')}</b><div class="bar"><i></i></div></div></div>`);
    document.getElementById('ui').appendChild(e);
  }
  function pauseMenu() {""")
# hra se po reklamě vždy rozběhne, i když hráč mezitím odešel z aplikace
r("""        Game.pause(false);
        if (ok && Game.B)""","""        if (document.getElementById('modal').classList.contains('hide')) Game.pause(false);
        if (ok && Game.B)""")
# 5) the game fills every phone and tablet, no bars at the sides
r("  const W = 1280, H = 720;\n","  let W = 1280, H = 720;                    // W = šířka od levého okraje desky k pravému okraji displeje\n  let GX = 0, OY = 0, TW = 1280, TH = 720;  // odsazení (výřez displeje, tablety) a celé plátno\n")
r("x: (e.clientY - rect.top) / rect.height * W, y: (1 - (e.clientX - rect.left) / rect.width) * H }","x: (e.clientY - rect.top) / rect.height * TW - GX, y: (1 - (e.clientX - rect.left) / rect.width) * TH - OY }")
r("x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H }","x: (e.clientX - rect.left) / rect.width * TW - GX, y: (e.clientY - rect.top) / rect.height * TH - OY }")
r("cx.drawImage(Art.battlefield(B.world, W, H, { top: LANE_TOP, bot: LANE_BOT, fieldX: FIELD_X }), 0, 0);","cx.drawImage(Art.battlefield(B.world, TW, TH, { top: LANE_TOP + OY, bot: LANE_BOT + OY, fieldX: FIELD_X + GX }), 0, 0);\n    cx.translate(GX, OY);")
r("cx.fillStyle = 'rgba(255,255,255,' + (B.flash * 3) + ')'; cx.fillRect(0, 0, W, H);","cx.fillStyle = 'rgba(255,255,255,' + (B.flash * 3) + ')'; cx.fillRect(-GX, -OY, TW, TH);")
r("cx.fillRect(FIELD_X, 0, W - FIELD_X, H);","cx.fillRect(FIELD_X, -OY, TW - GX - FIELD_X, TH);",2)
r("const tx = 1095, ty = 38;","const tx = W - 185, ty = 38 - OY;")
r("if (q.y > H + 20) { q.y = -20; q.x = rnd(0, W); }","if (q.y > H + OY + 20) { q.y = -OY - 20; q.x = rnd(-GX, W); }")
# démoni jdou na širším displeji delší cestu, proto o to rychleji – obtížnost zůstává stejná
r("spd: d.spd * rnd(0.9, 1.1),","spd: d.spd * rnd(0.9, 1.1) * (W - FIELD_X) / (1280 - FIELD_X),")
i=s.index("  function resize() {\n    const R = window.__cmRot()");j=s.index("  /* ---------- scéna v menu",i)
s=s[:i]+"""  function resize() {
    const R = window.__cmRot(), vw = R ? window.innerHeight : window.innerWidth, vh = R ? window.innerWidth : window.innerHeight;
    let sl = 0, sr = 0;                       // výřez displeje (Android aplikace)
    try { if (window.BWInsets && !R) { const q = BWInsets.get().split(',').map(Number); sl = q[0] || 0; sr = q[2] || 0; } } catch (e) {}
    k = Math.min((vw - sl - sr) / 1280, vh / 720);
    TW = vw / k; TH = vh / k; GX = sl / k; OY = (TH - 720) / 2; W = TW - GX; H = 720;
    dpr = Math.min(window.devicePixelRatio || 1, S && S.settings.quality === 'low' ? 1 : 2);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const ui = document.getElementById('ui');
    ui.style.width = (vw - sl - sr) / k + 'px'; ui.style.left = sl + (vw - sl - sr) / 2 + 'px';
    ui.style.setProperty('--oy', OY + 'px'); ui.style.setProperty('--ox', Math.max(sl, sr) / k + 'px');
    ui.style.transform = 'translate(-50%,-50%) scale(' + k + ')';
  }

"""+s[j:]
r("  function drawMenu(t) {\n","  function drawMenu(t) {\n    const MX0 = (GX + TW - (TW - GX - (parseFloat(document.getElementById('ui').style.width) || TW))) / 2 - 640;\n")
r("cx.drawImage(menu.map ? Art.background(menu.world, W, H) : Art.skyBase(menu.world, W, H), 0, 0);","cx.drawImage(menu.map ? Art.background(menu.world, TW, TH) : Art.skyBase(menu.world, TW, TH), 0, 0);\n    cx.translate(0, OY);")
r("const bx = (q.x + t * q.v) % (W + 80) - 40,","const bx = (q.x + t * q.v) % (TW + 80) - 40,")
r("cx.save(); cx.translate(0, fy);","cx.save(); cx.translate(MX0, fy);")
r("x = m.x + Math.sin(t * 0.7 + m.y) * 20,","x = m.x * TW / 1280 + Math.sin(t * 0.7 + m.y) * 20,")
r("const key = 'sky' + wi + w; if","const key = 'sky' + wi + '_' + w + '_' + h; if")
s=s.replace("glow(x, 640, 250, 380, '#ffd0a0', 0.5); ell(x, 640, 232, 150, 150);","x.save(); x.translate(w / 2 - 640, (h - 720) / 2); glow(x, 640, 250, 380, '#ffd0a0', 0.5); ell(x, 640, 232, 150, 150);",1)
i=s.index("    [[130, 330, 0.34, 11], [1150, 320, 0.36, 12]");s=s[:i]+"    x.restore();\n"+s[i:].replace("[1150, 320, 0.36, 12]","[w - 130, 320, 0.36, 12]",1)
r(".herotap{position:absolute;left:560px;",".herotap{position:absolute;left:calc(50% - 80px);")
i=s.index("</style>");s=s[:i]+"""
.map{background:none}
/* překryvy sahají až k okraji displeje (výřez, tablety) */
#screen,#modal,#reward,.fakead{inset:calc(var(--oy,0px)*-1 - 1px) calc(var(--ox,0px)*-1 - 1px);border:solid transparent;border-width:calc(var(--oy,0px) + 1px) calc(var(--ox,0px) + 1px);background-origin:border-box!important;background-clip:border-box!important;background-repeat:no-repeat}
#screen{overflow:visible;clip-path:inset(0)}#screen::before{inset:calc(var(--oy,0px)*-1 - 1px) calc(var(--ox,0px)*-1 - 1px)!important}
.top,.bt-top{top:calc(var(--oy,0px)*-1);left:calc(var(--ox,0px)*-1);right:calc(var(--ox,0px)*-1);padding-left:calc(18px + var(--ox,0px));padding-right:calc(18px + var(--ox,0px))}
.nav,.bt-bot{bottom:calc(var(--oy,0px)*-1);left:calc(var(--ox,0px)*-1);right:calc(var(--ox,0px)*-1);padding-left:calc(18px + var(--ox,0px));padding-right:calc(18px + var(--ox,0px))}
#adwait .bar i{width:100%;animation:clp 1s infinite}
"""+s[i:]
a="return { ";i=s.rindex("startBattle",0,s.index("   Start hry"));
k=s.rindex("return {",0,s.index("   Start hry"));s=s[:k]+"return { adWait,"+s[k+8:]
open(p,'w',encoding='utf8').write(s);print('ok')
