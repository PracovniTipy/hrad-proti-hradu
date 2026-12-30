# Rally Imperium 38 -> 39: smooth dynamic resolution without touching the canvas, steady frame pacing, no black flashes
import re,sys
src=sys.argv[1];out=sys.argv[2]
s=open(src,encoding='utf8').read()
def r(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n:raise SystemExit(f'{c}x (want {n}): {a[:90]}')
    s=s.replace(a,b)
SAFE='vec3 ok(vec3 c){return vec3(c.r>=0.?min(c.r,60.):0.,c.g>=0.?min(c.g,60.):0.,c.b>=0.?min(c.b,60.):0.);}vec3 S(vec2 v){return ok(texture2D(t,min(max(v,vec2(0.)),vec2(1.)-px*.5)*k).rgb);}'
# bright pass
r('p:{value:new Wt}},"uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);','px:{value:new Wt},k:{value:new Wt(1,1)}},"uniform sampler2D t;uniform vec2 px,k;'+SAFE+'void main(){vec3 c=vec3(0.);')
r('float(i/2)*2.-1.)*p;c+=min(texture2D(t,u+o).rgb,vec3(5.));','float(i/2)*2.-1.)*px;c+=min(S(u+o),vec3(5.));')
r('s.uniforms.p.value.set(1/a,1/A),this.pass(s,this.c1)','s.uniforms.px.value.set(1/K,1/L),s.uniforms.k.value.set(K/a,L/A),this.pass(s,this.c1)')
# final pass
i=s.index('uniform sampler2D t,b1,b2;');j=s.index('gl_FragColor=vec4(col,1.);}`',i)
b=s[i:j]
b=b.replace('uniform vec2 px;','uniform vec2 px,k;'+SAFE,1)
b,n=re.subn(r'texture2D\(t,((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)\.rgb',r'S(\1)',b[b.index('float h('):]) if 0 else (b,0)
h=b.index('float h(');head,body=b[:h],b[h:]
body,n=re.subn(r'texture2D\(t,((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)\.rgb',r'S(\1)',body)
assert n==6,n
body=body.replace('float k=sp*','float kk=sp*').replace('u-c*k*(','u-c*kk*(')
s=s[:i]+head+body+s[j:]
r('sp:{value:0},px:{value:new Wt}','sp:{value:0},px:{value:new Wt},k:{value:new Wt(1,1)}')
r('f.px.value.set(1/a,1/A)','f.px.value.set(1/K,1/L),f.k.value.set(K/a,L/A)')
# the scene is drawn into a corner of a fixed target, so a new resolution costs nothing
r('render(t,e){let i=this.r;i.setRenderTarget(this.a),i.render(t,e);let{br:s,bl:r,co:o}=this,a=this.w,A=this.h;','render(t,e){let i=this.r,a=this.w,A=this.h,K=Math.max(2,a*(this.k||1)|0),L=Math.max(2,A*(this.k||1)|0);this.a.viewport.set(0,0,K,L);this.a.scissor.set(0,0,K,L);i.setRenderTarget(this.a),i.render(t,e);let{br:s,bl:r,co:o}=this;')
# phones: half the memory traffic (no alpha, 11 bit floats), depth is thrown away after the pass
r('this.a=new Xn(t,e,{type:Hs,samples:4,depthTexture:new Ta(t,e,bs)});','let mk=F=>new Xn(t,e,{type:Hs,samples:4,resolveDepthBuffer:!1,depthTexture:new Ta(t,e,bs),...F});if(this.a=mk(ns&&!this.nf?{format:1022,internalFormat:"R11F_G11F_B10F"}:{}),ns&&!this.nf){let G=this.r.getContext();this.r.setRenderTarget(this.a);G.checkFramebufferStatus(G.FRAMEBUFFER)!==G.FRAMEBUFFER_COMPLETE&&(this.nf=1,this.a.dispose(),this.a=mk({}));this.r.setRenderTarget(null)}')
# canvas size no longer depends on the measured speed
r('*(ns?1:[.8,1,1,1][is])*Ji,s=Math','*(ns?1:[.8,1,1,1][is]),s=Math')
r('qr.size(r.x|0,r.y|0),','qr.size(r.x|0,r.y|0),qr.k=e?1:Ji,')
r('function sl(){let n=qr.h/','function sl(){let n=qr.h*(qr.k||1)/')
# speed control
a=s.index('function Gm(n){');z=s.index('function Lm(){',a)
s=s[:a]+'''function Gm(n){if(!(document.hidden||n>.4)&&(il+=n,zh++,il>1)){let t=zh/il;if(il=zh=0,W.mode!=="race"){!window.HOLDQ&&t<24&&Ph>.55&&(Ph-=.15,W.rs=1);return}if(W.cd>1.5||W.paused)return;W.fps=t;Fr>0&&Fr--;let e=.55;cA>=3&&t<Dh*1.1&&Dh<30?(cA=0,Ji=.85,Fr=1e6,Dt.set.as=Ji,qr.k=Ji,sl()):t<56&&Ji>e&&!Fr?(cA||(Dh=t),cA++,Ji=Math.max(e,Ji*Lt(Math.sqrt(t/62),.75,.95)),Fr=1,ol=0,Dt.set.as=Ji,qr.k=Ji,sl()):t>58&&ol++}}'''+s[z:]
r('ol>20&&Ji<1&&(Ji=Math.min(1,Ji+.06),Dt.set.as=Ji,ce())','(ol>20&&Ji<1&&(Ji=Math.min(1,Ji+.06),Dt.set.as=Ji),ce())')
r('Ji=Lt(Dt.set.as||1,.6,1)','Ji=Lt(Dt.set.as||1,.55,1)')
# frame pacing: 120 Hz phones run a steady 60, a waiting resize happens right before drawing
r('i=s=>{if(requestAnimationFrame(i),!window.HOLD)try{let r=Math.max(0,(s-n)/1e3);','lr=0,hz=17,i=s=>{let dr=s-lr;lr=s;dr>4&&dr<60&&(hz=dr<hz?dr:hz+(dr-hz)*.004);if(requestAnimationFrame(i),!window.HOLD&&!(ns&&hz<9.6&&s-n<13))try{W.rs&&(W.rs=0,sr());let r=Math.max(0,(s-n)/1e3);')
r("sw_v","sw_v",0)
open(out,'w',encoding='utf8').write(s);print('ok')
