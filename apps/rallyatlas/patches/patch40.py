# 40: camera fitted to every car, 2 km straights with shifting by the up arrow
import sys
p=sys.argv[1];s=open(p,encoding='utf8').read()
def r(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n:raise SystemExit(f'{c}x: {a[:110]}')
    s=s.replace(a,b)
# ---------- track
r('this.corners=[],this.big=[];let f=[.17,.44,.71];','this.corners=[],this.big=[];const ST=2080,q0=.16+(e*37%11)/11*.42;let f=[.17,.44,.71];')
r('for(;a<r-90;){let d=22','for(;a<r-90;){if(!this.str&&a*Ye-60>q0*(i-ST)){this.str={a:a*Ye,b:a*Ye+ST};a+=ST/Ye}let d=22')
r('a*Ye-60>f[m]*i&&','a*Ye-60-(this.str?ST:0)>f[m]*(i-ST)&&')
r('(1-Vt(this.fin-120,this.fin,d)*.8);','(1-Vt(this.fin-120,this.fin,d)*.8)*(1-(t.moon?.95:.8)*(this.str?Vt(this.str.a-40,this.str.a+90,d)*(1-Vt(this.str.b-90,this.str.b+30,d)):0));')
r('for(let c of this.big)d>c-130&&d<c+300&&(p=0);','for(let c of this.big)d>c-130&&d<c+300&&(p=0);this.str&&d>this.str.a-70&&d<this.str.b+30&&(p=0);')
r('let o=(io[t]==="time"?2100:2350)+t*120+n*22;','let o=(io[t]==="time"?2100:2350)+t*120+n*22+2080;')
r('W.gold=t.len/(46*W.ease)','W.gold=(t.len-2080)/(46*W.ease)+2080/(57*W.ease)')
# ---------- shifting on the straight
r('t.nosOn=C;let B=(e.vm+(C?e.nb:0))','t.nosOn=C;let G=z9DG(n,t,e,p,a,f,C,i,b);G&&(u=f?0:1);let B=(e.vm+(C?e.nb:0))')
r('b||((u||C)&&(p+=(e.ac','b||(G?p=G.p:(u||C)&&(p+=(e.ac')
r('mt!==t.gear&&(mt>t.gear','t.dg&&(mt=t.dg.g+1);mt!==t.gear&&(mt>t.gear')
r('t.rpm=dn(t.rpm,Lt((Z-_[mt-1])','t.rpm=dn(t.rpm,t.dg?Lt(.3+.68*t.dg.r):Lt((Z-_[mt-1])')
r('yt=Math.min($.base*pt,','yt=Math.min($.base*pt*z9DR($.s,i),')
r('function I7(n){let t=W.p','''var z9DK=[0,.2,.38,.55,.71,.86,1],z9DA=[0,2.4,2,1.75,1.55,1.4,1.1],z9DR=(s,i)=>{let Z=i.str;if(!Z)return 1;let q=(s-Z.a)/1740;return q>0&&q<1?1+.4*Vt(0,.62,q):1};
function z9DG(n,t,e,p,a,f,C,i,air){let Z=i.str;if(!(a&&Z&&t.s>Z.a+8&&t.s<Z.b-340)){if(t.dg){t.dg=null;a&&nl(ut("End of the straight","Konec rovinky"),0)}return null}
let D=t.dg;if(!D){if(p<14)return null;let p0=Math.max(32,Math.min(p,e.vm));D=t.dg={g:1,p0,V:Math.max(e.vm*1.25+14,p0+24),ok:0,t:0,w:0,r:.5};W.input.sh=0;nl(ut("Straight! Shift up","Rovinka! \\u0158a\\u010F nahoru"),3)}
let hi=g=>D.p0+(D.V-D.p0)*z9DK[g],lo=g=>g===1?D.p0*.72:hi(g-1)*.8,rev=()=>(p-lo(D.g))/(hi(D.g)-lo(D.g)),x=rev();D.w-=n;x>=.995?D.t+=n:D.t=0;
let sh=W.input.sh;W.input.sh=0;let late=D.g<6&&D.t>2.1;
if(D.g<6&&D.w<=0&&(sh||late)){let k=late?0:x>=.86&&D.t<.45?2:x>=.7&&D.t<1.2?1:0;D.w=.22;D.g++;D.t=0;
if(k===2){p+=2.3;D.ok++;t.nos=Lt(t.nos+.07);t.fk=1.15;De.whoosh();nr=Math.max(nr,.3);nl(ut("Perfect shift","Dokonal\\xE9 \\u0159azen\\xED"),0)}else if(k===1){p+=1;nl(ut("Good shift","Dobr\\xE9 \\u0159azen\\xED"),1)}else late?nl(ut("Too late","Pozd\\u011B"),2):(p-=2.4,nl(ut("Too early","Moc brzy"),2))}
let h=hi(D.g)+(C?e.nb:0);if(!air&&!W.input.l&&!W.input.r&&!W.input.ax){let H=i.at(t.s,0).h,q=Math.atan2(Math.sin(H-t.yaw),Math.cos(H-t.yaw));t.yaw+=q*(1-Math.exp(-2.2*n))}if(!air&&!f){let A=z9DA[D.g]*Lt(.8+(e.ac-6)*.05,.8,1.3);p+=p*.035*n;p<h?p=Math.min(h,p+(A+(C?6:0))*n):p-=Math.min(p-h,3*n)}D.r=Lt((p-lo(D.g))/(hi(D.g)-lo(D.g)));D.p=p;return D}
function I7(n){let t=W.p''')
# input: arrow up on a keyboard, big arrow button on a phone, Y on a gamepad
r('W.mode==="race"&&!W.paused&&t&&(W.input[t]=1,n.preventDefault())','W.mode==="race"&&!W.paused&&t&&(t==="u"&&!n.repeat&&(W.input.sh=1),W.input[t]=1,n.preventDefault())')
r('W.input.n=e(2)||e(1)','W.input.n=e(2)||e(1),e(3)&&!W.gy&&(W.input.sh=1),W.gy=e(3)')
r('<div class="pops"></div><div class="cd"></div>','<div class="shf"><div class="led">${"<i></i>".repeat(12)}</div><button data-sh aria-label="${ut("Shift up","\\u0158adit nahoru")}"><svg viewBox="0 0 64 64"><path d="M10 38 32 16 54 38M10 56 32 34 54 56"/></svg><b>2</b></button></div><div class="pops"></div><div class="cd"></div>')
r('cd:n(".cd"),r:ll()','cd:n(".cd"),sh:n(".shf"),sl:[...os.querySelectorAll(".led i")],sg:n(".shf b"),r:ll()')
r('W.auto=W.mob&&!!it.set.ag,sa.clear();let t=n(".tch");','W.auto=W.mob&&!!it.set.ag,sa.clear();n("[data-sh]").addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();try{e.target.releasePointerCapture(e.pointerId)}catch{}W.input.sh=1;let b=e.currentTarget;b.classList.remove("hit");b.offsetWidth;b.classList.add("hit")});let t=n(".tch");')
r('if(He!=="race"||!pe.v)return;let n=W.p,t=W.wd.tr;','if(He!=="race"||!pe.v)return;let n=W.p,t=W.wd.tr;{let D=n.dg,on=!!D&&!W.end;if(pe.so!==on){pe.so=on;pe.sh.classList.toggle("on",on)}if(on){let c=Math.round(D.r*12),go=D.r>=.86&&D.g<6;pe.lc!==c&&(pe.lc=c,pe.sl.forEach((x,j)=>x.className=j<c?j<7?"a":j<10?"b":"c":""));pe.gg!==go&&(pe.gg=go,pe.sh.classList.toggle("sgo",go));let mx=D.g>5;pe.mx!==mx&&(pe.mx=mx,pe.sh.classList.toggle("mx",mx));ki(pe.sg,""+(D.g+1))}}')
# ---------- camera fitted to the car
r('function p7(n){let t=W.p,e=_e.tr;','''var z9CR=[[-1.9,1.12],[-1.2,1.46],[0,1.52]],z9CN=(b,L,D)=>{let m=0;for(let[z,T]of b)m=Math.max(m,(T+.08)*(L+D)/(L-z));return m};
function z9CF(){gn.g.updateMatrixWorld(!0);let inv=new me().copy(gn.g.matrixWorld).invert(),M=new me,v=new H,G=new Map;gn.g.traverse(o=>{let P=o.isMesh&&!o.isInstancedMesh&&o.visible&&o.geometry.attributes.position;if(!P)return;for(let q=o;q&&q!==gn.g;q=q.parent)if(!q.visible||q===gn.vw?.me)return;M.multiplyMatrices(inv,o.matrixWorld);let st=Math.max(1,P.count/2600|0);for(let j=0;j<P.count;j+=st){v.fromBufferAttribute(P,j).applyMatrix4(M);if(v.y<.75||v.y>4||Math.abs(v.z)>4.5)continue;let k=Math.round(v.z*4)*100+Math.round(v.y*12),g=G.get(k);g?(g[0]=Math.min(g[0],v.x),g[1]=Math.max(g[1],v.x)):G.set(k,[v.x,v.x,v.z,v.y])}});
let B=new Map,back=1.9;for(let[a,b,z,y]of G.values()){if(b-a<.75)continue;let k=Math.round(z*4);(B.get(k)?.[1]||0)<y&&B.set(k,[z,y]);back=Math.max(back,-z)}let b=[...B.values()];W.cf=b.length?{b,back,top:Math.max(...b.map(q=>q[1]))}:null}
function p7(n){let t=W.p,e=_e.tr;W.mode==="race"&&W.cfn&&!--W.cfn&&z9CF();''')
r('[u,f,g,h]=v7[A>4?0:A],l=t.nosOn?1:0,d=5.5*u+','[u,f,g,h]=v7[A>4?0:A],l=t.nosOn?1:0,F=W.cf,d=5.5*u+(F?Math.max(0,F.back-2.1)+Math.max(0,F.top-1.6)*.7:0)+')
r('let v=Dt.set.shake?nr+','if(F&&A<5){let L=A===4?40:22,x=Math.max(0,z9CN(F.b,L,un.D)-z9CN(z9CR,L,un.D));f=A===4?f+x:Math.max(f+x*.5,Math.min(z9CN(F.b,L,un.D),f+x+.6))}let v=Dt.set.shake?nr+')
r('un.y+1.02+(t.air>0?.25:0)','un.y+1.02+(F&&A<5?Math.max(0,f-v7[A][1])*.3:0)+(t.air>0?.25:0)')
r('w=(Ee.aspect<1.4?66:57)+Lt(i/58)*13','w=(Ee.aspect<1.4?66:57)+(t.dg?4:0)+Lt(i/58)*13')
r('W.gold=(t.len-2080)/(46*W.ease)+2080/(57*W.ease),Wm(),','W.gold=(t.len-2080)/(46*W.ease)+2080/(57*W.ease),Wm(),W.cf=null,W.cfn=4,')
# world leaderboard: the stages are new, so are their tables
r('p_track:n,','p_track:n+"b",',2)
i=s.index('</style>')
s=s[:i]+'''.shf{display:none}.shf.on{display:block}.led{position:absolute;left:50%;top:calc(var(--u)*9.5);transform:translateX(-50%);display:flex;gap:calc(var(--u)*.55);background:rgba(13,16,21,.8);padding:calc(var(--u)*.8) calc(var(--u)*1.1);border-radius:99px}.led i{width:calc(var(--u)*2);height:calc(var(--u)*2);border-radius:50%;background:#2b313b}.led .a{background:#46d160;box-shadow:0 0 8px #46d160}.led .b{background:#ffc83a;box-shadow:0 0 8px #ffc83a}.led .c{background:#ff4326;box-shadow:0 0 10px #ff4326}.shf button{position:absolute;left:calc(env(safe-area-inset-left) + var(--u)*8.6);bottom:calc(var(--u)*18.2);width:calc(var(--u)*17);height:calc(var(--u)*17);border-radius:50%;border:.3em solid #fff;background:rgba(18,21,27,.72);color:#fff;display:grid;place-items:center;touch-action:none;padding:0}.shf svg{width:62%;height:62%}.shf path{fill:none;stroke:currentColor;stroke-width:9;stroke-linecap:round;stroke-linejoin:round}.shf b{position:absolute;right:-.1em;top:-.1em;width:1.7em;height:1.7em;line-height:1.7em;border-radius:50%;background:var(--red);font-size:calc(var(--u)*2.8);font-style:italic}.shf.sgo button{background:#23b34b;border-color:#d8ffd8;box-shadow:0 0 0 .5em rgba(70,209,96,.35),0 0 2.4em #46d160;animation:shp .34s ease-in-out infinite alternate}.shf.sgo .led{box-shadow:0 0 1.6em #46d160}.shf.mx button{display:none}.shf .hit{transform:scale(.88)}@keyframes shp{to{transform:scale(1.09)}}@media(prefers-reduced-motion:reduce){.shf.sgo button{animation:none}}'''+s[i:]
open(p,'w',encoding='utf8').write(s);print('ok')
