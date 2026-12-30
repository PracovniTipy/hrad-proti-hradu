import base64,io,os
from PIL import Image
from playwright.sync_api import sync_playwright as P
K='ota vera kessler sund ramsey cruz eld zero mori moto brandl sol kleist muir'.split()
with P() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',e))
    g.goto('file://'+os.getcwd()+'/ib.html');g.wait_for_function('window.ok')
    o=Image.new('RGBA',(7*300,600))
    for i,k in enumerate(K):o.paste(Image.open(io.BytesIO(base64.b64decode(g.evaluate('k=>shot(k)',k).split(',')[1]))).convert('RGBA').resize((300,300),Image.LANCZOS),(i%7*300,i//7*300))
    o.save('bust.webp',quality=84,method=6);q=Image.new('RGB',o.size,(28,34,44));q.paste(o,(0,0),o);q.save('bust.jpg');print(os.path.getsize('bust.webp'));b.close()
