"""Real Chromium DOM contract: same Pico.createView for Story and Monster Battle.
    Mocked recognition only. Captures evidence; never declares microphone PASS."""
from pathlib import Path
import functools,http.server,threading,os,shutil,json
from playwright.sync_api import sync_playwright,expect
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUT=Path(os.environ.get('MONSTER_PICO_EVIDENCE','/tmp/monster-pico-evidence'))
OUT.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/prototype/monster-engine/browser-demo.html'
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('chromium') or shutil.which('google-chrome'))
 for width,height in [(1560,900),(390,844),(375,667)]:
  page=browser.new_page(viewport={'width':width,'height':height})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url);expect(page.locator('#actions button')).to_have_text(['次へ','ピコサポート'])
  assert page.locator('#dialogue').get_attribute('data-pico-version')=='1.0.0'
  page.get_by_role('button',name='次へ',exact=True).click()
  expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート'])
  assert page.locator('#question-return').is_visible()
  assert page.locator('#question-return').get_attribute('data-pico-placement')=='console'
  assert page.locator('#dialogue').get_attribute('data-support-stage')=='0'
  for n in [1,2,3,3]:
   page.get_by_role('button',name='ピコサポート',exact=True).click()
   assert page.locator('#dialogue').get_attribute('data-support-stage')==str(n)
   support=page.locator('#support').inner_text()
   assert (['晴れ','雪','rain'][min(n,3)-1] in support),support
   if n<3: assert not any(word in support.lower() for word in ['sunny','rainy','cloudy','snowy','rain'])
   expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート'])
  page.screenshot(path=str(OUT/f'battle-support-{width}.png'))
  page.get_by_role('button',name='話す',exact=True).click() # apple
  assert 'apple と聞こえたよ' in page.locator('#support').inner_text()
  assert page.evaluate('window.__test.get().state.count')==0
  page.screenshot(path=str(OUT/f'battle-rejection-{width}.png'))
  page.get_by_role('button',name='話す',exact=True).click() # sunny
  assert page.evaluate('window.__test.get().state.count')==1
  assert page.locator('#dialogue').get_attribute('data-support-stage')=='0'
  page.get_by_role('button',name='話す',exact=True).click() # duplicate sunny
  assert page.evaluate('window.__test.get().state.count')==1
  page.get_by_role('button',name='話す',exact=True).click() # rainy
  assert page.evaluate('window.__test.get().state.count')==2
  page.get_by_role('button',name='話す',exact=True).click() # cloudy
  assert page.evaluate('window.__test.get().state.count')==3
  assert page.evaluate('window.__test.get().phase')=='end'
  page.screenshot(path=str(OUT/f'battle-ending-{width}.png'))
  page.reload()
  page.get_by_role('button',name='次へ',exact=True).click()
  assert page.evaluate('window.__test.get().state.count')==0
  page.get_by_role('button',name='冒険に戻る',exact=True).click()
  assert page.evaluate('window.__test.get().state.skipped') is True
  assert page.evaluate('window.__test.get().state.count')==0
  assert page.evaluate('window.__test.get().phase')=='end'
  page.screenshot(path=str(OUT/f'battle-rescue-{width}.png'))
  assert not errors,errors
  results.append({'viewport':[width,height],'storyButtons':2,'questionButtons':2,'rescue':'console','support':[1,2,3,3],'recognition':'mock','correct':3,'pageErrors':errors})
  page.close()
 browser.close()
(OUT/'results.json').write_text(json.dumps({'result':'PASS','type':'browser-mock','cases':results},ensure_ascii=False,indent=2))
print('PICO_MONSTER_BROWSER',len(results),'viewports PASS')
server.shutdown()
