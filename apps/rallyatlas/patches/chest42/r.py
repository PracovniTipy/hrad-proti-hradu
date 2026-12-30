import sys,base64,io,os
from PIL import Image
from playwright.sync_api import sync_playwright as P
full=len(sys.argv)>1
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
    g.goto('file://'+os.getcwd()+'/i.html');g.wait_for_function('window.ok',timeout=120000)
    im=lambda k,p,t:Image.open(io.BytesIO(base64.b64decode(g.evaluate('([k,p,t])=>shot(k,p,t)',[k,p,t]).split(',')[1]))).convert('RGBA')
    if not full:
        o=Image.new('RGBA',(5*400,1200),(16,20,28,255))
        for r,k in enumerate(['coin','gem','pz']):
            for c,t in enumerate([0,.3,.46,.62,1]):
                x=im(k,0,t).resize((400,400));o.paste(x,(c*400,r*400),x)
        o.convert('RGB').save('sheet.jpg',quality=90)
    else:
        N,F,C=8,22,6
        for k in ['coin','gem','pz']:
            S0=int(sys.argv[1]);o=Image.new('RGBA',(C*S0,5*S0))
            for i in range(N+F):
                a,t=(i/N,0) if i<N else (0,(i-N+1)/F)
                o.paste(im(k,a,t).resize((S0,S0),Image.LANCZOS),(i%C*S0,i//C*S0))
            o.save(k+'.webp',quality=80,alpha_quality=85,method=6);print(k,os.path.getsize(k+'.webp'))
    b.close()
