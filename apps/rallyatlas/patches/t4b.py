from playwright.sync_api import sync_playwright as P
import os
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,locale='cs-CZ').new_page()
    er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:er.append(m.text[:200]) if m.type=='error' else None)
    g.goto('file://'+os.getcwd()+'/v39.html');g.wait_for_function('window.G&&G.ready',timeout=240000)
    cl=lambda q:(g.evaluate('q=>{const e=document.querySelector(q);if(!e)throw Error("no "+q);e.click()}',q),g.wait_for_timeout(2500))
    lk=lambda:g.evaluate('[G.pv&&G.pv.n,document.querySelector(".pvb")?.innerText,document.querySelector(".coins:last-child b")?.innerText]')
    cl('[data-a=garage]');g.evaluate("()=>{}")
    cl('[data-a=tab][data-k=body]');cl('[data-a=ext][data-i="5"]');print('ext',lk())
    cl('[data-a=tab][data-k=parts]');cl('[data-a=slot][data-k=tyr]');cl('[data-a=buyp]');print('tyr',lk(),g.evaluate('document.querySelector(".toast")?.innerText'))
    cl('[data-a=tab][data-k=paint]');cl('[data-a=opt][data-i="9"]');cl('[data-a=opt].on');print('back to own',lk())
    cl('[data-a=opt][data-i="9"]');print('try',lk());cl('[data-a=home]');cl('[data-a=race]');g.wait_for_timeout(6000);print('race',g.evaluate('[G.mode,G.pv]'),er);g.screenshot(path='race.png');b.close()
