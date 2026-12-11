"""Formal S008 screen / real Chrome / mocked SpeechRecognition only.
Uses normal NEXT / Support / speech / rescue clicks; never injects a Save cursor.
"""
import functools,http.server,json,os,shutil,threading,hashlib
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
OUT=Path(os.environ.get('S008_EVIDENCE','/tmp/s008-judge-evidence'));OUT.mkdir(parents=True,exist_ok=True)
LABEL=os.environ.get('S008_LABEL','local');REMOTE=os.environ.get('S008_URL')
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
URL=REMOTE or f'http://127.0.0.1:{server.server_port}/verification/s008-formal-pico/index.html'
PACK=json.loads((HERE/'stories/S008/story.json').read_text())
VARIANTS={'S008_Q01':'Where is the monsters?','S008_Q02':'I wants to protect everyone.','S008_Q03':'Can we helps you?','S008_Q04':'We can helps you.','S008_Q05':'Does it tastes good?','S008_Q06':'Are you a dream monsters?','S008_Q07':'Can we makes our dreams come true?','S008_Q09':'Thank you for the foods!'}
NEGATIVE={'S008_Q01':'Where is not the monster?','S008_Q02':'I do not want to protect everyone.','S008_Q03':'We cannot help you.','S008_Q04':'We cannot help you.','S008_Q05':'Is it not delicious?','S008_Q06':'Are you not the dream monster?','S008_Q07':"Dreams don't come true.",'S008_Q08':'We are not happy.','S008_Q09':'Do not thank you for the food.','S008_Q10':'No good luck.'}
ROLES={'S008_Q03':'Can you help us?','S008_Q04':'You can help us.'}
HOOK="""let api;Object.defineProperty(window,'QuestV2',{configurable:true,get(){return api},set(v){api=v;const original=v.createRunner;v.createRunner=(pack,options)=>{const profile=options.judge===v.judgeMinimal?'minimal-v2':options.judge===v.judge?'legacy':'unexpected';window.__profile=profile;window.__judgeCalls=[];const selected=options.judge;const runner=original(pack,{...options,judge:(rule,text)=>{const result=selected(rule,text);window.__judgeCalls.push({id:Object.entries(pack.challenges).find(([,q])=>q.rule===rule)?.[0],profile,text,...result});return result;}});window.__runner=runner;return runner;};}});
window.SpeechRecognition=class{start(){window.__asr=this;}abort(){}};
window.__finish=text=>{const a=[{transcript:text}];a.isFinal=true;window.__asr.onresult?.({resultIndex:0,results:[a]});};"""
METRICS="""()=>{const d=document.getElementById('dialogue-box'),b=d.getBoundingClientRect(),stage=document.getElementById('game-stage').getBoundingClientRect(),scale=stage.width/1560,controls=document.getElementById('controls').getBoundingClientRect(),fail=[],inside=(x,y)=>x.left>=y.left-.6&&x.right<=y.right+.6&&x.top>=y.top-.6&&x.bottom<=y.bottom+.6;
const expected=d.dataset.dialogueHeight==='140'?140:108;if(Math.abs(b.height/scale-expected)>.3)fail.push('dialogue height');if(b.top<stage.top+580*scale-.6)fail.push('safe area');if(!inside(b,{left:0,top:0,right:innerWidth,bottom:innerHeight}))fail.push('viewport');
// Range font boxes include ascent/descent whitespace. Check painted glyph ink,
// retaining the same clip/overlap bounds, instead of treating blank font padding as text.
let fontBoxOverflow=0;const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
for(const e of d.querySelectorAll('.dialogue-primary-goal,#message')){
 if(!e.textContent||e.hidden)continue;const style=getComputedStyle(e);context.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
 if(!context.font.includes(style.fontSize))fail.push('glyph font mismatch');
 const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let node;
 while(node=walker.nextNode()){let offset=0;for(const char of node.textContent){
  const range=document.createRange();range.setStart(node,offset);offset+=char.length;range.setEnd(node,offset);
  if(/\s/.test(char))continue;const r=range.getBoundingClientRect(),m=context.measureText(char);
  if(!Number.isFinite(m.fontBoundingBoxAscent)||!Number.isFinite(m.actualBoundingBoxAscent)){fail.push('unmeasured glyph');continue;}
  const baseline=r.top+m.fontBoundingBoxAscent*scale;
  const ink={left:r.left-m.actualBoundingBoxLeft*scale,right:r.left+m.actualBoundingBoxRight*scale,top:baseline-m.actualBoundingBoxAscent*scale,bottom:baseline+m.actualBoundingBoxDescent*scale};
  if(!inside(ink,b))fail.push('text ink outside');
  if(ink.bottom>controls.top+.6&&ink.top<controls.bottom-.6&&ink.right>controls.left+.6&&ink.left<controls.right-.6)fail.push('text ink overlap');
  for(let ancestor=e;ancestor&&ancestor!==d;ancestor=ancestor.parentElement){
   if(['hidden','auto','scroll'].includes(getComputedStyle(ancestor).overflowY)){
    if(!inside(r,ancestor.getBoundingClientRect()))fontBoxOverflow++;
    if(!inside(ink,ancestor.getBoundingClientRect()))fail.push('text ink clipped');
   }
  }
 }}
}
const buttons=[...document.querySelectorAll('#controls button')].map(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;if(!inside(r,b)||!hit)fail.push('button visibility');return{text:e.textContent,disabled:e.disabled,hit,rect:r.toJSON()};});return{screen:S008Acceptance.screen,profile:__profile,dialogue:b.toJSON(),stage:stage.toJSON(),logicalHeight:b.height/scale,buttons,fontBoxOverflow,fail};}"""
report={'url':URL,'speech':'mocked SpeechRecognition; real Judge/runner/UI/Save/Graphic','runs':[]}
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('google-chrome') or shutil.which('chromium'))
 def open_page(w=1560,h=720,resume=False):
  ctx=browser.new_context(viewport={'width':w,'height':h});ctx.add_init_script(HOOK);page=ctx.new_page();errors=[];responses=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def capture(request):
   r=request.response()
   if r and Path(urlparse(r.url).path).name in ['quest-v2.browser.js','host.js','host.css','index.html']:
    try:responses.append({'url':r.url,'status':r.status,'body':r.body()})
    except Exception:pass
  page.on('requestfinished',capture)
  page.goto(URL+('?resume=1' if resume else ''),wait_until='domcontentloaded',timeout=120000)
  if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
  page.wait_for_function("window.S008Acceptance?.screen?.kind==='story'",timeout=90000)
  assert page.evaluate('__profile')=='minimal-v2'
  page.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
  return ctx,page,errors,responses
 def current(page):return page.evaluate('({screen:S008Acceptance.screen,state:__runner.state()})')
 def click(page,command):
  old=page.evaluate('S008Acceptance.screen.revision');page.locator('#controls [data-command="'+command+'"]').click()
  page.wait_for_function('(r)=>S008Acceptance.screen.revision!==r',arg=old)
 def layout(page,name,save=True):
  m=page.evaluate(METRICS)
  if save:page.screenshot(path=str(OUT/(LABEL+'-'+name+'.png')))
  assert not m['fail'],(name,m)
  return m
 def say(page,text):
  old=page.evaluate('__judgeCalls.length');click(page,'REQUEST_SPEECH')
  page.wait_for_function("__runner.state().question?.state==='LISTENING'")
  listening=layout(page,'listening-'+str(old),False)
  assert abs(listening['logicalHeight']-140)<.3
  page.evaluate('(s)=>__finish(s)',text)
  page.wait_for_function('(n)=>__judgeCalls.length>n',arg=old)
  page.wait_for_function("__runner.state().question?.state!=='LISTENING'")
  return page.evaluate('__judgeCalls.at(-1)'),listening
 for mode in os.environ.get('S008_MODES','full,skip').split(','):
  ctx,page,errors,responses=open_page();events=[];calls=[];scenes=[];seen_graphics={};lines=[];questions=[];metrics=[];reloaded=False;save_record=None
  expected_lines=[(scene,i,s['text']) for scene in PACK['sceneOrder'] for i,s in enumerate(PACK['scenes'][scene]['steps']) if s['type']=='line']
  for turn in range(600):
   item=current(page);screen=item['screen'];state=item['state'];kind=screen['kind'];scene=state['scene']
   assert kind!='error',screen
   if scene not in scenes:scenes.append(scene)
   asset=page.locator('#background').evaluate("e=>e.style.backgroundImage.slice(5,-2)")
   if asset and asset not in seen_graphics:
    size=page.evaluate('''async src=>{const i=new Image();i.src=src;await i.decode();return[i.naturalWidth,i.naturalHeight]}''',asset)
    assert size==[1560,720]
    page.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
    name=Path(urlparse(asset).path).name;seen_graphics[asset]=size
    page.screenshot(path=str(OUT/f'{LABEL}-{mode}-{name}'))
   assert not page.get_by_role('button',name='聞き取りをやめる',exact=True).count()
   if kind=='end':break
   if kind=='question':
    qid=PACK['scenes'][scene]['steps'][state['index']]['id'];q=PACK['challenges'][qid];assert qid not in questions;questions.append(qid)
    assert screen['supportStage']==0,(qid,screen)
    metrics.append(layout(page,mode+'-'+qid+'-ready',qid=='S008_Q01'))
    assert [b['label'] for b in screen['buttons']]==['話す','ピコサポート']
    if mode=='full':
     # Negative and swapped-role attempts must remain on this exact question.
     for category,text in [('negative',NEGATIVE[qid])]+([('roles',ROLES[qid])] if qid in ROLES else [])+[('unknown','purple elephant xyz')]:
      result,listening=say(page,text);assert result['decision']!='ACCEPT',(qid,category,result)
      assert current(page)['state']['status']=='QUESTION'
      m=layout(page,qid+'-'+category,category=='negative');assert abs(m['logicalHeight']-140)<.3;metrics.append(m)
     for n,stage in enumerate([1,2,3,3]):
      click(page,'OPEN_SUPPORT');s=current(page)['screen'];assert s['supportStage']==stage
      assert s['secondary']=='ピコ：'+q['hints'][stage-1];metrics.append(layout(page,qid+'-hint'+str(n+1),n==2))
     result,_=say(page,VARIANTS.get(qid,q['modelEn']));assert result['decision']=='ACCEPT',(qid,result)
     assert result['profile']=='minimal-v2'
    else:
     # Rescue while recognition is pending; stale callback must not restore it.
     click(page,'REQUEST_SPEECH');page.wait_for_function("__runner.state().question.state==='LISTENING'")
     page.evaluate('()=>{window.__staleRecognition=__asr.onresult;}')
     before=page.evaluate('__runner.snapshot()');click(page,'SKIP_QUESTION')
     assert current(page)['state']['status']=='READY'
     next_scene=scene;next_index=before['index']+1
     for control_step in range(100):
      expected=PACK['scenes'][next_scene]['steps'][next_index]
      if expected['type']=='goto':next_scene=expected['to'];next_index=0
      elif expected['type'] in ['scene','clear','hideDialogue','setFlag']:next_index+=1
      else:break
     assert expected['type']=='line';assert current(page)['screen']['text'].endswith(expected['text'])
     page.evaluate('''()=>{__staleRecognition?.({resultIndex:0,results:[[{transcript:'late answer'}]]})}''')
     assert current(page)['state']['status']=='READY'
    continue
   if kind in ['story','story-support']:
    metrics.append(layout(page,mode+'-'+scene+'-line'+str(state['index']),False))
    ident=(scene,state['index']-1,PACK['scenes'][scene]['steps'][state['index']-1]['text']);lines.append(ident)
    if len(lines)==1:
     assert page.locator('#controls button').count()==2;click(page,'OPEN_SUPPORT');assert page.locator('#controls button').count()==4;layout(page,mode+'-story-support')
    if len(questions)==5 and not reloaded:
     save_record={'before':current(page),'saved':page.evaluate("JSON.parse(localStorage.getItem('quest.acceptance.formal.S008'))")}
     events+=page.evaluate('S008Acceptance.events');calls+=page.evaluate('__judgeCalls')
     page.goto(URL+'?resume=1',wait_until='domcontentloaded',timeout=120000)
     if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
     page.wait_for_function("window.S008Acceptance?.screen?.kind==='story'",timeout=90000)
     save_record['after']=current(page);assert save_record['after']['state']['index']>save_record['saved']['index'] or save_record['after']['state']['scene']!=save_record['saved']['scene']
     assert page.evaluate('__profile')=='minimal-v2';reloaded=True
     continue
   click(page,'NEXT' if kind in ['story','story-support'] else 'document-done')
  assert current(page)['screen']['kind']=='end';assert scenes==PACK['sceneOrder'],scenes
  assert len(questions)==10 and len(seen_graphics)==19,(questions,len(seen_graphics))
  assert lines==expected_lines,('line order',len(lines),len(expected_lines))
  events+=page.evaluate('S008Acceptance.events');calls+=page.evaluate('__judgeCalls')
  assert all(c['profile']=='minimal-v2' for c in calls)
  accepted=sum(e['type']=='accepted' for e in events);skips=sum(e['type']=='question-skipped' for e in events)
  assert (accepted,skips)==((10,0) if mode=='full' else (0,10)),(mode,accepted,skips)
  assert not errors,errors
  hashes={}
  for response in responses:
   name=Path(urlparse(response['url']).path).name
   if name in ['quest-v2.browser.js','host.js','host.css','index.html'] and response['status']==200:
    try:body=response['body']
    except Exception:continue
    expected=HERE/'quest-v2.browser.js' if name=='quest-v2.browser.js' else ROOT/'verification/s008-formal-pico'/name
    digest=hashlib.sha256(body).hexdigest()
    if name=='index.html' and digest!=hashlib.sha256(expected.read_bytes()).hexdigest() and b'Open the page' in body:continue
    assert digest==hashlib.sha256(expected.read_bytes()).hexdigest();hashes[name]=digest
  assert len(hashes)==4,hashes
  page.screenshot(path=str(OUT/f'{LABEL}-{mode}-ending.png'))
  row={'mode':mode,'scenes':scenes,'lines':len(lines),'questions':questions,'graphics':seen_graphics,'accepted':accepted,'skipped':skips,'saveReload':save_record,'calls':calls,'events':events,'layout':metrics,'assetHashes':hashes,'errors':errors};report['runs'].append(row)
  (OUT/f'{LABEL}-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(mode,'16 scenes / 106 lines / 10 questions / 19 graphics PASS',flush=True);ctx.close()
 # Four additional viewport dimensions: normal/support/feedback/rescue actual display.
 report['viewports']=[]
 for w,h in [(1280,720),(844,390),(390,844),(375,667)]:
  ctx,page,errors,responses=open_page(w,h)
  while current(page)['screen']['kind']!='question':click(page,'NEXT')
  row={'viewport':[w,h],'ready':layout(page,f'{w}x{h}-ready')}
  result,_=say(page,NEGATIVE['S008_Q01']);assert result['decision']!='ACCEPT';row['feedback']=layout(page,f'{w}x{h}-feedback')
  for i in range(3):click(page,'OPEN_SUPPORT')
  row['hint']=layout(page,f'{w}x{h}-support');click(page,'SKIP_QUESTION');assert current(page)['screen']['kind']=='story'
  assert not errors;report['viewports'].append(row);ctx.close();print(w,h,'display/rescue PASS',flush=True)
 # Old Story bootstraps must pass the legacy function, with the Q4 LOCK checked in Chrome.
 report['legacyProtection']=[]
 game_root=URL.split('/verification/')[0]
 for story in ['S005','S006','S007']:
  old_pack=json.loads((HERE/'stories'/story/'story.json').read_text())
  ctx=browser.new_context(viewport={'width':844,'height':390});ctx.add_init_script(HOOK);page=ctx.new_page()
  page.goto(game_root+'/prototype/common-engine-v2-audiofree/unified.html?story='+story,wait_until='domcontentloaded',timeout=120000)
  if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
  page.wait_for_function("window.__runner?.state().status==='READY'",timeout=90000);assert page.evaluate('__profile')=='legacy'
  target='s007.communication.4' if story=='S007' else None
  for turn in range(300):
   state=page.evaluate('__runner.state()')
   if state['status']=='QUESTION':
    qid=old_pack['scenes'][state['scene']]['steps'][state['index']]['id'];q=old_pack['challenges'][qid]
    text='Look at birds!' if qid==target else q['modelEn']
    count=page.evaluate('__judgeCalls.length');page.locator('#actions [data-command="REQUEST_SPEECH"]').click()
    page.wait_for_function("__runner.state().question.state==='LISTENING'");page.evaluate('(x)=>__finish(x)',text)
    page.wait_for_function('(n)=>__judgeCalls.length>n',arg=count);result=page.evaluate('__judgeCalls.at(-1)');assert result['profile']=='legacy'
    if result['decision']=='ACCEPT':page.wait_for_function("__runner.state().status==='READY'")
    if target is None or qid==target:
     assert result['decision']==('UNKNOWN' if target else 'ACCEPT'),result
     if target:assert page.evaluate('__runner.state().status')=='QUESTION'
     page.screenshot(path=str(OUT/f'{LABEL}-{story}-legacy.png'));report['legacyProtection'].append({'story':story,'question':qid,'result':result});break
   else:
    revision=page.locator('#dialogue').get_attribute('data-revision');page.locator('#actions [data-command="NEXT"]').click()
    page.wait_for_function('(r)=>document.querySelector("#dialogue").dataset.revision!==r',arg=revision)
  else:raise AssertionError('legacy target not reached '+story)
  ctx.close();print(story,'legacy judge protection PASS',flush=True)
 browser.close()
(OUT/f'{LABEL}-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));server.shutdown()
