"""Chrome interaction evidence. Mock SpeechRecognition ONLY; no Battle/Pico cursor injection."""
from pathlib import Path
import functools,http.server,threading,os,shutil,json,hashlib,subprocess
from playwright.sync_api import sync_playwright,expect
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
OUT=Path(os.environ.get('MONSTER_PICO_EVIDENCE','/tmp/monster-pico-evidence'));OUT.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('MONSTER_URL') or f'http://127.0.0.1:{server.server_port}/prototype/monster-engine/browser-demo.html'
MOCK="""(()=>{let live=null;const queue=[];window.mockMic={starts:0,aborts:0,queue:(text,status='final')=>queue.push({text,status}),release:()=>live&&live.emit()};class SR{start(){window.mockMic.starts++;const plan=queue.shift()||{status:'hold',text:'rain'};const result=this.onresult,error=this.onerror,end=this.onend;live=this;this.emit=()=>{if(plan.status==='final'||plan.status==='hold'){const a=[{transcript:plan.text}];a.isFinal=true;result?.({resultIndex:0,results:[a]});}else error?.({error:plan.status});end?.();};if(plan.status!=='hold')setTimeout(()=>this.emit(),120);}abort(){window.mockMic.aborts++;}}window.SpeechRecognition=SR;})();"""
results=[]
source_paths=['prototype/pico-support/index.js','prototype/pico-support/pico.css']+['prototype/monster-engine/'+f for f in ['index.js','pico-bridge.js','weather-hints.js','speech-session.js','browser-demo.js','browser-demo.css']]
expected_sources={f:hashlib.sha256((ROOT/f).read_bytes()).hexdigest() for f in source_paths}
expected_core=hashlib.sha256(subprocess.check_output(['git','show','c8ec26ecdc9a91961b2d9c7077a44928ad701299:prototype/common-engine-v2-audiofree/quest-v2.browser.js'],cwd=ROOT)).hexdigest()
def state(page):return page.evaluate('MonsterDemo.snapshot()')
def btn(page,name):return page.get_by_role('button',name=name,exact=True)
def geometry(page):
 return page.evaluate("""()=>{const ids=['text','support','actions','question-return'];const out={};for(const id of ids){const e=(id==='question-return'?document.querySelector('#actions [data-command="SKIP_QUESTION"]'):null)||document.getElementById(id),r=e.getBoundingClientRect();out[id]={x:r.x,y:r.y,width:r.width,height:r.height,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight};if(e.hidden||getComputedStyle(e).display==='none')continue;if(r.width<=0||r.height<=0||r.x<-.5||r.right>innerWidth+.5||r.y<-.5||r.bottom>innerHeight+.5)throw Error('Outside viewport '+id+JSON.stringify(out[id]));if(e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1)throw Error('Clipped '+id);if(id==='question-return'&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==e)throw Error('Rescue occluded');}const a=document.getElementById('actions').getBoundingClientRect(),r=document.querySelector('#actions [data-command="SKIP_QUESTION"]').getBoundingClientRect();if(Math.abs(a.bottom-r.bottom)>1||r.left<a.left||r.right>a.right)throw Error('Rescue must share the action row');return out;}""")
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('chromium') or shutil.which('google-chrome'))
 for width,height in [(1560,720),(1280,720),(844,390),(390,844),(375,667)]:
  page=browser.new_page(viewport={'width':width,'height':height});page.add_init_script(MOCK)
  errors=[];sources={};page.on('pageerror',lambda e:errors.append(str(e)))
  def source(response):
   if response.status!=200:return
   if any(response.url.endswith('/'+f) for f in source_paths) or 'c8ec26ecdc9a91961b2d9c7077a44928ad701299/' in response.url:
    sources[response.url]=hashlib.sha256(response.body()).hexdigest()
  page.on('response',source)
  page.goto(url,wait_until='domcontentloaded')
  # Public CDN requires a normal first-visit consent click before serving HTML.
  consent=page.get_by_role('button',name='Open the page',exact=True)
  if consent.count():consent.click();page.wait_for_load_state('domcontentloaded')
  expect(btn(page,'次へ')).to_be_visible()
  expect(page.locator('#actions button')).to_have_text(['次へ','ピコサポート'])
  btn(page,'ピコサポート').click();expect(page.locator('#actions button')).to_have_text(['次へ','英文を見る','日本語を見る','もう一度聞く'])
  assert btn(page,'もう一度聞く').is_disabled();btn(page,'日本語を見る').click();assert '天気' in page.locator('#text').inner_text()
  page.screenshot(path=str(OUT/f'{width}x{height}-story-support.png'))
  btn(page,'次へ').click();expect(btn(page,'話す')).to_be_visible()
  assert page.evaluate('MonsterDemo.picoView===PicoSupport.createView')
  assert page.locator('#dialogue').get_attribute('data-pico-version')=='1.0.0'
  expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート','冒険に戻る'])
  metrics=[{'state':'ready','boxes':geometry(page)}]
  for n in [1,2,3,3]:
   btn(page,'ピコサポート').click();assert page.locator('#dialogue').get_attribute('data-support-stage')==str(n)
   hint=page.locator('#support').inner_text();assert ['晴れ','雪','rain'][n-1] in hint
   if n<3:assert not any(c.isascii() and c.isalpha() for c in hint)
   metrics.append({'state':'support'+str(n),'boxes':geometry(page)})
  page.screenshot(path=str(OUT/f'{width}x{height}-support.png'))
  page.mouse.move(width/2,height/2);page.mouse.wheel(0,600);page.wait_for_timeout(150);metrics.append({'state':'scroll-down','boxes':geometry(page)})
  page.mouse.wheel(0,-600);page.wait_for_timeout(150);metrics.append({'state':'scroll-up','boxes':geometry(page)})
  def speak(text,status='final'):
   page.evaluate('([t,s])=>mockMic.queue(t,s)',[text,status]);btn(page,'話す').click();expect(btn(page,'話す')).to_be_disabled();geometry(page)
   if status!='hold':page.wait_for_function("MonsterDemo.snapshot().phase!=='battle'||MonsterDemo.snapshot().state.phase==='ready'")
  speak('apple');assert 'apple と聞こえたよ' in page.locator('#support').inner_text();assert state(page)['state']['count']==0
  metrics.append({'state':'wrong','boxes':geometry(page)});page.screenshot(path=str(OUT/f'{width}x{height}-wrong.png'))
  btn(page,'ピコサポート').click();geometry(page)
  speak('', 'not-allowed');assert '許可' in page.locator('#support').inner_text();geometry(page)
  speak('', 'no-speech');assert '聞き取れ' in page.locator('#support').inner_text();geometry(page)
  if width==1560:
   speak('rain','hold');expect(btn(page,'話す')).to_be_enabled(timeout=15000);assert '時間切れ' in page.locator('#support').inner_text();assert state(page)['state']['count']==0
  stages=[state(page)['state']['graphicStage']]
  speak('rain');assert state(page)['state']['count']==1;assert state(page)['screen']['supportStage']==0;stages.append(state(page)['state']['graphicStage']);page.screenshot(path=str(OUT/f'{width}x{height}-stage1.png'))
  speak('RAIN!');assert state(page)['state']['count']==1
  speak('sunny');assert state(page)['state']['count']==2;stages.append(state(page)['state']['graphicStage']);page.screenshot(path=str(OUT/f'{width}x{height}-stage2.png'))
  speak('cloudy');expect(btn(page,'次へ')).to_be_visible();assert state(page)['phase']=='end';stages.append(state(page)['state']['graphicStage']);assert stages==[0,1,2,3]
  assert page.locator('#art').get_attribute('data-stage')=='3'
  page.screenshot(path=str(OUT/f'{width}x{height}-complete.png'))
  btn(page,'次へ').click();page.wait_for_function("MonsterDemo.snapshot().phase==='complete'");assert not page.locator('#question-return').is_visible()
  history=page.evaluate('MonsterDemo.events()')
  # Reload is a new session; no persistent Battle state, no tab coordination.
  page.reload(wait_until='domcontentloaded');expect(btn(page,'次へ')).to_be_visible();assert state(page)['state'] is None
  btn(page,'次へ').click();assert state(page)['state']['count']==0
  speak('rain','hold');starts=page.evaluate('mockMic.starts');page.evaluate("document.querySelector('[data-command=REQUEST_SPEECH]').click()");assert page.evaluate('mockMic.starts')==starts
  btn(page,'ピコサポート').click();metrics.append({'state':'listening-support','boxes':geometry(page)})
  page.screenshot(path=str(OUT/f'{width}x{height}-listening.png'))
  btn(page,'冒険に戻る').click();expect(btn(page,'次へ')).to_be_visible();page.evaluate('mockMic.release()');page.wait_for_timeout(200)
  assert state(page)['phase']=='end';assert state(page)['state']['count']==0;assert state(page)['state']['skipped'];assert not state(page)['state']['completed']
  page.screenshot(path=str(OUT/f'{width}x{height}-rescue.png'))
  btn(page,'次へ').click();page.wait_for_function("MonsterDemo.snapshot().phase==='complete'")
  history+=page.evaluate('MonsterDemo.events()')
  for rescue_state in ['ready','wrong','support']:
   page.reload(wait_until='domcontentloaded');expect(btn(page,'次へ')).to_be_visible();btn(page,'次へ').click()
   if rescue_state=='wrong':speak('apple')
   if rescue_state=='support':btn(page,'ピコサポート').click()
   geometry(page);btn(page,'冒険に戻る').click();expect(btn(page,'次へ')).to_be_visible();assert state(page)['state']['count']==0
   btn(page,'次へ').click();page.wait_for_function("MonsterDemo.snapshot().phase==='complete'");history+=page.evaluate('MonsterDemo.events()')
  assert not page.get_by_role('button',name='聞き取りをやめる',exact=True).count()
  assert page.evaluate('localStorage.length===0&&sessionStorage.length===0')
  assert hashlib.sha256((ROOT/'prototype/pico-support/index.js').read_bytes()).hexdigest() in sources.values(),sources
  assert expected_core in sources.values(),sources
  for f,digest in expected_sources.items():assert any(u.endswith('/'+f) and h==digest for u,h in sources.items()),(f,sources)
  assert not errors,errors
  results.append({'viewport':[width,height],'result':'PASS','stages':stages,'metrics':metrics,'sourceSHA256':sources,'events':history,'recognition':'mock SpeechRecognition','errors':errors})
  print(width,height,'Story/Battle/Pico/hints/words/Graphics/rescue/reload PASS',flush=True);page.close()
 browser.close()
(OUT/'results.json').write_text(json.dumps({'result':'PASS','url':url,'cases':results},ensure_ascii=False,indent=2));server.shutdown()
