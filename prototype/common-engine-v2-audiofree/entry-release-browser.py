"""Canonical entry, loaded-byte provenance, fail-closed stale data/runtime checks.
Real Chromium/DOM and existing authored Story; microphone events are simulated.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import hashlib,json,os
from shutil import which
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2]
CLIENT='prototype/common-engine-v2-audiofree/'
OUT=Path(os.environ.get('V2_ENTRY_EVIDENCE','/tmp/quest-v2-entry-evidence'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
records=[]
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT)) as server,sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 try:browser=pw.chromium.launch(headless=True)
 except Exception:
  chrome=which('google-chrome') or which('chromium')
  if not chrome:raise
  browser=pw.chromium.launch(headless=True,executable_path=chrome,args=['--no-sandbox'])
 base=os.environ.get('V2_ENTRY_BASE',f'http://127.0.0.1:{server.server_port}/'+CLIENT)
 for story in ('S005','S006','S007','S008'):
  for entry in ('play.html','journey.html','unified.html'):
   page=browser.new_page(viewport={'width':1200,'height':750});loaded=[];errors=[]
   def capture(response):
    name=response.url.split('?',1)[0].split('/'+CLIENT)[-1]
    if name.endswith(('.js','.css','.json')):
     data=response.body();loaded.append({'url':response.url,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data)})
   page.on('response',capture);page.on('pageerror',lambda e:errors.append(str(e)))
   page.add_init_script("window.SpeechRecognition=class{start(){window.rec=this}abort(){}}")
   page.goto(base+entry+'?story='+story+'#play')
   page.get_by_role('button',name='次へ',exact=True).wait_for()
   assert '/unified.html?story='+story in page.url and page.url.endswith('#play')
   assert not any(any(x in item['url'] for x in ('/play.js','/play.css','legacy-')) for item in loaded),loaded
   page.locator('.game').screenshot(path=OUT/f'{story}-{entry}-normal.png')
   for _ in range(180):
    if page.get_by_role('button',name='話す',exact=True).count():break
    page.get_by_role('button',name='次へ',exact=True).click()
   expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート'])
   goal=page.locator('#text').inner_text()
   for _ in range(4):page.get_by_role('button',name='ピコサポート',exact=True).click()
   hint=page.locator('#support').inner_text()
   page.get_by_role('button',name='話す',exact=True).click()
   expect(page.locator('#support')).to_contain_text('聞き取り中…')
   expect(page.locator('#text')).to_have_text(goal)
   page.locator('.game').screenshot(path=OUT/f'{story}-{entry}-listening3.png')
   page.get_by_role('button',name='冒険に戻る',exact=True).click()
   page.get_by_role('button',name='次へ',exact=True).wait_for()
   assert page.locator('#text').inner_text()!=goal
   assert not errors,errors
   records.append({'story':story,'entry':entry,'canonical':page.url,'stage3':hint,'loaded':loaded})
   page.close()
 # Stale Story bytes must never reach the runner or erase a valid checkpoint.
 page=browser.new_page();page.goto(base+'unified.html?story=S005');page.get_by_role('button',name='次へ',exact=True).wait_for()
 saved=page.evaluate("localStorage.getItem('quest.v2.test.S005')")
 path=ROOT/CLIENT/'stories/S005/story.json';stale=json.loads(path.read_text());stale['id']='S006'
 page.route('**/stories/S005/story.json',lambda route:route.fulfill(json=stale))
 page.locator('#restart').click();expect(page.locator('#text')).to_contain_text('RELEASE_DATA_MISMATCH')
 assert page.evaluate("localStorage.getItem('quest.v2.test.S005')")==saved
 assert page.locator('#actions').get_by_role('button',name='話す',exact=True).count()==0
 page.close()
 # A stale engine cannot execute under the new HTML integrity binding.
 page=browser.new_page();page.route('**/quest-v2.browser.js*',lambda route:route.fulfill(body='window.__staleEngineExecuted=true;',content_type='application/javascript'))
 page.goto(base+'unified.html?story=S005');assert not page.evaluate('window.__staleEngineExecuted')
 assert page.get_by_role('button',name='次へ',exact=True).count()==0
 page.close();browser.close();server.shutdown()
(OUT/'loaded-resources.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
print('ENTRY_RELEASE_PASS: 3 entries x S005-S008; exact loaded bytes; no legacy runtime; two controls; listening; direct return; stale Story/engine rejected; Save retained')
