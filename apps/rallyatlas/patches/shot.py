import sys,os
from playwright.sync_api import sync_playwright as P
# args: file list "world,t,dcam,seconds,name"
h=open('v42.html').read();open('v42t.html','w').write(h.replace('window.G=W;','window.G=W;Object.assign(window,{it,fo,ce,m1,rr});'))
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_context(viewport={'width':844,'height':390},device_scale_factor=1.5,has_touch=True,is_mobile=True,locale='cs-CZ').new_page()
    g.on('pageerror',lambda e:print('PE',str(e)[:300]))
    g.goto('file://'+os.getcwd()+'/v42t.html');g.wait_for_function('window.G&&G.ready',timeout=70000)
    g.evaluate('it.tut=1;it.set.q=0;for(let n=0;n<12;n++)for(let t=5;t<10;t++)it.st[n+"-"+t]=2;it.ds={skip:1,seen:{}}')
    for a in sys.argv[1:]:
        n,t,c,T,name=a.split(',')
        g.evaluate(f'()=>{{it.set.dcam={c};document.querySelector(".sty")?.remove();m1({n},{t})}}');g.wait_for_function(f'G.mode=="race"&&G.wi=={n}&&G.st=={t}&&!!document.querySelector(".dta")&&document.querySelector("#ld").hidden',timeout=60000)
        g.evaluate(f'()=>{{G.cd=.01;const D=G.p.D;for(let i=0;i<{float(T)*60};i++){{if(!D.g)D.rr=.7;if(D.g&&D.g<6&&D.r>.92)G.input.sh=1;adv0(1/60)}};if({T}==0)G.cd=3;adv(1/60)}}');g.screenshot(path=name+'.png')
        if a==sys.argv[1]:print(g.evaluate('''()=>{let c=0,n=0,sn;G.me.g.traverse(o=>{if(o.isMesh){n++;o.castShadow&&c++}});return JSON.stringify([n,c,G.me.sh.visible,G.wd.sun.position.toArray().map(x=>+x.toFixed(1)),G.wd.sun.target.position.toArray(),[G.p.x,G.p.y,G.p.z],G.wd.sun.shadow.camera.right,G.fps])}'''))
    b.close()
