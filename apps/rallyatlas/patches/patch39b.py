# try things on the car before buying them
import sys
p=sys.argv[1];s=open(p,encoding='utf8').read()
def r(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n:raise SystemExit(f'{c}x: {a[:100]}')
    s=s.replace(a,b)
r('driver:t,num:""+Dt.num}}','driver:t,num:""+Dt.num,...W.pv&&W.pv.c===n?W.pv.o:{}}}')
# garage: what is being tried is marked and gets its own bar
r('class="ob${h===c?" on":""}" data-a="opt"','class="ob${h===c?" on":""}${pvOn(l,c)}" data-a="opt"')
r('class="ob${a===f?" on":""}" data-a="ext"','class="ob${a===f?" on":""}${pvOn(t,f)}" data-a="ext"')
r('"shop"+(u?" lk":"")','"shop"+(u?" lk":"")+pvOn(ri,o)')
r('function tC(){let n=Ie[le]','var pvOn=(k,i)=>W.pv&&W.pv.k===k&&W.pv.i===i?" pvw":"",pvSet=(k,i,o,n,ic,c,ok)=>{if(W.pv&&W.pv.k===k&&W.pv.i===i){pvBuy();return}W.pv={c:le,k,i,o,n,ic,p:c,ok};De.shift();Qe()},pvBuy=()=>{let v=W.pv;v&&mA(v.n,v.ic,v.p,()=>{W.pv=null;v.ok()})},pvBar=()=>W.pv&&W.pv.c===le?`<div class="pvb"><p><small>${ut("Trying on","Zkou\\u0161\\xED\\u0161")}</small><b>${W.pv.n}</b></p><button class="race sm" data-a="pvbuy">${ut("Buy","Koupit")} ${Be.coin}${rn(W.pv.p)}</button><button class="pvx" data-a="pvoff">${ut("Take off","Sundat")}</button></div>`:"";function tC(){let n=Ie[le]')
r('.join("")}</div>${A}</section>`})','.join("")}</div>${A}</section>${pvBar()}`})')
# taps
r('mA(f[4][r],t.querySelector(".px,.sw")?.outerHTML||"",f[3],u)','pvSet(i.k,r,{[i.k]:r},f[4][r],t.querySelector(".px,.sw")?.outerHTML||"",f[3],u)')
r('mA(t.querySelector("span")?.textContent||"",t.querySelector(".px,.sw")?.outerHTML||"",r[1],A)','pvSet(i.k,o,{[{p:"p",a:"a",l:"style",r:"rim",f:"fin"}[i.k]]:o},t.querySelector("span")?.textContent||"",t.querySelector(".px,.sw")?.outerHTML||"",r[1],A)')
r('sn(`You need ${aA[r]} stars for ${qc[r]} parts`)):mA(Or({s:ri,t:r,b:o}),$e(ri,$i({t:r,b:o})),_c(r,o),()=>{','sn(`You need ${aA[r]} stars for ${qc[r]} parts`)):(ri==="tyr"||ri==="aer"?(n,ic,c,ok)=>pvSet(ri,$i({t:r,b:o}),{[ri==="tyr"?"tyre":"aero"]:$i({t:r,b:o})},n,ic,c,ok):mA)(Or({s:ri,t:r,b:o}),$e(ri,$i({t:r,b:o})),_c(r,o),()=>{')
r('mr:','mr:',s.count('mr:'))
# tapping the item that is already fitted, or leaving, ends the try-on
r('let s=r=>it.coins<r?(De.deny()','if(e==="pvbuy"){pvBuy();return}if(W.pv&&!["pay","askx","cur","zoom","buyp"].includes(e)&&!((e==="opt"||e==="ext")&&W.pv.k===i.k&&W.pv.i===+i.i)){W.pv=null;W.mode==="menu"&&He==="garage"&&(rr(le),(e==="pvoff"||e==="opt"||e==="ext")&&Qe());if(e==="pvoff")return}let s=r=>it.coins<r?(De.deny()')
i=s.index('</style>')
s=s[:i]+'''.pvb{position:absolute;left:50%;top:calc(var(--u)*8.4);transform:translateX(-50%);display:flex;align-items:center;gap:.8em;background:rgba(20,23,29,.92);border-left:.3em solid var(--yel);padding:.45em .7em .45em .9em;z-index:3;white-space:nowrap}.pvb p{margin:0;display:grid;line-height:1.1}.pvb small{color:var(--yel)}.pvb b{font-size:1.15em}.pvb .race.sm{padding:.4em .9em .45em}.pvx{background:#39414d;color:#fff;border:0;font:inherit;font-weight:800;padding:.5em .9em;min-height:2.4em}.ob.pvw,.ob.pt.pvw{border-color:var(--yel);background:#4a4430}'''+s[i:]
open(p,'w',encoding='utf8').write(s);print('ok')
