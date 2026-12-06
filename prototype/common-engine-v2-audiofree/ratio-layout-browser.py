"""Limited acceptance of the approved ratio-only shared V2 change.
Real DOM/Graphic geometry; mock recognition. No image processing or Story edits.
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import json,os
from shutil import which
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2];CLIENT='prototype/common-engine-v2-audiofree/'
OUT=Path(os.environ.get('RATIO_EVIDENCE','/tmp/v2-ratio-evidence'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
records=[]
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT)) as server,sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 try:browser=pw.chromium.launch(headless=True)
 except Exception:browser=pw.chromium.launch(executable_path=which('google-chrome') or which('chromium'),args=['--no-sandbox'])
 for width,height in [(1560,900),(390,844),(844,390)]:
  page=browser.new_page(viewport={'width':width,'height':height});page.add_init_script('window.SpeechRecognition=class{start(){window.rec=this}abort(){}}')
  page.goto(f'http://127.0.0.1:{server.server_port}/{CLIENT}unified.html?story=S008')
  button=lambda s:page.get_by_role('button',name=s,exact=True)
  button('次へ').wait_for()
  def measure(name,fraction):
   value=page.evaluate('''async()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};
    const game=document.querySelector('.game'),image=document.querySelector('#backdrop'),dialog=document.querySelector('#dialogue');
    const png=new Image();png.src=getComputedStyle(image).backgroundImage.slice(5,-2);await png.decode();
    const g=rect(game),im=rect(image),d=rect(dialog),scale=Math.min(im.w/png.naturalWidth,im.h/png.naturalHeight);
    return {game:g,graphic:im,dialog:d,drawn:{w:png.naturalWidth*scale,h:png.naturalHeight*scale},border:getComputedStyle(game).borderTopWidth,asset:png.src,buttons:[...document.querySelectorAll('#actions button')].map(b=>({label:b.textContent,...rect(b)})),text:[...document.querySelectorAll('#text,#support')].map(e=>({text:e.textContent,client:e.clientHeight,scroll:e.scrollHeight}))};
   }''')
   assert abs(value['dialog']['h']-value['drawn']['h']*fraction)<=1/64+.001,(name,value)
   assert abs(value['graphic']['h']-(value['game']['h']-2))<.05,value
   assert abs(value['graphic']['w']-(value['game']['w']-2))<.05,value
   assert abs(value['dialog']['bottom']-value['graphic']['bottom'])<.05,value
   assert all(x['scroll']<=x['client']+1 for x in value['text']),(name,'text clipped',value)
   assert all(b['y']>=value['dialog']['y']-.05 and b['bottom']<=value['dialog']['bottom']+.05 for b in value['buttons']),(name,'button clipped',value)
   value.update(state=name,viewport=[width,height],ratio=value['dialog']['h']/value['drawn']['h'],referenceByOuterFrame=720*value['dialog']['h']/value['game']['h'])
   records.append(value);page.locator('.game').screenshot(path=OUT/f'{width}-{height}-{name}.png');return value
  measure('dialogue',.15)
  for _ in range(180):
   if button('話す').count():break
   button('次へ').click()
  goal=page.locator('#text').inner_text();base=measure('support0',.15)
  def fixed(name,fraction):
   expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート']);expect(page.locator('#text')).to_have_text(goal)
   m=measure(name,fraction)
   for key in ['w','h']:assert abs(m['graphic'][key]-base['graphic'][key])<.05,(name,'Graphic frame changed')
   for key in ['w','h']:assert abs(m['drawn'][key]-base['drawn'][key])<.05,(name,'Graphic scale changed')
  button('話す').click();fixed('listening0',.15)
  page.evaluate("rec.onresult({results:[[{transcript:'xyzzy'}]]});rec.onend?.()")
  expect(button('話す')).to_be_enabled();fixed('feedback',140/720)
  for i in [1,2,3,3]:button('ピコサポート').click();fixed('support'+str(i),140/720)
  button('話す').click();fixed('listening3',140/720)
  page.evaluate("rec.onerror({error:'no-speech'});rec.onend?.()")
  expect(button('話す')).to_be_enabled();fixed('no-speech3',140/720)
  question=page.evaluate("JSON.parse(document.querySelector('#log').textContent.trim().split('\\n').find(x=>JSON.parse(x).type==='challenge')).id")
  current=json.loads((ROOT/CLIENT/'stories/catalog.json').read_text());entry=next(x for x in current['stories'] if x['id']=='S008');pack=json.loads((ROOT/CLIENT/'stories'/entry['path'].removeprefix('./')).read_text())
  button('話す').click();page.evaluate('(text)=>{rec.onresult({results:[[{transcript:text}]]});rec.onend?.()}',pack['challenges'][question]['modelEn'])
  button('次へ').wait_for();measure('accepted-next-line',.15)
  for _ in range(180):
   if button('話す').count():break
   button('次へ').click()
  assert not page.locator('#support').inner_text();measure('next-question0',.15)
  page.close()
 browser.close();server.shutdown()
(OUT/'geometry.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
print('RATIO_LAYOUT_PASS: PC / iPhone-equivalent portrait+landscape; 15% / 140:720; Graphic full frame and drawn size invariant; text/buttons fit; support/listening/feedback/accept/reset')
