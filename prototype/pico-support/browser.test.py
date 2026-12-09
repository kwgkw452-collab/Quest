"""Standalone Pico gate: loads no common V2 code, tests real Chrome DOM with mock inputs."""
import functools,http.server,threading,os,json,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1];OUT=Path(os.environ.get('PICO_EVIDENCE','/tmp/pico-independent-evidence'));OUT.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=os.environ.get('PICO_DEMO_URL') or f'http://127.0.0.1:{server.server_port}/prototype/pico-support/demo.html';report=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('google-chrome') or shutil.which('chromium'))
 for w,h in [(1560,900),(390,844),(375,667),(844,390),(390,280)]:
  page=browser.new_page(viewport={'width':w,'height':h});requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base)
  if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
  page.locator('#actions button').first.wait_for(timeout=60000)
  assert not any('common-engine' in u or 'stories/' in u for u in requests),requests
  expect(page.locator('#actions button')).to_have_text(['次へ','ピコサポート']);page.get_by_role('button',name='ピコサポート',exact=True).click();expect(page.locator('#actions button')).to_have_text(['次へ','英文を見る','日本語を見る','もう一度聞く']);assert page.get_by_role('button',name='もう一度聞く',exact=True).is_disabled();page.get_by_role('button',name='日本語を見る',exact=True).click();assert '冒険を始めよう' in page.locator('#text').inner_text();page.get_by_role('button',name='英文を見る',exact=True).click();assert 'Let’s begin' in page.locator('#text').inner_text()
  for mode in ['Question','Listening','REJECT','UNKNOWN','NextQuestion']:
   page.get_by_role('button',name=mode,exact=True).click()
   for stage in [0,1,2,3,3]:
    if not stage:page.screenshot(path=str(OUT/f'standalone-{w}x{h}-{mode}-initial.png'))
    if stage:page.get_by_role('button',name='ピコサポート',exact=True).click()
    assert int(page.locator('#dialogue').get_attribute('data-support-stage'))==stage
    # The same question preserves support; the next key resets it below.
    if mode=='Listening':assert page.get_by_role('button',name='話す',exact=True).is_disabled()
    d=page.locator('#question-return').evaluate('b=>{const r=b.getBoundingClientRect(),d=document.querySelector("#dialogue").getBoundingClientRect(),s=document.querySelector("#stage").getBoundingClientRect();return {rect:r.toJSON(),hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b,height:innerHeight,dialogue:d.height,stageWidth:s.width,sameConsole:b.closest("[data-pico-console]")===document.querySelector("#dialogue").parentElement,buttonPosition:getComputedStyle(b).position,overlap:Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>.5&&Math.min(r.right,s.right)-Math.max(r.left,s.left)>.5}}')
    assert d['hit'] and 0<=d['rect']['top']<d['rect']['bottom']<=h and not d['overlap'],d
    assert d['sameConsole'] and d['buttonPosition']=='static',d
    expected=140 if not stage and mode in ['REJECT','UNKNOWN'] else 108
    assert abs(d['dialogue']*1560/d['stageWidth']-expected)<.25,d
    assert page.evaluate('()=>{const s=document.querySelector("#support"),a=document.querySelector("#actions").getBoundingClientRect(),r=s.getBoundingClientRect();return !s.textContent||r.bottom<=a.top+.5}')
    assert not page.get_by_role('button',name='聞き取りをやめる',exact=True).count()
    report.append({'viewport':[w,h],'mode':mode,'stage':stage,**d})
   page.screenshot(path=str(OUT/f'standalone-{w}x{h}-{mode}.png'));page.get_by_role('button',name='冒険に戻る',exact=True).click();assert json.loads(page.locator('#events').inner_text().splitlines()[-1])['type']=='SKIP_QUESTION'
   # reset is an explicit host context change, never a fake Story advancement.
   page.get_by_role('button',name='Story',exact=True).click()
  assert not errors,errors;page.close()
 browser.close()
(OUT/'standalone.json').write_text(json.dumps({'cases':report,'result':'PASS','hostRuntimeRequests':0},ensure_ascii=False,indent=2));print('STANDALONE',len(report),'DOM cases PASS')
server.shutdown()
