import functools,http.server,threading,json,sys,os,time,hashlib
from urllib.parse import urlparse
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1];OUT=Path(os.environ.get('REBUILD_EVIDENCE','/tmp/common-v2-rebuild-evidence'));OUT.mkdir(parents=True,exist_ok=True);story=sys.argv[1];remote=os.environ.get('PICO_URL');label=os.environ.get('PICO_LABEL','local-pass');pack=json.loads((HERE/'stories'/story/'story.json').read_text());results=[]
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=remote or f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html'
init='''let api;Object.defineProperty(window,'QuestV2',{configurable:true,get(){return api},set(v){api=v;const create=v.createRunner;v.createRunner=function(...args){const r=create.apply(this,args);window.__runner=r;return r}}});
window.SpeechRecognition=class {start(){window.__asr=this;window.__lateResult=this.onresult;window.__lateEnd=this.onend;}abort(){}};
const timer=window.setTimeout;window.setTimeout=(f,ms,...a)=>timer(f,ms===12000&&window.__mode==='timeout'?200:ms,...a);
window.__finish=(type,text)=>{if(type==='final')__asr.onresult?.({results:[[{transcript:text}]],resultIndex:0});else __asr.onerror?.({error:type})};
window.__visible=()=>{const b=document.querySelector('#question-return'),r=b.getBoundingClientRect(),s=getComputedStyle(b),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),game=document.querySelector('.game'),g=game.getBoundingClientRect(),d=document.querySelector('#dialogue').getBoundingClientRect(),bg=document.querySelector('#backdrop').getBoundingClientRect();return {hidden:b.hidden,display:s.display,visibility:s.visibility,opacity:s.opacity,rect:r.toJSON(),height:innerHeight,width:innerWidth,hit:hit===b||b.contains(hit),outsideGame:!game.contains(b),reservedLayout:game.parentElement.hasAttribute('data-pico-operation-layout')&&game.parentElement.contains(b),belowGame:r.top>=g.bottom,stage:g.toJSON(),clientWidth:game.clientWidth,dialogue:d.toJSON(),background:bg.toJSON(),textMetrics:['text','support'].map(id=>{const e=document.getElementById(id);return {id,scroll:e.scrollHeight,client:e.clientHeight}}),question:{...__runner.state().question,supportStage:Number(document.querySelector("#dialogue").dataset.supportStage),displayMode:document.querySelector("#dialogue").dataset.displayMode,displayText:document.querySelector("#support").textContent},status:__runner.state().status,actions:[...document.querySelectorAll('#actions button')].map(x=>({text:x.textContent,disabled:x.disabled,rect:x.getBoundingClientRect().toJSON()}))}};'''
negatives={'s007.communication.1':'goodbye','s007.communication.3':'run fast','s007.communication.5':'move','s007.communication.6':'worry','s007.communication.7':'leave','s007.communication.8':'go now','s007.communication.9':'shout','s007.communication.10':'bad photo'}
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or __import__('shutil').which('google-chrome') or __import__('shutil').which('chromium'));ctx=browser.new_context(viewport={'width':844,'height':390});ctx.add_init_script(init);page=ctx.new_page();responses=[];page.on('response',lambda r:responses.append(r));errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'?story='+story,wait_until='load')
 if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
 page.locator('#actions button').first.wait_for(timeout=60000)
 files={}
 for r in responses:
  name=Path(urlparse(r.url).path).name
  if name in ['unified.html','unified.js','unified.css','quest-v2.browser.js','pico.css'] and r.status==200:
   try:body=r.body()
   except:continue
   digest=hashlib.sha256(body).hexdigest()
   if digest==hashlib.sha256(((HERE.parent/'pico-support'/name) if name=='pico.css' else (HERE/name)).read_bytes()).hexdigest():files[name]={'url':r.url,'sha256':digest}
 assert len(files)==5,files
 def inspect(q,stage,listening=False):
  page.wait_for_function('()=>{const b=document.querySelector("#question-return"),r=b.getBoundingClientRect();const g=document.querySelector(".game").getBoundingClientRect();return !b.hidden&&r.top>=0&&r.bottom<=innerHeight&&g.top>=-1&&g.bottom<=innerHeight}')
  assert page.evaluate('()=>__runner.state().question.supportStage')==0,'host legacy hint state must remain unused'
  d=page.evaluate('()=>__visible()');assert not d['hidden'] and d['display']!='none' and d['visibility']=='visible' and float(d['opacity'])>0
  assert d['rect']['x']>=0 and d['rect']['right']<=d['width'] and d['rect']['top']>=0 and d['rect']['bottom']<=d['height'] and d['hit'],d
  assert all(t['scroll']<=t['client']+1 for t in d['textMetrics']),d['textMetrics']
  assert d['outsideGame'] and d['reservedLayout'];assert d['rect']['bottom']<=d['stage']['top']+.5 or d['rect']['top']>=d['stage']['bottom']-.5;assert [a['text'] for a in d['actions']]==['話す','ピコサポート'];assert d['actions'][0]['disabled']==listening and not d['actions'][1]['disabled']
  assert d['question']['goalJa']==q['goalJa'] and page.locator('#text').inner_text()==q['goalJa'];assert d['question']['supportStage']==stage
  ratio=(140/720 if d['question']['displayMode'] in ['feedback','notice'] else 108/720);assert abs(d['dialogue']['height']/(d['stage']['height']-2)-ratio)<.002
  assert abs(d['dialogue']['height']*1560/d['clientWidth']-(140 if d['question']['displayMode'] in ['feedback','notice'] else 108))<=.25
  assert abs(d['background']['height']-(d['stage']['height']-2))<.1 and abs(d['background']['width']-(d['stage']['width']-2))<.1
  assert d['stage']['top']>=-1 and d['stage']['bottom']<=d['height'],d
  return d
 def seed(scene,index,reload=False):
  snap=dict(schemaVersion=1,storyId=story,scene=scene,index=index,status='READY',flags={});page.evaluate('(x)=>localStorage.setItem("quest.v2.test."+x.storyId,JSON.stringify(x))',snap)
  if reload:page.reload(wait_until='load')
  else:page.locator('#resume').click()
  page.get_by_role('button',name='話す',exact=True).wait_for(timeout=60000);page.wait_for_function('()=>window.__runner?.state().status==="QUESTION"')
 def expected(scene,index):
  for _ in range(500):
   st=pack['scenes'][scene]['steps'][index]
   if st['type'] in ['line','challenge','document','battle','end']:return st
   if st['type']=='goto':scene,index=st['to'],0
   else:index+=1
  raise AssertionError('runaway')
 qs=[(s,i,step['id']) for s in pack['sceneOrder'] for i,step in enumerate(pack['scenes'][s]['steps']) if step['type']=='challenge']
 for qi,(scene,index,qid) in enumerate(qs):
  q=pack['challenges'][qid];neg=(q['rule'].get('excludeExact') or q['rule'].get('exclude') or [negatives.get(qid,'never')])[0]
  for mode in ['before','listening','reject','unknown','not-allowed','network','no-speech','timeout']:
   seed(scene,index,reload=mode=='before');page.evaluate('(m)=>window.__mode=m',mode);initial=inspect(q,0);assert initial['question']['displayText']==''
   level=0
   if mode not in ['before','listening']:
    for level in [1,2,3,3]:
     page.get_by_role('button',name='ピコサポート',exact=True).click();d=inspect(q,level);assert d['question']['displayText']=='ピコ：'+q['hints'][level-1]
   page.evaluate('()=>{window.__oldReturn=document.querySelector("#question-return").onclick;window.__oldTalk=document.querySelector("#actions button")}')
   phases={'initial':initial}
   if mode!='before':
    page.get_by_role('button',name='話す',exact=True).click()
    if mode!='timeout':phases['listening']=inspect(q,level,True)
    if mode!='listening':
     if mode!='timeout':page.evaluate('(x)=>__finish(x.type,x.text)',dict(type='final' if mode in ['reject','unknown'] else mode,text=neg if mode=='reject' else 'purple bananas'))
     expect(page.locator('#actions button').first).to_be_enabled();after=inspect(q,level);assert after['question']['displayMode']=='feedback';assert after['question']['displayText']==after['question']['feedbackJa'];phases['after']=after
     event=json.loads(page.locator('#log').text_content().strip().splitlines()[-1]);assert event['type']==('rejected' if mode=='reject' else 'unknown' if mode=='unknown' else 'no-speech'),event
     # Retry retains the saved stage, then returns to the same feedback state.
     page.get_by_role('button',name='話す',exact=True).click()
     if mode!='timeout':page.evaluate('(x)=>__finish(x.type,x.text)',dict(type='final' if mode in ['reject','unknown'] else mode,text=neg if mode=='reject' else 'purple bananas'))
     expect(page.locator('#actions button').first).to_be_enabled();inspect(q,level)
   before=page.evaluate('()=>__visible()');page.locator('#question-return').click();page.wait_for_function('()=>document.querySelector("#log").textContent.includes("question-skipped")&&document.querySelector("#actions").children.length>0')
   events=[json.loads(x) for x in page.locator('#log').text_content().splitlines() if x];following=events[-1];exp=expected(scene,index+1);assert following['type']==exp['type'],(qid,following,exp)
   if exp['type']=='line':assert following['text']==exp['text']
   else:assert following['id']==exp['id'];assert page.evaluate('()=>__runner.state().question.supportStage')==0
   state=page.evaluate('()=>({state:__runner.state(),text:document.querySelector("#text").textContent})');page.evaluate('()=>{__oldReturn();__oldTalk.click();window.__lateResult?.({results:[[{transcript:"late answer"}]],resultIndex:0});window.__lateEnd?.()}');page.wait_for_timeout(10)
   after=page.evaluate('()=>({state:__runner.state(),text:document.querySelector("#text").textContent})');assert (state['state']['scene'],state['state']['index'],state['state']['status'],state['text'])==(after['state']['scene'],after['state']['index'],after['state']['status'],after['text'])
   saved=page.evaluate('(id)=>JSON.parse(localStorage.getItem("quest.v2.test."+id))',story)
   assert saved['status']=='READY' and saved['flags']==after['state']['flags']
   if mode=='before':
    page.reload(wait_until='load');page.wait_for_function('()=>window.__runner&&document.querySelector("#dialogue").dataset.screen!=="loading"')
    ev=json.loads(page.locator('#log').text_content().strip().splitlines()[-1]);resumeExpected=expected(saved['scene'],saved['index']);assert ev['type']==resumeExpected['type']
    if ev['type']=='challenge':assert ev['id']!=qid and page.evaluate('()=>__runner.state().question.supportStage')==0
   results.append(dict(story=story,question=qid,mode=mode,phases=phases,beforeSkip=before,next=following,expected=exp,result='PASS'))
  print(story,qid,'8 STATES + RETRY + VISIBLE HIT TEST + RESCUE + STALE PASS',flush=True)
  if qi==0:
   seed(scene,index);page.get_by_role('button',name='話す',exact=True).click();page.evaluate('()=>{window.savedResult=__lateResult;window.savedEnd=__lateEnd}');page.get_by_role('button',name='ピコサポート',exact=True).click();inspect(q,1);page.evaluate('()=>{savedResult({results:[[{transcript:"late"}]],resultIndex:0});savedEnd()}');inspect(q,1)
   for w,h in [(390,844),(390,280),(844,390),(1280,800),(1560,900)]:
    page.set_viewport_size({'width':w,'height':h});inspect(q,1)
    page.locator('#backdrop').evaluate('async e=>{const u=getComputedStyle(e).backgroundImage.slice(5,-2);if(u){const i=new Image();i.src=u;await i.decode()}}')
    page.screenshot(path=str(OUT/f'{label}-{story}-{w}x{h}.png'))
   page.set_viewport_size({'width':844,'height':390})
 assert len(results)==len(qs)*8 and not errors,errors
 (OUT/f'{label}-{story}.json').write_text(json.dumps({'story':story,'files':files,'cases':results,'errors':errors,'mockASR':True,'timeoutClock':'12000ms accelerated to 200ms','result':'PASS'},ensure_ascii=False,indent=2));print(story,len(results),'CASES PASS',flush=True);ctx.close();browser.close()
server.shutdown()
