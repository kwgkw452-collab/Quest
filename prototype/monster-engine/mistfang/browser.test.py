"""Mistfang actual Chromium DOM + original four fixed graphic assets.
SpeechRecognition alone is mocked; screenshots and results are not real-mic QA."""
from pathlib import Path
import functools,http.server,threading,os,shutil,json
from playwright.sync_api import sync_playwright,expect
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2]
OUT=Path(os.environ.get('MISTFANG_EVIDENCE','/tmp/mistfang-evidence'));OUT.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/prototype/monster-engine/mistfang/index.html'
MOCK="""(()=>{const queue=[];window.mockMic={queue:text=>queue.push(text),starts:0};class SR{start(){window.mockMic.starts++;const text=queue.shift()||'rain';setTimeout(()=>{const a=[{transcript:text}];a.isFinal=true;this.onresult?.({resultIndex:0,results:[a]});this.onend?.();},100)}abort(){}}window.SpeechRecognition=SR;})();"""
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('chromium') or shutil.which('google-chrome'))
 for width,height in [(1560,900),(390,844)]:
  page=browser.new_page(viewport={'width':width,'height':height});page.add_init_script(MOCK)
  errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
  page.goto(url);page.wait_for_function("window.MistfangDemo && MistfangDemo.snapshot().phase==='intro'",timeout=60000)
  assert page.evaluate('MistfangDemo.snapshot().artCount')==4
  assert page.locator('#art').evaluate('(e)=>e.naturalWidth')==1560
  intro=[]
  for i in range(20):
   phase=page.evaluate('MistfangDemo.snapshot().phase')
   if phase=='battle':break
   intro.append(page.locator('#text').inner_text())
   if i==0:
    page.get_by_role('button',name='ピコサポート').click()
    expect(page.locator('#actions button')).to_have_text(['次へ','英文を見る','日本語を見る','もう一度聞く'])
    page.get_by_role('button',name='日本語を見る').click()
    assert 'モーニングガーデン' in page.locator('#text').inner_text()
    page.get_by_role('button',name='英文を見る').click()
   page.get_by_role('button',name='次へ').click()
  assert page.evaluate('MistfangDemo.snapshot().phase')=='battle'
  assert len(intro)==12,len(intro)
  assert page.locator('#art').get_attribute('data-stage')=='0'
  expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート','冒険に戻る'])
  assert page.locator('#question-return').is_hidden()
  assert page.locator('#actions button').nth(2).evaluate('(e)=>e.previousElementSibling.textContent')=='ピコサポート'
  for stage,fragment in [(1,'晴れ'),(2,'雪'),(3,'rain'),(3,'rain')]:
   page.get_by_role('button',name='ピコサポート').click()
   assert page.locator('#dialogue').get_attribute('data-support-stage')==str(stage)
   assert fragment in page.locator('#support').inner_text()
  page.screenshot(path=str(OUT/f'mistfang-{width}-start.png'))
  def speak(word):
   page.evaluate('(s)=>mockMic.queue(s)',word)
   page.get_by_role('button',name='話す').click()
   page.wait_for_function("() => MistfangDemo.snapshot().state?.phase!=='listening'",timeout=20000)
  speak('apple')
  assert page.evaluate('MistfangDemo.snapshot().state.count')==0
  speak('rain')
  assert page.evaluate('MistfangDemo.snapshot().state.count')==1
  assert page.locator('#art').get_attribute('data-stage')=='1'
  page.screenshot(path=str(OUT/f'mistfang-{width}-stage1.png'))
  speak('rain')
  assert page.evaluate('MistfangDemo.snapshot().state.count')==1
  speak('snow')
  assert page.locator('#art').get_attribute('data-stage')=='2'
  page.screenshot(path=str(OUT/f'mistfang-{width}-stage2.png'))
  speak('wind')
  assert page.locator('#art').get_attribute('data-stage')=='3'
  page.wait_for_function("MistfangDemo.snapshot().phase==='ending'")
  page.screenshot(path=str(OUT/f'mistfang-{width}-stage3.png'))
  assert 'Very good!' in page.locator('#text').inner_text()
  for i in range(5):
   if page.evaluate('MistfangDemo.snapshot().phase')=='complete':break
   page.get_by_role('button',name='次へ').click()
  assert page.evaluate('MistfangDemo.snapshot().phase')=='complete'
  assert not errors,errors
  page.reload();page.wait_for_function("MistfangDemo.snapshot().phase==='intro'",timeout=60000)
  for i in range(20):
   if page.evaluate('MistfangDemo.snapshot().phase')=='battle':break
   page.get_by_role('button',name='次へ').click()
  assert page.evaluate('MistfangDemo.snapshot().state.count')==0
  page.get_by_role('button',name='冒険に戻る').click()
  page.wait_for_function("MistfangDemo.snapshot().phase==='rescued'")
  assert page.evaluate('MistfangDemo.snapshot().state.skipped') is True
  assert page.evaluate('MistfangDemo.snapshot().state.count')==0
  page.screenshot(path=str(OUT/f'mistfang-{width}-rescue.png'))
  assert not errors,errors
  results.append({'width':width,'height':height,'introLines':len(intro),'artDecoded':4,'stages':[0,1,2,3],'recognition':'mock','ending':'complete','rescue':'inline-third-button','errors':errors})
  page.close()
 browser.close()
(OUT/'results.json').write_text(json.dumps({'status':'PASS','cases':results},indent=2,ensure_ascii=False))
print('MISTFANG_CHROME',len(results),'viewports PASS')
server.shutdown()
