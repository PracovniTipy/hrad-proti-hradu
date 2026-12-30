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

// ---------- 1: the treasure engine (gold)
function engine(){const g=G(),A={};const red=P(0xb5120f),hot=new T.MeshStandardMaterial({color:0x301000,emissive:0xffa21a,emissiveIntensity:0});
 const b=G();g.add(b);
 const sh=new T.Shape;[[-.82,-.72],[.82,-.72],[.98,-.3],[1.08,.22],[-1.08,.22],[-.98,-.3]].forEach((q,i)=>i?sh.lineTo(...q):sh.moveTo(...q));m(ext(sh,1.35,.07),iron,0,0,0,b);
 m(box(1.5,.16,1.46,.06),steel,0,-.78,0,b);m(box(2.3,.1,1.5,.04),gold,0,.24,0,b);
 for(const x of[-.86,-.43,0,.43,.86])for(const z of[.72])bolt(x*1.05,.24,z+.035,b,.04);
 for(let i=0;i<4;i++)for(const s of[-1,1]){const z=-.48+i*.32;m(cyl(.13,.13,.05,24),gold,s*1.02,-.06,z,b,0,0,Math.PI/2);m(tube([[s*1.02,-.06,z],[s*1.24,-.1,z],[s*1.36,.12,z],[s*1.36,.55,z-.05],[s*1.42,.8,z-.1]],.085),i%2?chrome:copper,0,0,0,b);const e=m(new T.TorusGeometry(.085,.02,10,24),gold,s*1.42,.8,z-.1,b,1.45,0,0);const h=m(new T.CircleGeometry(.08,20),hot,s*1.42,.79,z-.1,b,-Math.PI/2);h.castShadow=false}
 // front: pulleys with a belt
 A.pul=[];const pz=.78,PU=[[0,-.42,.27],[-.56,-.02,.2],[.56,-.02,.2]];for(const[x,y,r]of PU){const w=G();w.position.set(x,y,pz);b.add(w);m(cyl(r,r,.12,44),steel,0,0,0,w,Math.PI/2);m(new T.TorusGeometry(r,.035,12,44),chrome,0,0,.06,w);m(new T.TorusGeometry(r,.035,12,44),chrome,0,0,-.06,w);const s=m(gear(r*.78,8,.07),gold,0,0,.075,w);m(cyl(.05,.05,.14,20),red,0,0,.08,w,Math.PI/2);A.pul.push([w,r])}
 {const pt=[];const add=(cx,cy,r,a0,a1)=>{for(let i=0;i<=10;i++){const a=a0+(a1-a0)*i/10;pt.push(new T.Vector3(cx+Math.cos(a)*r,cy+Math.sin(a)*r,0))}};add(0,-.42,.3,-2.35,-.8);add(.56,-.02,.23,-.8,1.571);add(-.56,-.02,.23,1.571,3.94);const c=new T.CatmullRomCurve3(pt,true);const bt=m(new T.TubeGeometry(c,160,.034,8,true),rub,0,0,pz,b);bt.scale.z=1.7}
 // badge
 const bd=G();bd.position.set(0,.02,pz+.0);b.add(bd);m(cyl(.19,.19,.07,6),gold,0,0,0,bd,Math.PI/2);{const c=coin(bd);c.rotation.x=Math.PI/2;c.position.z=.05;c.scale.setScalar(.85)}
 // inner gold
 A.heap=G();b.add(A.heap);const hm=new T.MeshStandardMaterial({color:0xffb92e,metalness:1,roughness:.3,emissive:0xff8a00,emissiveIntensity:.25});for(let i=0;i<110;i++){const c=coin(A.heap),x=(rnd()*2-1)*.92,z=(rnd()*2-1)*.55;c.position.set(x,.27+Math.max(0,.42-(x*x*.42+z*z*.7))*(.6+rnd()*.5),z);c.rotation.set((rnd()-.5)*1.3,rnd()*6,(rnd()-.5)*1.3);c.scale.setScalar(1.05)}
 // cylinder heads = two wings of the lid
 A.w=[];for(const s of[-1,1]){const w=G();w.position.set(s*1.08,.29,0);b.add(w);const o=G();o.position.set(-s*.56,.17,0);o.rotation.z=-s*.2;w.add(o);
  m(box(1.12,.2,1.42,.05),iron,0,-.03,0,o);m(box(1.14,.05,1.46,.02),gold,0,.08,0,o);const v=m(box(.86,.24,1.3,.1),red,0,.2,0,o);for(let i=0;i<7;i++)m(box(.07,.05,1.12,.02),chrome,-.33+i*.11,.335,0,o);
  for(const z of[-.56,.56]){m(cyl(.055,.055,.09,20),chrome,-.0,.35,z,o);m(cyl(.09,.09,.03,20),gold,0,.33,z,o)}
  for(let i=0;i<4;i++){const z=-.45+i*.3;m(cyl(.05,.06,.12,16),chrome,s*.5,.18,z,o,0,0,-s*.8);m(tube([[s*.52,.2,z],[s*.66,.42,z],[s*.3,.52,z+.03],[-s*.1,.46,z*.6]],.024,40),new T.MeshStandardMaterial({color:0xe0a51c,roughness:.45}),0,0,0,o)}
  m(box(.3,.02,.5,.01),gold,0,-.14,0,o);A.w.push([w,s])}
 // supercharger with intake flaps
 const c=A.sc=G();c.position.set(0,.74,0);b.add(c);m(box(.62,.34,1.2,.12),steel,0,0,0,c);for(let i=0;i<8;i++)m(box(.66,.3,.035,.015),chrome,0,0,-.5+i*.143,c);m(box(.7,.07,1.16,.03),gold,0,.19,0,c);
 m(box(.6,.16,.96,.05),red,0,.3,0,c);const hh=G();hh.position.set(0,.5,.05);c.add(hh);{const s=new T.Shape;s.moveTo(-.48,-.15);s.lineTo(.48,-.15);s.lineTo(.42,.17);s.lineTo(-.42,.17);s.closePath();const h=new T.Path;h.moveTo(-.41,-.1);h.lineTo(.41,-.1);h.lineTo(.36,.125);h.lineTo(-.36,.125);s.holes.push(h);m(ext(s,.72,.025),red,0,.02,0,hh);m(new T.PlaneGeometry(.8,.24),hot,0,.03,-.3,hh).castShadow=false}
 A.fl=[-.24,0,.24].map(x=>{const f=G();f.position.set(x,.03,.36);hh.add(f);m(cyl(.112,.112,.025,28),gold,0,0,0,f,Math.PI/2);m(cyl(.015,.015,.26,8),chrome,0,0,.0,f);return f});for(const x of[-.24,0,.24])m(new T.TorusGeometry(.118,.02,10,28),chrome,x,.03,.37,hh);
 A.rod=[-.2,.2].map(x=>m(cyl(.04,.04,1,16),chrome,x,.3,0,b));
 A.co=[];for(let i=0;i<34;i++){const c=coin(g);c.scale.setScalar(1.15);A.co.push([c,rnd()*6.28,.35+rnd()*.95,rnd(),rnd()*9,.7+rnd()*.7])}
 const l=new T.PointLight(0xffb030,0,5,1.4);l.position.set(0,1,.4);g.add(l);
 g.position.y=-.12;return{g,up(p,t){for(const[w,r]of A.pul)w.rotation.z=-(p*6.2832/8)*2-t*9*(1.27);
  const sk=t>0&&t<.32?Math.sin(t*150)*.03*st(0,.1,t):Math.sin(p*12.566)*.006;b.rotation.z=sk;b.position.y=Math.abs(Math.sin(p*12.566))*.008-(.1*st(.24,.3,t)*(1-st(.3,.42,t)));b.scale.set(1+.05*st(.22,.29,t)*(1-st(.29,.4,t)),1-.07*st(.22,.29,t)*(1-st(.29,.4,t)),1);
  const o=bk(.3,.58,t);for(const[w,s]of A.w)w.rotation.z=-s*o*1.42*(t>.3?1:0);const u=t>.27?bk(.27,.6,t):0;A.sc.position.y=.74+u*.8;A.sc.rotation.x=-u*.18;A.rod.forEach(r=>{r.scale.y=.02+u*.88;r.position.y=.3+u*.44});
  for(const f of A.fl)f.rotation.y=.25+.25*Math.sin(p*6.2832)+st(0,.15,t)*.9;hot.emissiveIntensity=.35+.25*Math.sin(p*6.2832)+st(0,.25,t)*4;
  A.heap.visible=t>.2;l.intensity=st(.3,.45,t)*7;for(const[c,a,r,d,q,v]of A.co){const k=(t-.36-d*.12)/.5;c.visible=k>0&&k<1;if(!c.visible)continue;const y=.55+v*4.3*k-4.9*k*k;c.position.set(Math.cos(a)*r*1.5*k,y,Math.sin(a)*r*.9*k+.35*k);c.rotation.set(q+k*9,q,q+k*6);if(y<-1.0)c.visible=false}}}}

// ---------- 2: the ice wheel vault (gems)
function wheel(){const g=G(),A={};const ice=(c,o={})=>new T.MeshPhysicalMaterial({color:c,metalness:.05,roughness:.12,clearcoat:1,clearcoatRoughness:.04,emissive:c,emissiveIntensity:.22,flatShading:true,iridescence:.5,transparent:true,opacity:.93,...o}),
  blue=P(0x0f4fc4,{metalness:.6}),core=new T.MeshStandardMaterial({color:0x021030,emissive:0x27b6ff,emissiveIntensity:.8});
 const w=A.t=G();g.add(w);const Ro=1.16;
 {const pr=[];for(const[x,y]of[[.84,-.3],[.9,-.36],[1.02,-.37],[1.1,-.33],[1.15,-.26],[1.165,-.1],[1.165,.1],[1.15,.26],[1.1,.33],[1.02,.37],[.9,.36],[.84,.3]])pr.push(new T.Vector2(x,y));m(new T.LatheGeometry(pr,110),rub,0,0,0,w,Math.PI/2)}
 for(let i=0;i<40;i++){const a=i/40*6.2832;for(const s of[-1,1]){const q=G();q.rotation.z=a+(s>0?.08:0);w.add(q);m(box(.09,.13,.27,.02),rub,Ro+.02,0,s*.17,q,0,s*.35,0);m(cyl(.022,.03,.07,8),chrome,Ro+.085,0,s*(.1+.12*(i%2)),q,0,0,-Math.PI/2)}}
 for(let i=0;i<24;i++){const q=G();q.rotation.z=i/24*6.2832;w.add(q);m(box(.12,.035,.03,.012),i%4?steel:gold,1.0,0,.37,q)}
 // rim barrel + brake disc + cavity
 m(new T.TorusGeometry(.83,.06,18,90),chrome,0,0,.3,w);m(new T.TorusGeometry(.74,.035,14,90),blue,0,0,.33,w);m(new T.CylinderGeometry(.8,.62,.55,70,1,true),new T.MeshStandardMaterial({color:0x8da0b8,metalness:1,roughness:.35,side:2}),0,0,.04,w,Math.PI/2);m(new T.CircleGeometry(.66,50),core,0,0,-.2,w);
 for(let i=0;i<30;i++){const a=i/30*6.2832;m(cyl(.018,.018,.04,8),gold,Math.cos(a)*.83,Math.sin(a)*.83,.36,w,Math.PI/2)}
 // six blades of the iris, shaped as spokes
 A.b=[];for(let i=0;i<6;i++){const q=G();q.rotation.z=i/6*6.2832;w.add(q);const v=G();v.position.set(.72,0,.3+(i%2)*.004);q.add(v);const s=new T.Shape;s.moveTo(.0,.3);s.quadraticCurveTo(-.3,.4,-.69,.02);s.lineTo(-.71,-.0);s.quadraticCurveTo(-.34,.06,-.1,-.3);s.quadraticCurveTo(.04,-.1,0,.3);const h=new T.Path;h.moveTo(-.08,.17);h.quadraticCurveTo(-.26,.26,-.46,.09);h.quadraticCurveTo(-.22,.04,-.1,-.1);h.quadraticCurveTo(-.05,.02,-.08,.17);m(ext(s,.1,.022),blue,0,0,0,v);m(ext(s,.05,.012),gold,0,0,-.05,v).scale.set(1.04,1.05,1);m(new T.ShapeGeometry(new T.Shape(h.getPoints(16))),core,0,0,.053,v).castShadow=false;bolt(-.03,.02,.07,v,.045);A.b.push(v)}
 // hub: hexagonal lock with a gem
 const hb=A.h=G();hb.position.z=.42;w.add(hb);m(cyl(.24,.27,.12,6),chrome,0,0,0,hb,Math.PI/2,Math.PI/6);m(cyl(.2,.2,.14,6),blue,0,0,.02,hb,Math.PI/2,Math.PI/6);{const d=m(new T.OctahedronGeometry(.13,0),ice(0x8be9ff,{emissiveIntensity:.8,opacity:1}),0,0,.12,hb);d.scale.set(1,1.25,.7);for(let i=0;i<6;i++){const a=i/6*6.2832+.52;bolt(Math.cos(a)*.19,Math.sin(a)*.19,.1,hb,.02)}}
 // ice growing on the tyre + stand
 const cr=(p,mt,x,y,z,s,rx,rz)=>{const o=G();const k=5+(rnd()*2|0);m(cyl(.5,.42,1.3,k),mt,0,.65,0,o);m(new T.ConeGeometry(.5,.6,k),mt,0,1.6,0,o);o.position.set(x,y,z);o.scale.set(s*.42,s*(.8+rnd()*.5),s*.42);o.rotation.set(rx,rnd()*3,rz);p.add(o);return o};
 const I1=ice(0x9fe4ff),I2=ice(0x5cc0ff),I3=ice(0xe2f8ff);const st0=G();g.add(st0);
 for(let i=0;i<30;i++){const x=(rnd()*2-1)*1.15;cr(st0,[I1,I2,I3][i%3],x,-1.32+rnd()*.05,.1+(rnd()*2-1)*.45,.16+rnd()*.24*(.4+Math.abs(x)),(rnd()-.4)*.9,-x*.55+(rnd()-.5)*.4)}
 for(const a of[2.2,2.4,2.62,.5,.72,-.1,3.4,1.2]){for(let j=0;j<4;j++){const b=a+(rnd()-.5)*.25;cr(g,[I1,I2,I3][j%3],Math.cos(b)*1.1,Math.sin(b)*1.1,(rnd()*2-1)*.3+.05,.1+rnd()*.17,(rnd()-.5)*.9,b-1.571+(rnd()-.5)*.7)}}
 const sn=new T.MeshStandardMaterial({color:0xf4faff,roughness:.7,bumpMap:grain,bumpScale:.6});for(let i=0;i<14;i++){const s=m(new T.SphereGeometry(.2+rnd()*.14,20,14),sn,(rnd()*2-1)*1.0,-1.36,(rnd()*2-1)*.5+.1,g);s.scale.y=.45}
 // crystal bouquet inside
 A.c=G();A.c.position.z=.02;g.add(A.c);const cs=[0x35d6ff,0x2f7bff,0x9b5cff,0x4dffe0,0xff5cc8];for(let i=0;i<19;i++){const r=i?.16+.3*Math.sqrt(i/19):0,a=i*2.4;const o=G();const mt=ice(cs[i%5],{emissiveIntensity:.42,opacity:1,roughness:.06});m(cyl(.11,.085,.5,6),mt,0,.25,0,o);m(new T.ConeGeometry(.11,.17,6),mt,0,.585,0,o);o.position.set(Math.cos(a)*r,Math.sin(a)*r,0);o.lookAt(new T.Vector3(Math.cos(a)*r*2.4,Math.sin(a)*r*2.4+.06,1).add(new T.Vector3()));o.rotateX(Math.PI/2);o.userData.s=.85+rnd()*.75-r*.5;A.c.add(o)}
 A.f=[];for(let i=0;i<16;i++){const mt=ice(cs[i%5],{emissiveIntensity:.4,opacity:1});const d=G();m(cyl(.13,.0,.17,8),mt,0,-.05,0,d);m(cyl(.085,.13,.07,8),mt,0,.07,0,d);g.add(d);A.f.push([d,rnd()*6.28,.7+rnd()*.7,rnd()*.12,rnd()*8])}
 const l=new T.PointLight(0x46c8ff,0,5,1.3);l.position.set(0,0,1);g.add(l);
 g.rotation.y=-.24;g.position.y=.12;return{g,up(p,t){w.rotation.z=Math.sin(p*6.2832)*.05+(t>0?-st(0,.36,t)*2.0944*2:0);A.h.rotation.z=st(.08,.34,t)*-6.2832;const u=st(.33,.45,t);A.h.position.z=.42+u*1.1;A.h.scale.setScalar(Math.max(.001,1-st(.42,.54,t)));
  const o=t>.36?bk(.36,.6,t):0;for(const v of A.b){v.rotation.z=o*1.38;v.position.x=.72+o*.18;v.scale.setScalar(1-.25*o)}core.emissiveIntensity=.8+.5*Math.sin(p*6.2832)+st(.1,.4,t)*3;l.intensity=st(.36,.5,t)*6;
  A.c.children.forEach((c,i)=>{const k=t>.4+i*.008?bk(.4+i*.008,.66+i*.012,t):0;const s=c.userData.s;c.visible=k>.01;c.scale.set(s*(.4+.6*k),s*1.55*k+.001,s*(.4+.6*k))});
  const j=t>.3&&t<.4?Math.sin(t*170)*.02:0;g.position.x=j;for(const[d,a,r,dl,q]of A.f){const k=(t-.42-dl)/.5;d.visible=k>0&&k<1;d.position.set(Math.cos(a)*r*1.5*st(0,1,k),Math.sin(a)*r*1.35*st(0,1,k)-.4*k*k,.5+k*.9);d.rotation.set(q+k*5,q+k*4,0);d.scale.setScalar((1-st(.7,1,k))*1.1+.001)}}}}

// ---------- 3: the clockwork puzzle box
function puzzle(){const g=G(),A={};const gr=P(0x0c6b34),gr2=P(0x12904a),wood=P(0x3a2416,{metalness:0,roughness:.55,bumpMap:brush,bumpScale:1}),glow=new T.MeshStandardMaterial({color:0x032010,emissive:0x5dffa0,emissiveIntensity:1});
 const b=G();g.add(b);const H=.86;A.top=G();b.add(A.top);m(box(1.6,1.6,1.6,.08),new T.MeshStandardMaterial({color:0x07130d,metalness:.6,roughness:.6}),0,0,0,A.core=G());b.add(A.core);
 for(const x of[-1,1])for(const y of[-1,1]){for(const z of[-1,1]){m(new T.SphereGeometry(.12,24,18),brass,x*H,y*H,z*H,y>0?A.top:b);}m(box(.12,.12,1.6,.03),brass,x*H,y*H,0,y>0?A.top:b);}
 A.po=[];for(const z of[-1,1])for(const x of[-1,1])A.po.push(m(box(.12,1.6,.12,.03),brass,x*H,0,z*H,b));for(const z of[-1,1])for(const y of[-1,1])m(box(1.6,.12,.12,.03),brass,0,y*H,z*H,y>0?A.top:b);
 for(const x of[-1,1])for(const z of[-1,1]){const f=m(new T.SphereGeometry(.16,24,18),brass,x*.78,-1.0,z*.78,b);f.scale.y=.75}
 // jigsaw tiles on three visible faces
 A.t=[];const a=.5,V=[[1,-1],[-1,1],[1,1]],Hh=[[-1,1],[1,-1],[1,1]];const mk=(par,fi)=>{for(let r=0;r<3;r++)for(let c=0;c<3;c++){const sg=(fi*3+r+c)%2?1:-1,e=[r?-V[c%3][r-1]:0,c<2?Hh[r][c]:0,r<2?V[c%3][r]:0,c?-Hh[r][c-1]:0];const o=G();o.position.set((c-1)*a,(1-r)*a,0);par.add(o);const s=jig(a*.965,e);m(ext(s,.13,.022),[(r+c)%2?gr:gr2][0],0,0,0,o);
   const k=(r*3+c+fi*2)%9;if(r===1&&c===1){}else if(k%3===0){const q=m(gear(.15,10,.05),k%2?gold:copper,0,0,.09,o);A.g.push([q,10,k%2?1:-1]);m(cyl(.035,.035,.09,16),chrome,0,0,.1,o,Math.PI/2)}else if(k%3===1){m(new T.TorusGeometry(.11,.02,10,30),brass,0,0,.075,o);m(cyl(.06,.06,.03,20),glow,0,0,.075,o,Math.PI/2).castShadow=false}else{for(const[x,y]of[[-.1,-.1],[.1,.1],[-.1,.1],[.1,-.1]])bolt(x,y,.08,o,.025);m(box(.12,.12,.04,.02),brass,0,0,.08,o,0,0,.785)}
   A.t.push([o,(c-1),(1-r),fi,rnd()*.09,(rnd()-.5)*3,(rnd()-.5)*3])}};A.g=[];
 const F=G();F.position.z=.84;b.add(F);mk(F,0);const Rr=G();Rr.position.x=.84;Rr.rotation.y=Math.PI/2;b.add(Rr);mk(Rr,1);const Tt=G();Tt.position.y=.84;Tt.rotation.x=-Math.PI/2;b.add(Tt);mk(Tt,2);const L=G();L.position.x=-.84;L.rotation.y=-Math.PI/2;b.add(L);mk(L,3);
 // big lock dial on the front, winding key on top
 const D=A.d=G();D.position.z=1.0;b.add(D);A.dg=m(gear(.37,16,.08),gold,0,0,0,D);m(new T.TorusGeometry(.24,.035,14,50),chrome,0,0,.05,D);m(cyl(.21,.21,.07,40),gr,0,0,.04,D,Math.PI/2);m(ext(jig(.17,[1,-1,1,-1]),.06,.012),gold,0,0,.1,D);
 const K=A.k=G();K.position.y=.98;b.add(K);m(cyl(.06,.06,.3,20),chrome,0,.08,0,K);m(cyl(.15,.17,.08,30),brass,0,-.02,0,K);for(const s of[-1,1]){m(new T.TorusGeometry(.15,.045,14,36),gold,s*.17,.34,0,K)}m(new T.SphereGeometry(.07,20,14),gr2,0,.27,0,K);
 // the prize: golden piece in rotating rings
 const Z=A.z=G();g.add(Z);A.pc=m(ext(jig(.62,[1,-1,1,1]),.2,.045),new T.MeshStandardMaterial({color:0xffc23a,metalness:.9,roughness:.26,emissive:0xff9a10,emissiveIntensity:.28}),0,0,0,Z);A.r=[.72,.86,1].map((r,i)=>{const q=G();Z.add(q);m(new T.TorusGeometry(r,.028,12,90),[gold,chrome,copper][i],0,0,0,q);for(let j=0;j<8;j++){const y=j/8*6.2832;m(new T.SphereGeometry(.05,14,10),j%2?glow:gold,Math.cos(y)*r,Math.sin(y)*r,0,q)}return q});
 const l=new T.PointLight(0x7dffb0,0,6,1.3);l.position.set(0,.6,.9);g.add(l);b.scale.setScalar(.86);b.rotation.y=-.5;
 return{g,up(p,t){const q=p*6.2832;for(const[o,n,s]of A.g)o.rotation.z=s*(p*6.2832/n*2+t*9);A.dg.rotation.z=-(p*6.2832/16*2);A.d.rotation.z=-st(0,.3,t)*4.71;A.d.position.z=1+st(.28,.4,t)*1.0;A.d.scale.setScalar(Math.max(.001,1-st(.36,.5,t)));A.k.rotation.y=.4+st(0,.3,t)*9.42+Math.sin(q)*.08;A.k.position.y=.98+st(.3,.44,t)*1.2;A.k.scale.setScalar(Math.max(.001,1-st(.36,.5,t)));
  glow.emissiveIntensity=1+.6*Math.sin(q)+st(0,.3,t)*2.5;b.position.y=t>0&&t<.32?Math.abs(Math.sin(t*70))*.03:0;b.rotation.z=t>0&&t<.32?Math.sin(t*95)*.022:0;
  for(const[o,x,y,f,d,rx,ry]of A.t){const e=st(.02+d*1.2,.2+d,t)*.11,k=cl((t-.32-d)/.5),z=1-(1-k)**2.6;o.position.set(x*a*(1+z*1.15),(y*a)*(1+z*1.0)-(f===2?0:.5*k*k),e+z*(f===2?.95:.95));o.rotation.set(rx*z*1.6,ry*z*1.6,rx*z);o.scale.setScalar(Math.max(.001,1-st(.5,.95,k)));}
  A.core.visible=t<.36;const dn=st(.44,.72,t);A.top.position.y=-1.42*dn;for(const q of A.po){q.scale.y=1-.82*dn;q.position.y=-.71*dn}const w=t>.38?bk(.38,.66,t):0;A.z.visible=w>.01;A.z.scale.setScalar(Math.max(.001,w*1.05));A.z.position.y=.05+w*.3;A.pc.rotation.y=-.3+(1-st(.4,1,t))*7;A.r[0].rotation.set(1.2+(1-t)*5,(1-t)*4,0);A.r[1].rotation.set(.5,(1-t)*-6+.9,0);A.r[2].rotation.set(1.35,.25+(1-t)*3,0);l.intensity=st(.34,.5,t)*8;b.scale.setScalar(.86*(1-.0*w))}}}
const made={};window.shot=(k,p,t)=>{sd=99;for(const q in made)made[q].s.visible=false;if(!made[k]){sd=k.length*31+5;const o={coin:engine,gem:wheel,pz:puzzle}[k]();const s=new T.Scene();s.environment=E;s.environmentIntensity=.85;s.add(o.g);const d=new T.DirectionalLight(0xfff1dc,3.4);d.position.set(-3,6,5);d.castShadow=true;d.shadow.mapSize.set(2048,2048);Object.assign(d.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6});d.shadow.bias=-.0006;d.shadow.normalBias=.02;d.shadow.radius=5;s.add(d);const r=new T.DirectionalLight({coin:0xff7a3a,gem:0x4aa8ff,pz:0x6affa8}[k],3);r.position.set(4,2,-4);s.add(r);made[k]={o,s}}
 const{o,s}=made[k];s.visible=true;o.up(p,t);const c=new T.PerspectiveCamera(27,1,.1,50);k==='gem'?c.position.set(0,.55,8.1):c.position.set(0,2.4,k==='pz'?8.9:9);c.lookAt(0,k==='coin'?.42:k==='gem'?0:.1,0);R.setClearColor(0,0);R.render(s,c);return R.domElement.toDataURL('image/png')};window.ok=1;
