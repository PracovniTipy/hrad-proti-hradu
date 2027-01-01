import os,sys,json
from playwright.sync_api import sync_playwright as P
def prep(f):
    s=open(f,encoding='utf8').read().replace("portal:'android'","portal:'web'")
    s=s.replace("'use strict';\n\n(function boot() {","window.T={UP:UPGRADES.map(u=>u.id),Game,UI,Art,TIERS,get S(){return S}};\n(function boot() {",1)
    s=s.replace("return { menuScene, init,","return { __u: update, menuScene, init,",1)
    open('sim_'+f,'w',encoding='utf8').write(s);return 'sim_'+f
JS='''([pol,L,up])=>{const G=T.Game,S=T.S;S.tutorial=9;S.autoMerge=false;S.settings.quality='low';
 for(const k of T.UP)S.up[k]=up;let w=0,win=0,N=16,wl=0;
 for(let n=0;n<N;n++){G.start({level:L});const B=G.B;let i=0,k=0;
  while(!B.over&&i<60*900){G.__u(1/30);i++;if(i%15==0){const a=pol=='mix'?(k%2?'melee':'ranged'):pol;
    if(B.coins>=G.buyCost(a)){const c=B.buys;G.buy(a);if(B.buys!=c)k++;else k+=pol=='mix'?1:0}
    for(const q of['melee','ranged'])if(G.canMerge(q))G.mergeAll(q)}}
  w+=B.wave;win+=B.wall>0&&B.over?1:0;wl+=Math.max(0,B.wall/B.wallMaxV)}
 G.stop();return [(w/N).toFixed(1),win+'/'+N,(wl/N).toFixed(2)]}'''
with P() as p:
    b=p.chromium.launch()
    for f in sys.argv[1:]:
        g=b.new_page(viewport={'width':1280,'height':720});g.on('pageerror',lambda e:print('PE',str(e)[:200]))
        g.goto('file://'+os.getcwd()+'/'+prep(f));g.wait_for_timeout(1000)
        print(f,g.evaluate('T.TIERS.map(t=>+(t.dmg*t.rate).toFixed(0))'),g.evaluate('JSON.stringify(T.S.up||T.S.upgrades)'))
        for L,up in((1,0),(3,1),(5,2),(10,5),(20,9),(40,15)):
            print(' L',L,{q:g.evaluate(JS,[q,L,up]) for q in('ranged','mix')},flush=True)
    b.close()
