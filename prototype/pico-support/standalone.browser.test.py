"""Pure Pico Support browser contract: NO Story Engine or Monster Battle imports."""
from pathlib import Path
import functools,http.server,threading,os,shutil,json
from playwright.sync_api import sync_playwright,expect
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
OUT=Path(os.environ.get('PICO_STANDALONE_EVIDENCE','/tmp/pico-standalone-evidence'));OUT.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/prototype/pico-support/standalone.html'
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('chromium') or shutil.which('google-chrome'))
 for width,height in [(1560,900),(390,844)]:
  page=browser.new_page(viewport={'width':width,'height':height});errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url)
  page.wait_for_function('window.PicoStandalone && PicoStandalone.snapshot().screen')
  assert page.locator('script').count()==2
  expect(page.locator('#actions button')).to_have_text(['次へ','ピコサポート'])
  page.get_by_role('button',name='ピコサポート').click()
  expect(page.locator('#actions button')).to_have_text(['次へ','英文を見る','日本語を見る','もう一度聞く'])
  assert page.get_by_role('button',name='もう一度聞く').is_disabled()
  page.get_by_role('button',name='日本語を見る').click()
  assert 'ロングリバー' in page.locator('#text').inner_text()
  page.get_by_role('button',name='英文を見る').click()
  assert 'Long River' in page.locator('#text').inner_text()
  page.screenshot(path=str(OUT/f'pico-story-{width}.png'))
  page.locator('#battle').click()
  expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート','冒険に戻る'])
  assert page.locator('#question-return').is_hidden()
  assert page.locator('#actions button').nth(2).evaluate('(e)=>e.previousElementSibling.textContent')=='ピコサポート'
  for n in [1,2,3,3]:
   page.get_by_role('button',name='ピコサポート').click()
   assert page.evaluate('PicoStandalone.snapshot().screen.supportStage')==n
   assert page.evaluate('PicoStandalone.snapshot().screen.dialogueHeight')==140
  page.screenshot(path=str(OUT/f'pico-battle-{width}.png'))
  page.locator('#wrong').click()
  assert page.evaluate('PicoStandalone.snapshot().screen.dialogueHeight')==140
  assert 'apple と聞こえたよ' in page.locator('#support').inner_text()
  expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート','冒険に戻る'])
  page.screenshot(path=str(OUT/f'pico-feedback-{width}.png'))
  page.locator('#next').click()
  assert page.evaluate('PicoStandalone.snapshot().screen.supportStage')==0
  page.get_by_role('button',name='冒険に戻る').click()
  assert 'SKIP_QUESTION' in page.evaluate('PicoStandalone.snapshot().events')
  assert not errors,errors
  results.append(dict(width=width,height=height,story='2→4',battle='3-inline',hint='1→2→3→3',feedback=140,errors=errors))
  page.close()
 browser.close()
(OUT/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
print('PICO_STANDALONE_PASS',len(results))
server.shutdown()
