# 42: realistic drag strip (light, shadows, asphalt, barriers, fence, stands), 900/1600/2000 m, story, clear smaller chests
import sys,base64,re
p=sys.argv[1];s=open(p,encoding='utf8').read()
def esc(t):return ''.join(c if ord(c)<128 else '\\u%04x'%ord(c) for c in t)
def r(a,b,n=1):
    global s
    A=a;a=esc(a)
    if a not in s:a=''.join(c if ord(c)<128 else '\\x%02X'%ord(c) if ord(c)<256 else '\\u%04X'%ord(c) for c in A)
    c=s.count(a)
    if c!=n:raise SystemExit(f'{c}x: {a[:150]}')
    s=s.replace(a,esc(b))
def cut(a,b,new):
    global s
    a,b=esc(a),esc(b);assert s.count(a)==1,(s.count(a),a);i=s.index(a);j=s.index(b,i);s=s[:i]+esc(new)+s[j:]
cut('z9DT=(o,s,a,w)=>{',',\nz9DO=n=>',open('/home/claude/rally/strip.js').read().strip() if len(sys.argv)<3 else open(sys.argv[2]).read().strip())
# light: the sun stands behind the viewer, so cars are lit and every shadow falls across the strip
r('t>4&&(o=2000);_e=dm(i,','t>4&&(o=z9DL(n,t),i={...i,sun:z9SN(i)});_e=dm(i,')
r('let e=n+"-"+(t>4?5:t)+"-"+is,i=ti[n];','let e=n+"-"+(t>4?"d"+z9DL(n,t)+(Dt.ds?.fin?"f":""):t)+"-"+is,i=ti[n];')
r('W.sp=[s.r*r+.02,s.g*r+.02,s.b*r+.03]','W.sp=t>4?[.62*r+.03,.62*r+.03,.64*r+.03]:[s.r*r+.02,s.g*r+.02,s.b*r+.03]')
r('let Rt=[1024,2048,3072,4096][e];','let Rt=[t.dr?2048:1024,2048,3072,4096][e];')
r('let et=at?11:62;','let sv=t.dr&&!at&&Dt.set.dcam,et=at?11:t.dr?(sv?24:40):62;')
r('$.shadow.normalBias=at?.018:.06,$.shadow.radius=at?3.5:2.5','$.shadow.normalBias=at?.018:t.dr?.03:.06,$.shadow.radius=at?3.5:t.dr?2:2.5')
r('(vt+(at?0:26))','(vt+(at?0:t.dr?(sv?3:30):26))')
r('g=e.road.k==="asphalt",h=g?','g=e.road.k==="asphalt"||W.ty==="drag",h=g?')
r('rl.add(d,p,_e.tr.prof(t.s+m,t.d+d*.78)+.035,','rl.add(d,p,_e.tr.prof(t.s+m,t.d+d*.78)+(W.ty==="drag"?.085:.035),')
r('let r=W.mode==="race"?Lt((t.sp-26)/42)*.62+(t.nosOn?.7:0):0;','let r=W.mode==="race"?W.ty==="drag"?(Dt.set.dcam?0:Lt((t.sp-40)/60)*.28+(t.nosOn?.35:0)):Lt((t.sp-26)/42)*.62+(t.nosOn?.7:0):0;')
r('for(let At of[o.start+4,o.fin])if(!n.moon)','t.dr&&z9DV(o,b,r,n);for(let At of t.dr?[]:[o.start+4,o.fin])if(!n.moon)')
r('y=(At,wt)=>P.some(','y=(At,wt)=>t.dr&&(wt<0&&wt>-24||wt>0&&wt<15.5)||P.some(')
r('for(let At=230;At<o.fin-60;At+=330+r()*200)P.push([At,r()<.5?-1:1]);','for(let At=230;At<o.fin-60;At+=330+r()*200)P.push([At,t.dr?1:r()<.5?-1:1]);')
r('...(t.dr?[500,1e3,1500].map(','...(t.dr?({900:[300,600],1600:[400,800,1200]}[t.len]||[500,1e3,1500]).map(')
r('if(n.sea&&vt>30)continue;','if(n.sea&&vt>30||t.dr&&vt>-19&&vt<15.5)continue;')
r('ao.intensity=i.night||i.glow?i.moon?120:210:0;','ao.intensity=i.night||i.glow?(i.moon?120:210)*(t>4?.3:1):0;')
exec(open('/home/claude/rally/story42.py').read()) if __import__('os').path.exists('/home/claude/rally/story42.py') else None
open(p,'w',encoding='utf8').write(s);print('ok 42')
