from playwright.sync_api import sync_playwright as P
import os,sys
h=open('v41.html').read();open('v41t.html','w').write(h.replace('window.G=W;','window.G=W;Object.assign(window,{Tc,it,ti,io,zs,Sr,Ie,z9DN,z9DS,z9SH,z9LA,z9DQ,qr,Qe,fo,ce,z9DO,rr});'))
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,locale='cs-CZ').new_page()
    g.on('pageerror',lambda e:print('PE',str(e)[:300],(e.stack or '')[:200]))
    g.goto('file://'+os.getcwd()+'/v41t.html');g.wait_for_function('window.G&&G.ready',timeout=70000)
    print(g.evaluate('''()=>{const run=(e,sk,mode)=>{const D=z9DN(e);z9LA(D,sk>.9?.7:sk>.5?.5:.95);let s=57,t=0,at=.93,no=2.6,mx=0,tm=0;for(;s<2060&&t<120;t+=1/60){const ni=mode?no>0&&D.g>5&&(no-=1/60,1):0;z9DS(D,1/60,ni);if(D.g<6&&D.w<=0&&(D.r>=(sk>.9?.93:sk>.5?.82:.66)||D.lim>.2))z9SH(D);s+=D.v/60;if(D.g==6&&!tm)tm=t}return [t.toFixed(2),Math.round(D.v*3.67),tm.toFixed(1)].join('/')};
      const o=[];for(const i of [0,5,10,20,35,50,65,80,99]){const c=Sr[i],e=zs(c,0,-1);o.push(['car',i,e.vm.toFixed(1),e.ac.toFixed(1),run(e,1,1),run(e,.6,1),run(e,.3,0)].join(' '))}
      for(const q of [0,1,4,5,9,14,19,24,29,39,49,59]){const R=z9DQ(q/5|0,q%5+5);o.push(['riv',q,R.vm.toFixed(1),R.ac.toFixed(1),R.sk.toFixed(2),run(R,R.sk>.7?1:.6,1)].join(' '))}return o.join('\\n')}'''))
    g.evaluate('it.tut=1');g.screenshot(path='f0.png')
    g.evaluate('document.querySelector("[data-a=drag]").click()');g.wait_for_timeout(1500);g.screenshot(path='f1.png')
    for v in (0,1):
        g.evaluate(f'it.set.dcam={v};fo("drag")');g.wait_for_timeout(300)
        g.evaluate('document.querySelector(".dsc[data-a=race]").click()');g.wait_for_function('G.mode=="race"&&G.ty=="drag"&&document.querySelector(".dlt")');g.wait_for_timeout(300)
        g.evaluate('''()=>{window.go=(T,fn)=>{for(let i=0;i<T*60;i++){fn&&fn();adv0(1/60)}adv(1/60)};window.bot=()=>{const D=G.p.D;if(!D.g)G.gsp=(D.rr||0)<.7?1:0;else{if(D.g<6&&D.r>.92)G.input.sh=1;G.input.n=D.g>5?1:0}};G.cd=5;go(2.4,bot)}''');g.screenshot(path=f'g{v}1.png')
        g.evaluate('go(3,bot)');g.screenshot(path=f'g{v}2.png');g.evaluate('go(9,bot)');g.screenshot(path=f'g{v}3.png')
        if v==0:g.evaluate('go(6,bot)');g.screenshot(path='g04.png')
        print(g.evaluate('''()=>{let k=0;while(!G.end&&k++<6000){bot();adv0(1/60)}go(2.7);return JSON.stringify([G.t,G.fpos,G.lk,G.p.D.ok,G.top*3.67,G.riv[0].ft,G.riv[0].s-G.p.s,G.cf&&G.cf.top])}'''))
        g.wait_for_timeout(1500);g.screenshot(path=f'g{v}5.png');g.evaluate('document.querySelector(".chs")?.remove()')
        g.evaluate('document.querySelector("#ui [data-a=drag]").click()');g.wait_for_timeout(1200)
    g.screenshot(path='f2.png');b.close()
