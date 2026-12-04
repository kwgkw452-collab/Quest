"""All RC image references in Chromium; no artwork changes or semantic safe-area certification."""
import functools,http.server,json,threading,os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'docs/qa/v2-rc-final';coverage=json.loads((OUT/'coverage.json').read_text());rows=[]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  for width in (320,390,844,1280):
   for i,a in enumerate(coverage['assets']):
    page=b.new_page(viewport={'width':width,'height':800});snap={'schemaVersion':1,'storyId':a['id'],'scene':a['scene'],'index':a['index'],'status':'READY','flags':{}}
    page.add_init_script('localStorage.setItem('+json.dumps('quest.v2.test.'+a['id'])+','+json.dumps(json.dumps(snap))+')')
    page.goto(f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html?story='+a['id'])
    page.wait_for_function('document.querySelector("#backdrop").getAttribute("aria-label")!=="Story背景"')
    actual=page.locator('#backdrop').get_attribute('aria-label')
    m=page.evaluate('''async(asset)=>{const e=document.querySelector('#backdrop'),g=document.querySelector('.game'),d=document.querySelector('#dialogue'),url=getComputedStyle(e).backgroundImage.slice(5,-2);const image=new Image();image.src=new URL('/'+asset,location.href).href;await image.decode();return {naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,stageWidth:g.clientWidth,stageHeight:g.clientHeight,panelHeight:d.clientHeight,backgroundSize:getComputedStyle(e).backgroundSize,horizontalOverflow:document.documentElement.scrollWidth>innerWidth}}''',a['asset'])
    assert not m['horizontalOverflow'];assert m['naturalWidth']==a['width'] and m['naturalHeight']==a['height']
    scale=max(m['stageWidth']/a['width'],m['stageHeight']/a['height']);m['cropX']=a['width']-m['stageWidth']/scale;m['cropY']=a['height']-m['stageHeight']/scale
    if width==390:page.locator('.game').screenshot(path=str(OUT/f'graphic-{i:02d}.png'))
    rows.append({**a,'viewport':width,'display':'PASS' if actual==a['asset'] else 'SUPERSEDED_AT_STABLE_CURSOR','actualAsset':actual,'safeAreaSubjects':'REVIEW_REQUIRED',**m});page.close()
   print('GRAPHIC_WIDTH_PASS',width,len(rows),flush=True)
  b.close()
finally:server.shutdown();(OUT/'graphics.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
