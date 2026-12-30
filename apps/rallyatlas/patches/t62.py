import os
from playwright.sync_api import sync_playwright as P
h=open('v42.html').read();open('v42t.html','w').write(h.replace('window.G=W;','window.G=W;Object.assign(window,{it,fo,ce,m1,rr,z9YS,z9Y,qm,V7,z9DO});'))
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,locale='cs-CZ').new_page()
    g.on('pageerror',lambda e:print('PE',str(e)[:300],(e.stack or '')[:300]))
    g.goto('file://'+os.getcwd()+'/v42t.html');g.wait_for_function('window.G&&G.ready',timeout=70000)
    g.evaluate('it.tut=1;it.set.q=0');J=lambda q:g.evaluate('q=>document.querySelector(q).click()',q)
    J('[data-a=drag]');g.wait_for_timeout(1800);g.screenshot(path='s1.png')
    n=0
    while g.evaluate('!!document.querySelector(".sty")'):
        J('.sty [data-s=nx]');n+=1
        if n in(5,):g.wait_for_timeout(1700);g.screenshot(path='s2.png')
    print('kliků',n,g.evaluate('JSON.stringify(it.ds)'));g.wait_for_timeout(600);g.screenshot(path='s3.png')
    J('[data-a=ddi][data-v="1600"]');g.wait_for_timeout(600);g.screenshot(path='s4.png')
    race='''()=>{G.cd=.01;for(let i=0;i<9000&&!G.end;i++){const D=G.p.D;if(!D.g)D.rr=.7;else{if(D.g<6&&D.r>.92)G.input.sh=1;G.input.n=D.g>5?1:0}adv0(1/60)}for(let i=0;i<190;i++)adv0(1/60);return [G.wd.tr.len,G.t,G.fpos]}'''
    for t in(5,6,7,8,9):
        J('[data-a=ddi][data-v="%d"]'%{5:900,6:1600,7:2000,8:900,9:2000}[t]);g.wait_for_timeout(300)
        J(f'.dsc[data-i="{t}"]');g.wait_for_timeout(500)
        if t==9:g.wait_for_timeout(1200);g.screenshot(path='s5.png');J('.sty [data-s=sk]')
        g.wait_for_function('G.mode=="race"&&!!document.querySelector(".dta")&&document.querySelector("#ld").hidden',timeout=40000);print(t,g.evaluate(race));g.wait_for_timeout(1300)
        if t==9:
            g.wait_for_timeout(900);g.screenshot(path='s6.png');print('po',g.evaluate('!!document.querySelector(".sty")'));J('.sty [data-s=sk]')
        if t==5:g.screenshot(path='s7.png');J('[data-a=chall]');g.wait_for_timeout(3800);g.screenshot(path='s8.png')
        g.evaluate('document.querySelectorAll(".chs").forEach(q=>q.remove())');J('#ui [data-a=drag]');g.wait_for_timeout(500)
    print(g.evaluate('JSON.stringify([it.ds,it.db,z9DO(1),z9DO(2)])'))
    g.evaluate('fo("home")');g.wait_for_timeout(900);g.screenshot(path='s9.png')
    g.evaluate('z9Y(["e"])');g.wait_for_timeout(300);[J('.sty [data-s=nx]') for _ in range(4)];g.wait_for_timeout(900);g.screenshot(path='s10.png');b.close()
