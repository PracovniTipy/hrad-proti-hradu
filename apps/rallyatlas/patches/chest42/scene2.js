import * as T from 'three';
import {RoundedBoxGeometry as RB} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const S=400,R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
R.setPixelRatio(2);R.setSize(S,S);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;document.body.append(R.domElement);
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),
 st=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},bk=(a,b,x)=>{x=cl((x-a)/(b-a));const c=1.9;return 1+(c+1)*(x-1)**3+c*(x-1)**2};
// studio reflections: dark room, long soft boxes
function env(){const s=new T.Scene();s.background=new T.Color(0x1a2029);const b=(c,k,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 b(0xffffff,9,8,2.4,0,7,2);b(0xffe4c0,6,2,7,-7,2,3);b(0xcfe2ff,6,2,7,7,2,3);b(0xffffff,3,7,.6,0,2,8);b(0x5a4a3a,1,14,14,0,-6,0);b(0xfff2e0,1.5,7,3.4,-2.6,3.4,7.5);b(0xdfeaff,1,5,3,4,-1.5,8);b(0xffb070,5,3,2,-3,3,-8);b(0x80b8ff,5,3,2,4,3,-8);
 return new T.PMREMGenerator(R).fromScene(s,.02).texture}
const E=env();
function tex(f,n=512){const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const grain=tex((g,n)=>{g.fillStyle='#808080';g.fillRect(0,0,n,n);for(let i=0;i<26000;i++){const v=90+rnd()*80|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(rnd()*n,rnd()*n,1+rnd()*3,1+rnd()*3)}}),
 brush=tex((g,n)=>{g.fillStyle='#999';g.fillRect(0,0,n,n);for(let i=0;i<5000;i++){const v=110+rnd()*90|0;g.fillStyle=`rgba(${v},${v},${v},.5)`;g.fillRect(rnd()*n,rnd()*n,60+rnd()*200,1)}}),
 worn=tex((g,n)=>{g.fillStyle='#777';g.fillRect(0,0,n,n);for(let i=0;i<150;i++){const r=8+rnd()*40;const x=rnd()*n,y=rnd()*n,q=g.createRadialGradient(x,y,0,x,y,r);const v=rnd()<.5?40:170;q.addColorStop(0,`rgba(${v},${v},${v},.35)`);q.addColorStop(1,`rgba(${v},${v},${v},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}for(let i=0;i<120;i++){g.strokeStyle=`rgba(230,230,230,${rnd()*.4})`;g.lineWidth=rnd()*1.3;g.beginPath();const x=rnd()*n,y=rnd()*n;g.moveTo(x,y);g.lineTo(x+rnd()*70-35,y+rnd()*40-20);g.stroke()}});
const P=(c,o={})=>new T.MeshPhysicalMaterial({color:c,metalness:.35,roughness:.36,roughnessMap:worn,clearcoat:1,clearcoatRoughness:.12,...o}),
 M=(c,r=.3,o={})=>new T.MeshStandardMaterial({color:c,metalness:1,roughness:r,roughnessMap:worn,...o});
const chrome=M(0xe8edf2,.14),steel=M(0xa3abb5,.42,{bumpMap:brush,bumpScale:.4}),iron=new T.MeshStandardMaterial({color:0x3a3f47,metalness:.75,roughness:.62,bumpMap:grain,bumpScale:1.6}),
 gold=M(0xffb92e,.3),brass=M(0xd9983a,.4),copper=M(0xc4693a,.36),rub=new T.MeshStandardMaterial({color:0x16171a,roughness:.86,bumpMap:grain,bumpScale:.8});
for(const q of[gold,brass,chrome,copper])q.metalness=.72;
const G=()=>new T.Group,m=(g,mt,x=0,y=0,z=0,p,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,mt);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o},
 box=(w,h,d,r=.05)=>new RB(w,h,d,4,Math.min(r,w/2.01,h/2.01,d/2.01)),cyl=(a,b,h,n=40)=>new T.CylinderGeometry(a,b,h,n),
 tube=(pts,r,n=60)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),n,r,16),
 bolt=(x,y,z,p,r=.045,rx=Math.PI/2)=>{const b=m(cyl(r,r,.04,6),chrome,x,y,z,p,rx);m(cyl(r*1.5,r*1.5,.015,20),steel,0,-.02,0,b);return b};
function ext(sh,d,bev=.03){const g=new T.ExtrudeGeometry(sh,{depth:d-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:18});g.translate(0,0,bev-d/2);return g}
function gear(r,n,d,hole=.3){const s=new T.Shape;for(let i=0;i<n;i++){const a=i/n*6.2832,w=6.2832/n;[[0,.84],[.18,.84],[.28,1],[.55,1],[.65,.84]].forEach(([k,q],j)=>{const x=Math.cos(a+k*w)*r*q,y=Math.sin(a+k*w)*r*q;i||j?s.lineTo(x,y):s.moveTo(x,y)})}s.closePath();
 const h=new T.Path;h.absarc(0,0,r*hole*.6,0,6.3,true);s.holes.push(h);const k=n>=12?6:n>8?5:0;for(let i=0;i<k;i++){const q=new T.Path,a=i/k*6.2832;q.absarc(Math.cos(a)*r*.52,Math.sin(a)*r*.52,r*.15,0,6.3,true);s.holes.push(q)}return ext(s,d,d*.14)}
// jigsaw piece, e = [top,right,bottom,left] tabs 1 / -1 / 0
function jig(a,e){const s=new T.Shape,h=a/2,k=a*.13,seg=(x0,y0,dx,dy,nx,ny,t)=>{const at=(u,v)=>[x0+dx*u*a+nx*v,y0+dy*u*a+ny*v];if(t){s.lineTo(...at(.41,0));s.bezierCurveTo(...at(.41,t*k*.6),...at(.33,t*k*.7),...at(.33,t*k*1.15));s.bezierCurveTo(...at(.33,t*k*2.1),...at(.67,t*k*2.1),...at(.67,t*k*1.15));s.bezierCurveTo(...at(.67,t*k*.7),...at(.59,t*k*.6),...at(.59,0))}s.lineTo(...at(1,0))};
 s.moveTo(-h,h);seg(-h,h,1,0,0,1,e[0]);seg(h,h,0,-1,1,0,e[1]);seg(h,-h,-1,0,0,-1,e[2]);seg(-h,-h,0,1,-1,0,e[3]);return s}
const face=tex((g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n)});
function coin(p){const o=G();m(cyl(.17,.17,.05,36),gold,0,0,0,o);const t=m(new T.TorusGeometry(.15,.018,8,36),gold,0,.026,0,o,Math.PI/2);const t2=t.clone();t2.position.y=-.026;o.add(t2);for(const y of[.03,-.03]){const s=new T.Shape;for(let i=0;i<10;i++){const r=i%2?.038:.09,a=i*.6283;i?s.lineTo(Math.sin(a)*r,Math.cos(a)*r):s.moveTo(0,r)}m(new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}),gold,0,y-.006*Math.sign(y)-(y<0?0:.006),0,o,-Math.PI/2)}p.add(o);return o}


const wood=(a,b)=>tex((g,n)=>{g.fillStyle=a;g.fillRect(0,0,n,n);for(let i=0;i<260;i++){g.strokeStyle=rnd()<.5?b:'rgba(255,255,255,.07)';g.globalAlpha=.15+rnd()*.35;g.lineWidth=1+rnd()*3;const y=rnd()*n;g.beginPath();g.moveTo(0,y);for(let x=0;x<=n;x+=32)g.lineTo(x,y+Math.sin(x/70+i)*5);g.stroke()}g.globalAlpha=1;g.fillStyle='rgba(0,0,0,.65)';for(let i=0;i<4;i++)g.fillRect(0,i*n/4-3,n,6)});
function chest(k){const g=G(),A={},C={coin:{a:'#a3170f',b:'#4d0602',in:0x2a0806,band:gold,gl:0xffa21a},gem:{a:'#2f7fd6',b:'#0d3c86',in:0x06183c,band:chrome,gl:0x46c8ff},pz:{a:'#17703c',b:'#063018',in:0x04190c,band:brass,gl:0x7dffb0}}[k];
 const W=1.12,D=.74,H=.92,tw=wood(C.a,C.b);tw.colorSpace=T.SRGBColorSpace;const wd=new T.MeshPhysicalMaterial({map:tw,roughness:.42,metalness:.05,clearcoat:.8,clearcoatRoughness:.2,bumpMap:tw,bumpScale:1.2}),inn=F2(C.in),band=C.band;
 function F2(c){return new T.MeshStandardMaterial({color:c,roughness:.9,side:2})}
 const b=G();g.add(b);b.position.y=-.95;
 // base: four walls, a floor, so the inside is really empty
 const wall=(w,h,d,x,y,z)=>m(box(w,h,d,.03),wd,x,y,z,b);wall(W*2,H,.1,0,H/2,D);wall(W*2,H,.1,0,H/2,-D);wall(.1,H,D*2,W-.05,H/2,0);wall(.1,H,D*2,-W+.05,H/2,0);m(box(W*2,.1,D*2,.03),wd,0,.05,0,b);m(new T.BoxGeometry(W*2-.2,.02,D*2-.1),inn,0,H*.45,0,b);
 const bnd=(x,p)=>{m(box(.17,H+.02,.05,.02),band,x,H/2,D+.055,p);m(box(.17,.05,D*2+.1,.02),band,x,-.0,0,p);for(const y of[.16,.46,.76])bolt(x,y,D+.095,p,.032)};bnd(-W+.1,b);bnd(W-.1,b);
 m(box(W*2+.1,.12,.06,.02),band,0,H-.04,D+.06,b);m(box(W*2+.1,.12,.06,.02),band,0,.08,D+.06,b);for(const x of[-1,1]){m(box(.06,.12,D*2+.12,.02),band,x*(W+.01),H-.04,0,b);m(box(.06,.12,D*2+.12,.02),band,x*(W+.01),.08,0,b);
  m(new T.TorusGeometry(.17,.035,12,30,Math.PI),band,x*(W+.05),.5,0,b,Math.PI,Math.PI/2);for(const z of[-.17,.17])m(new T.SphereGeometry(.055,16,12),band,x*(W+.05),.5,z,b);for(const z of[-1,1])m(new T.SphereGeometry(.13,24,16),band,x*(W-.1),-.06,z*(D-.08),b)}
 // lid: half barrel with solid ends, hinged at the back
 const L=A.l=G();L.position.set(0,H+.02,-D);b.add(L);const I=G();I.position.z=D;L.add(I);const RR=D+.05,sq=.82;
 const lid=new T.CylinderGeometry(RR,RR,W*2+.04,60,1,true,Math.PI,Math.PI);const lt=tw.clone();lt.repeat.set(2,1);lt.rotation=Math.PI/2;lt.needsUpdate=true;const lm=wd.clone();lm.map=lm.bumpMap=lt;lm.side=2;
 const up=G();up.rotation.x=-Math.PI;I.add(up);const o1=m(lid,lm,0,0,0,up,0,0,Math.PI/2);
 // the half cylinder is turned so its dome points up
 o1.rotation.set(0,0,Math.PI/2);o1.geometry.computeBoundingBox();I.scale.y=sq;
 for(const x of[-1,1]){const s=new T.Shape;s.absarc(0,0,RR,0,Math.PI);s.closePath();const e=m(ext(s,.08,.02),wd,x*(W-.02),0,0,I,0,Math.PI/2)}
 for(const x of[-W+.1,0,W-.1]){const c=m(new T.TorusGeometry(RR+.02,.045,10,60,Math.PI),band,x,0,0,I,0,Math.PI/2);c.scale.z=x?2.1:2.1;for(let i=1;i<6;i++){const a=i*Math.PI/6;m(new T.SphereGeometry(.036,14,10),chrome,x,Math.sin(a)*(RR+.075),Math.cos(a)*(RR+.075),I)}}
 m(box(W*2+.12,.1,.07,.02),band,0,.03,RR+.01,I);
 // lock
 const K=A.k=G();K.position.set(0,H-.08,D+.13);b.add(K);
 if(k==='coin'){A.sp=m(gear(.27,12,.09),gold,0,0,0,K);m(cyl(.17,.17,.12,40),chrome,0,0,.02,K,Math.PI/2);m(cyl(.05,.05,.14,20),iron,0,.03,.03,K,Math.PI/2);m(box(.05,.13,.02,.01),iron,0,-.05,.09,K)}
 else if(k==='gem'){m(cyl(.25,.28,.1,6),chrome,0,0,0,K,Math.PI/2);const d=m(new T.OctahedronGeometry(.17,0),new T.MeshPhysicalMaterial({color:0x7fe6ff,emissive:0x1f9dff,emissiveIntensity:.6,roughness:.05,flatShading:true,clearcoat:1}),0,0,.1,K);d.scale.z=.6}
 else{A.sp=m(gear(.29,14,.08),brass,0,0,0,K);m(ext(jig(.26,[1,-1,1,-1]),.08,.02),gold,0,0,.08,K)}
 // themed extras
 if(k==='coin'){for(const s of[-1,1])for(let i=0;i<3;i++){const z=-.42+i*.34;m(tube([[s*(W+.02),.3,z],[s*(W+.2),.26,z],[s*(W+.28),.46,z],[s*(W+.28),.86,z-.05]],.065),chrome,0,0,0,b);m(new T.TorusGeometry(.068,.018,10,24),gold,s*(W+.28),.86,z-.05,b,1.45)}m(box(.62,.26,.05,.03),gold,0,.38,D+.06,b);const c=coin(b);c.rotation.x=Math.PI/2;c.position.set(0,.38,D+.1);c.scale.setScalar(.8)}
 const ice=c=>new T.MeshPhysicalMaterial({color:c,emissive:c,emissiveIntensity:.25,roughness:.08,clearcoat:1,flatShading:true,iridescence:.5}),cry=(p,c,x,y,z,s,rx,rz)=>{const o=G(),mt=ice(c);m(cyl(.11,.09,.5,6),mt,0,.25,0,o);m(new T.ConeGeometry(.11,.18,6),mt,0,.59,0,o);o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.set(rx,0,rz);p.add(o);return o};
 if(k==='gem'){const sn=new T.MeshStandardMaterial({color:0xf5faff,roughness:.75,bumpMap:grain,bumpScale:.6});for(let i=0;i<13;i++){const x=-.95+i*.158,o=m(new T.SphereGeometry(.17+rnd()*.07,20,14),sn,x,RR*.97,(rnd()-.5)*.35,I);o.scale.y=.5}for(let i=0;i<9;i++)m(new T.ConeGeometry(.035,.16+rnd()*.14,8),ice(0xc9f1ff),-.85+i*.21,-.09,RR+.03,I,Math.PI);for(const s of[-1,1])for(let i=0;i<5;i++)cry(b,[0x9fe4ff,0x5cc0ff,0xe2f8ff][i%3],s*(W+.02+rnd()*.1),-.05,-.3+i*.24,.55+rnd()*.5,(rnd()-.5)*.5,-s*(.35+rnd()*.5));}
 if(k==='pz'){for(let r=0;r<2;r++)for(let c=0;c<4;c++){const v=(x,y)=>(x*3+y)%2?1:-1,e=[r?-v(c,0):0,c<3?v(c+1,r+5):0,r<1?v(c,0):0,c?-v(c,r+5):0];m(ext(jig(.33,e),.07,.018),(r+c)%2?P(0x2fae5e):P(0xe0b23a),-.495+c*.33,.56-r*.33,D+.07,b)}const q=A.key=G();q.position.set(0,RR+.05,0);I.add(q);m(cyl(.05,.05,.2,18),chrome,0,.06,0,q);for(const s of[-1,1])m(new T.TorusGeometry(.13,.04,12,30),gold,s*.15,.3,0,q);A.g=[[-1,.24],[1,.24]].map(([s])=>m(gear(.2,10,.06),copper,s*(W+.06),.42,-.35,b,0,Math.PI/2))}
 // contents
 const T0=A.t=G();b.add(T0);A.f=[];
 if(k==='coin'){for(let i=0;i<90;i++){const c=coin(T0),x=(rnd()*2-1)*.92,z=(rnd()*2-1)*.56;c.position.set(x,H*.62+(.42-(x*x*.36+z*z*.6))*(.7+rnd()*.5),z);c.rotation.set((rnd()-.5)*1.4,rnd()*6,(rnd()-.5)*1.4)}for(let i=0;i<30;i++){const c=coin(g);A.f.push([c,rnd()*6.28,.3+rnd()*.9,rnd(),rnd()*9,.7+rnd()*.6])}}
 if(k==='gem'){const cs=[0x35d6ff,0x2f7bff,0x9b5cff,0x4dffe0,0xff5cc8];for(let i=0;i<26;i++){const x=(rnd()*2-1)*.85,z=(rnd()*2-1)*.45;cry(T0,cs[i%5],x,H*.5,z,1.0+rnd()*.7-Math.abs(x)*.4,z*.9,-x*.6)}for(let i=0;i<18;i++){const mt=ice(cs[i%5]),d=G();m(cyl(.13,0,.17,8),mt,0,-.05,0,d);m(cyl(.085,.13,.07,8),mt,0,.07,0,d);g.add(d);A.f.push([d,rnd()*6.28,.3+rnd()*.9,rnd(),rnd()*8,.7+rnd()*.6])}}
 if(k==='pz'){for(let i=0;i<34;i++){const x=(rnd()*2-1)*.85,z=(rnd()*2-1)*.5;m(ext(jig(.3,[1,-1,1,-1]),.08,.02),[P(0x2fae5e),gold,P(0x2f7fd6),P(0xd2452e)][i%4],x,H*.62+rnd()*.22,z,T0,rnd()*3,rnd()*3,rnd()*3)}A.z=m(ext(jig(.62,[1,-1,1,1]),.2,.045),new T.MeshStandardMaterial({color:0xffc23a,metalness:.9,roughness:.26,emissive:0xff9a10,emissiveIntensity:.3}),0,0,0,b);for(let i=0;i<16;i++){const d=m(ext(jig(.2,[1,-1,1,-1]),.06,.015),[P(0x2fae5e),gold,P(0x2f7fd6),P(0xd2452e)][i%4],0,0,0,g);A.f.push([d,rnd()*6.28,.3+rnd()*.9,rnd(),rnd()*8,.7+rnd()*.6])}}
 const l=new T.PointLight(C.gl,0,4,1.3);l.position.set(0,.3,.35);g.add(l);g.rotation.y=-.42;g.scale.setScalar(1.12);
 return{g,up(p,t){const q=p*6.2832;const sk=t>0&&t<.3?st(0,.08,t)*(1-st(.24,.3,t)):0;b.rotation.z=Math.sin(t*150)*.035*sk;b.position.y=-.95+Math.abs(Math.sin(t*75))*.05*sk;const pk=t?0:Math.max(0,Math.sin(q))*.05;
  const o=t>.28?bk(.28,.52,t):0;L.rotation.x=-(pk+.16*sk*Math.abs(Math.sin(t*75))+o*1.75);if(A.sp)A.sp.rotation.z=-(p*6.2832/(k==='coin'?12:14)*2+st(0,.26,t)*6.283);if(A.g)A.g.forEach((e,i)=>e.rotation.x=0);if(A.key){A.key.rotation.y=st(0,.26,t)*9.42}
  const d=st(.24,.42,t);K.position.y=H-.08-d*1.1;K.position.z=D+.13+d*.5;K.rotation.x=d*2.2;K.scale.setScalar(Math.max(.001,1-st(.34,.44,t)));T0.visible=t>.26||pk>0;l.intensity=(t?st(.28,.42,t)*3.2:pk*20);
  if(A.z){const w=t>.36?bk(.36,.64,t):0;A.z.visible=w>.01;A.z.scale.setScalar(Math.max(.001,w));A.z.position.set(0,H*.7+w*.95,.12);A.z.rotation.y=.42+(1-st(.36,1,t))*7}
  for(const[c,a,r,dl,s,v]of A.f){const e=(t-.34-dl*.14)/.48;c.visible=e>0&&e<1;if(!c.visible)continue;c.position.set(Math.cos(a)*r*1.3*e,-.1+v*4.2*e-4.6*e*e,Math.sin(a)*r*.8*e+.4*e);c.rotation.set(s+e*9,s,s+e*6);if(c.position.y<-1)c.visible=false}}}}
const made={};window.shot=(k,p,t)=>{sd=99;for(const q in made)made[q].s.visible=false;if(!made[k]){sd=k.length*31+5;const o=chest(k);const s=new T.Scene();s.environment=E;s.environmentIntensity=.85;s.add(o.g);const d=new T.DirectionalLight(0xfff1dc,3.4);d.position.set(-3,6,5);d.castShadow=true;d.shadow.mapSize.set(2048,2048);Object.assign(d.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6});d.shadow.bias=-.0006;d.shadow.normalBias=.02;d.shadow.radius=5;s.add(d);const r=new T.DirectionalLight({coin:0xff7a3a,gem:0x4aa8ff,pz:0x6affa8}[k],3);r.position.set(4,2,-4);s.add(r);made[k]={o,s}}
 const{o,s}=made[k];s.visible=true;o.up(p,t);const c=new T.PerspectiveCamera(27,1,.1,50);c.position.set(0,2.75,8.6);c.lookAt(0,.36,0);R.setClearColor(0,0);R.render(s,c);return R.domElement.toDataURL('image/png')};window.ok=1;
