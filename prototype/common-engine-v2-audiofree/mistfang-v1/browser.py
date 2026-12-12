"""Mistfang fresh implementation: actual Chrome UI, mocked native recognition only."""
import functools,http.server,json,os,shutil,threading,hashlib
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2]
OUT=Path(os.environ.get('MISTFANG_EVIDENCE','/tmp/mistfang-v1-evidence'));OUT.mkdir(parents=True,exist_ok=True)
LABEL=os.environ.get('MISTFANG_LABEL','local');REMOTE=os.environ.get('MISTFANG_URL')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
URL=REMOTE or f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/mistfang-v1/index.html'
OWN_PATH=urlparse(URL).path.rsplit('/mistfang-v1/',1)[0]+'/'
STORY=json.loads((HERE/'story.json').read_text());MANIFEST=json.loads((HERE/'MANIFEST.json').read_text())
INTRO=[s for s in STORY['scenes']['intro']['steps'] if s['type']=='line'];ENDING=[s for s in STORY['scenes']['ending']['steps'] if s['type']=='line']
MOCK="""window.SpeechRecognition=class{start(){window.__recognizer=this;}abort(){}};
window.__result=(text)=>{const a=[{transcript:text}];a.isFinal=true;window.__recognizer.onresult?.({resultIndex:0,results:[a]});window.__recognizer.onend?.();};
window.__error=error=>{window.__recognizer.onerror?.({error});window.__recognizer.onend?.();};"""
METRICS="""()=>{const rect=e=>e.getBoundingClientRect(),inside=(r,p)=>r.left>=p.left-.7&&r.right<=p.right+.7&&r.top>=p.top-.7&&r.bottom<=p.bottom+.7,v={left:0,top:0,right:innerWidth,bottom:innerHeight},image=document.querySelector('#graphic'),frame=rect(document.querySelector('#graphic-frame')),panel=rect(document.querySelector('#panel')),fail=[];
if(!inside(frame,v)||!inside(panel,v)||frame.bottom>panel.top+.7)fail.push('Graphic/panel viewport overlap');if(getComputedStyle(image).objectFit!=='contain')fail.push('Graphic crop');
for(const e of document.querySelectorAll('#message,#speaker,#battle-info p,#feedback')){if(!e.textContent||e.closest('[hidden]'))continue;const r=document.createRange();r.selectNodeContents(e);for(const b of r.getClientRects()){if(!inside(b,panel)||!inside(b,v))fail.push('text clipped');}}
const controls=[...document.querySelectorAll('#controls button')].map(e=>{const r=rect(e);const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;if(!inside(r,panel)||!inside(r,v))fail.push('button clipped');if(!e.disabled&&!document.querySelector('#panel').inert&&!hit)fail.push('button hit');return{text:e.textContent,disabled:e.disabled,hit,rect:r.toJSON()}});
return {state:MistfangPlay.snapshot(),stage:image.dataset.stage,image:rect(image).toJSON(),frame:frame.toJSON(),panel:panel.toJSON(),controls,fail};}"""
report={'url':URL,'recognition':'mocked SpeechRecognition; real PR61 Runner/Pico, word matching, storage/Web Locks and Graphic','runs':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('google-chrome') or shutil.which('chromium'))
 report['browser']=browser.version
 def open_page(ctx):
  page=ctx.new_page();errors=[];payloads={};page.on('pageerror',lambda e:errors.append(str(e)))
  def capture(request):
   r=request.response()
   if r and r.status==200 and urlparse(r.url).path.startswith(OWN_PATH):
    filename=Path(urlparse(r.url).path).name
    files={'index.html':HERE/'index.html','style.css':HERE/'style.css','app.js':HERE/'app.js','session.browser.js':HERE/'session.browser.js','quest-v2.browser.js':HERE.parent/'quest-v2.browser.js','story.json':HERE/'story.json','vocabulary.json':HERE/'vocabulary.json'}
    if filename in files:
     try:body=r.body()
     except Exception:return
     h=hashlib.sha256(body).hexdigest()
     if filename=='index.html' and b'Open the page' in body:return
     if h!=hashlib.sha256(files[filename].read_bytes()).hexdigest():
      errors.append('asset hash mismatch: '+filename);return
     payloads[filename]={'url':r.url,'sha256':h}
  page.on('requestfinished',capture)
  page.goto(URL,wait_until='domcontentloaded',timeout=120000)
  if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
  page.wait_for_function('window.MistfangPlay?.snapshot()?.phase',timeout=60000)
  page.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))) }')
  return page,errors,payloads
 def state(page):return page.evaluate('MistfangPlay.snapshot()')
 def capture(page,name):
  page.wait_for_function('!document.querySelector("#panel").inert')
  page.locator('#graphic').evaluate('e=>e.decode()')
  m=page.evaluate(METRICS);page.screenshot(path=str(OUT/f'{LABEL}-{name}.png'));assert not m['fail'],(name,m);return m
 def next_line(page):
  before=state(page);page.get_by_role('button',name='次へ',exact=True).click()
  page.wait_for_function('(s)=>{const v=MistfangPlay.snapshot();return v.phase!==s.phase||v.intro!==s.intro||v.ending!==s.ending}',arg=before)
 def speak_start(page):
  page.get_by_role('button',name='話す',exact=True).click();page.wait_for_function('MistfangPlay.snapshot().listening===true')
 def answer(page,text):
  before=len(page.evaluate('MistfangPlay.events()'));speak_start(page);page.evaluate('(t)=>__result(t)',text)
  page.wait_for_function('(n)=>MistfangPlay.events().length>n&&!MistfangPlay.snapshot().listening',arg=before);page.wait_for_function('!document.querySelector("#panel").inert')
  return state(page)
 for w,h in [(1560,720),(1280,720),(844,390),(390,844),(375,667)]:
  ctx=browser.new_context(viewport={'width':w,'height':h});ctx.add_init_script(MOCK);page,errors,payloads=open_page(ctx);tag=f'{w}x{h}';transcript=[];metrics=[];operations=[]
  assert state(page)['phase']=='intro' and state(page)['intro']==0
  metrics.append(capture(page,tag+'-start'))
  for i,line in enumerate(INTRO):
   assert state(page)['intro']==i;assert page.locator('#message').inner_text()==line['text'];assert page.locator('#speaker').inner_text()==line['speaker'];transcript.append(line['text'])
   if i==0:
    assert page.locator('#controls button').count()==2;page.get_by_role('button',name='ピコサポート',exact=True).click();assert page.locator('#controls button').count()==4
    page.get_by_role('button',name='日本語を見る',exact=True).click();assert page.locator('#message').inner_text()==line['supportText'];capture(page,tag+'-pico-japanese')
    page.get_by_role('button',name='英文を見る',exact=True).click();assert page.locator('#message').inner_text()==line['text'];assert page.get_by_role('button',name='もう一度聞く',exact=True).is_disabled()
   if i==0 and w==1560:
    page.evaluate("()=>{window.__storageSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('quest.mistfang.fresh-v1.'))throw new DOMException('quota','QuotaExceededError');return __storageSet.call(this,k,v)}}")
    page.get_by_role('button',name='次へ',exact=True).click();page.wait_for_function("document.querySelector('#feedback').textContent.includes('保存')&&!document.querySelector('#panel').inert")
    assert state(page)['intro']==0
    page.evaluate('()=>{Storage.prototype.setItem=__storageSet;}')
   if i==4:
    operations.extend(page.evaluate('MistfangPlay.events()'));page.reload(wait_until='domcontentloaded');page.wait_for_function('window.MistfangPlay?.snapshot()?.intro===4');assert page.locator('#message').inner_text()==line['text']
   next_line(page)
  assert state(page)['phase']=='battle' and state(page)['score']==0;metrics.append(capture(page,tag+'-stage1'))
  wrong=answer(page,'apple');assert wrong['score']==0,wrong
  assert '天気' in page.locator('#feedback').inner_text(),{'view':wrong,'feedback':page.locator('#feedback').inner_text(),'events':page.evaluate('MistfangPlay.events()')[-3:],'errors':errors}
  speak_start(page);page.evaluate("__error('not-allowed')");page.wait_for_function('!MistfangPlay.snapshot().listening');assert state(page)['score']==0
  # Recognition interrupted by reload must not count or leave the UI listening.
  speak_start(page);operations.extend(page.evaluate('MistfangPlay.events()'));page.reload(wait_until='domcontentloaded');page.wait_for_function("window.MistfangPlay?.snapshot()?.phase==='battle'");assert state(page)['score']==0 and not state(page)['listening']
  assert answer(page,'SUNNY!')['score']==1;metrics.append(capture(page,tag+'-stage2'))
  assert answer(page,'sunny')['score']==1;assert 'もう答えた' in page.locator('#feedback').inner_text()
  operations.extend(page.evaluate('MistfangPlay.events()'));page.reload(wait_until='domcontentloaded');page.wait_for_function('window.MistfangPlay?.snapshot()?.score===1');assert state(page)['accepted']==['sunny']
  assert answer(page,'rainy')['score']==2;metrics.append(capture(page,tag+'-stage3'))
  assert answer(page,'RAINY')['score']==2
  speak_start(page);page.evaluate('()=>{window.__late=__recognizer.onresult;}');page.evaluate("__result('cloudy')");page.wait_for_function("MistfangPlay.snapshot().phase==='ending'")
  assert state(page)['score']==3;metrics.append(capture(page,tag+'-stage4'))
  assert 'Long River Village' in page.locator('#graphic').get_attribute('alt')
  page.evaluate("()=>{__late?.({resultIndex:0,results:[[{transcript:'snowy'}]]})}");assert state(page)['score']==3
  for i,line in enumerate(ENDING):
   assert state(page)['ending']==i and page.locator('#message').inner_text()==line['text'];transcript.append(line['text'])
   if i==1:operations.extend(page.evaluate('MistfangPlay.events()'));page.reload(wait_until='domcontentloaded');page.wait_for_function('window.MistfangPlay?.snapshot()?.ending===1');assert page.locator('#message').inner_text()==line['text']
   next_line(page)
  assert state(page)['phase']=='complete' and state(page)['score']==3;metrics.append(capture(page,tag+'-ending'))
  assert [m['stage'] for m in metrics[1:5]]==['1','2','3','4']
  events=operations+page.evaluate('MistfangPlay.events()');assert not errors,errors
  assert len(payloads)==7,payloads
  row={'viewport':[w,h],'transcript':transcript,'final':state(page),'metrics':metrics,'operations':events,'assetHashes':payloads,'errors':errors}
  if w==1560:
   page.get_by_role('button',name='S008へ進む',exact=True).click();page.wait_for_url('**/verification/s008-formal-pico/index.html?resume=1',timeout=120000)
   if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
   page.wait_for_function("window.S008Acceptance?.screen?.kind==='story'",timeout=90000);assert 'Long River Village' in page.locator('#message').inner_text();page.locator('#background').evaluate('async e=>{const i=new Image();i.src=e.style.backgroundImage.slice(5,-2);await i.decode()}');page.screenshot(path=str(OUT/f'{LABEL}-S008-connected.png'));row['s008URL']=page.url;row['s008Text']=page.locator('#message').inner_text()
  assert not errors,errors
  report['runs'].append(row);(OUT/f'{LABEL}-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(tag,'Story/3 words/4 Graphics/Ending/Save PASS',flush=True);ctx.close()
 # Two actual tabs share one origin/ledger; no Save cursors are injected.
 ctx=browser.new_context(viewport={'width':1280,'height':720});ctx.add_init_script(MOCK);a,ea,_=open_page(ctx)
 while state(a)['phase']=='intro':next_line(a)
 b,eb,_=open_page(ctx);assert state(b)['phase']=='battle';speak_start(a);speak_start(b);a.evaluate("__result('sunny')");b.evaluate("__result('SUNNY!')")
 a.wait_for_function('MistfangPlay.snapshot().score===1');b.wait_for_function('MistfangPlay.snapshot().score===1');a.wait_for_function('!document.querySelector("#panel").inert');b.wait_for_function('!document.querySelector("#panel").inert')
 speak_start(a);speak_start(b);a.evaluate("__result('rainy')");b.evaluate("__result('cloudy')")
 for page in [a,b]:page.wait_for_function("MistfangPlay.snapshot().phase==='ending'&&MistfangPlay.snapshot().score===3");assert len(state(page)['accepted'])==3
 events_b=b.evaluate('MistfangPlay.events()');b.reload(wait_until='domcontentloaded');b.wait_for_function("window.MistfangPlay?.snapshot()?.phase==='ending'");assert state(b)['score']==3
 report['twoTabs']={'a':state(a),'b':state(b),'eventsA':a.evaluate('MistfangPlay.events()'),'eventsB':events_b+b.evaluate('MistfangPlay.events()'),'errors':ea+eb};assert not ea+eb;capture(a,'two-tabs-a');capture(b,'two-tabs-b');ctx.close();print('two tabs duplicate/concurrent/late reload PASS',flush=True)
 browser.close()
(OUT/f'{LABEL}-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));server.shutdown()
