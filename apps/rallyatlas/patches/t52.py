from playwright.sync_api import sync_playwright as P
import os
h=open('v41.html').read();open('v41t.html','w').write(h.replace('window.G=W;','window.G=W;Object.assign(window,{it,cr,cl,fC,Tm});'))
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,locale='cs-CZ').new_page()
    g.on('pageerror',lambda e:print('PE',str(e)[:300]))
    g.goto('file://'+os.getcwd()+'/v41t.html');g.wait_for_function('window.G&&G.ready',timeout=70000)
    g.evaluate('it.tut=1;it.set.q=0;for(let n=0;n<12;n++)for(let t=5;t<10;t++)it.st[n+"-"+t]=2;document.querySelector("[data-a=race]").click()');g.wait_for_function('G.mode=="race"')
    print('normal',g.evaluate('[G.ty,G.wd.tr.len,G.wd.tr.corners.length,!!document.querySelector(".dta"),G.p.dg===undefined]'))
    g.evaluate('G.cd=0;G.input.u=1;for(let i=0;i<240;i++)adv0(1/60)');print(g.evaluate('[G.p.gear,G.p.sp]'))
    g.evaluate('document.querySelector("[data-a=pause]").click()');g.wait_for_timeout(200);g.evaluate('document.querySelector("[data-a=quit]").click()');g.wait_for_timeout(700);g.evaluate('document.querySelector("[data-a=home]").click()');g.wait_for_timeout(700);g.evaluate('document.querySelector("[data-a=drag]").click()');g.wait_for_timeout(300)
    f=[]
    for n in range(1,12):
        g.evaluate(f'document.querySelector("[data-a=dwo][data-w=\\"{n}\\"]").click()');g.evaluate(f'it.set.dcam={n%2};document.querySelector(".dsc[data-i=\\"9\\"]").click()')
        g.wait_for_function(f'G.mode=="race"&&G.wi=={n}&&G.ty=="drag"&&!!document.querySelector(".dta")',timeout=30000)
        if n==1:
            bx=g.locator('.dga').bounding_box();g.evaluate('G.cd=5.5');g.mouse.move(bx['x']+30,bx['y']+60);g.mouse.down();g.evaluate('for(let i=0;i<20;i++)adv0(1/60)');print('pedal',g.evaluate('[G.gsp,G.p.D.rr,G.p.D.g]'));g.mouse.up();print(g.evaluate('G.gsp'))
            g.evaluate('G.p.D.rr=.95;G.cd=0;for(let i=0;i<200;i++)adv0(1/60)');print('spin',g.evaluate('[G.lk,G.p.D.g,G.p.D.v]'));g.keyboard.press('ArrowUp');g.evaluate('for(let i=0;i<5;i++)adv0(1/60)');print('key shift',g.evaluate('G.p.D.g'))
            bx=g.locator('.dsh').bounding_box();g.evaluate('for(let i=0;i<60;i++)adv0(1/60)');g.mouse.move(bx['x']+60,bx['y']+60);g.mouse.down();g.mouse.up();g.evaluate('for(let i=0;i<5;i++)adv0(1/60)');print('tap shift',g.evaluate('G.p.D.g'))
        g.evaluate('()=>{G.cd=0;const D=G.p.D;for(let i=0;i<520;i++){if(!D.g)D.rr=.7;if(D.g&&D.g<6&&D.r>.92)G.input.sh=1;adv0(1/60)}adv(1/60)}');g.screenshot(path=f'w{n}.png');f.append(f'w{n}.png')
        g.evaluate('document.querySelector("[data-a=pause]").click()');g.wait_for_timeout(100);g.evaluate('document.querySelector("[data-a=quit]").click()');g.wait_for_timeout(300)
    b.close()
