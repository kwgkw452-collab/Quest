"""Real Chromium journeys. Only SpeechRecognition/data fixture in Monster test is simulated."""
import functools,http.server,json,os,threading,argparse,shutil,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1];OUT=Path(os.environ.get('REBUILD_EVIDENCE','/tmp/common-v2-rebuild-evidence'));OUT.mkdir(parents=True,exist_ok=True)
a=argparse.ArgumentParser();a.add_argument('--mode',choices=['full','skip','compat','monster'],default='full');a.add_argument('--story',choices=['S005','S006','S007','S008']);args=a.parse_args()
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=os.environ.get('PICO_URL') or f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html';LABEL=os.environ.get('PICO_LABEL','local')
HOOK='''let api;Object.defineProperty(window,'QuestV2',{configurable:true,get(){return api},set(v){api=v;const create=v.createRunner;v.createRunner=function(...args){const r=create.apply(this,args);window.__runner=r;return r}}});
window.SpeechRecognition=class {start(){window.rec=this;if(Array.isArray(window.answers)){const text=window.answers.shift();queueMicrotask(()=>{this.onresult?.({results:[[{transcript:text}]],resultIndex:0});this.onend?.()})}}abort(){}};'''
def goto(page,story):
 page.goto(BASE+'?story='+story,wait_until='load')
 if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
 page.locator('#dialogue[data-screen]:not([data-screen="loading"])').wait_for(timeout=60000)
def events(page):return [json.loads(s) for s in page.locator('#log').text_content().splitlines() if s]
def click(page,label):
 rev=int(page.locator('#dialogue').get_attribute('data-revision'));page.get_by_role('button',name=label,exact=True).click();page.wait_for_function('(n)=>Number(document.querySelector("#dialogue").dataset.revision)>n',arg=rev,timeout=30000)
def visible_rescue(page):
 d=page.locator('#question-return').evaluate('b=>{const r=b.getBoundingClientRect(),s=getComputedStyle(b);return {hidden:b.hidden,display:s.display,y:r.y,bottom:r.bottom,h:innerHeight,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b,outside:!b.closest(".game")}}');assert not d['hidden'] and d['display']!='none' and 0<=d['y']<d['bottom']<=d['h'] and d['hit'] and not d['outside'],d
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
 report=[]
 if args.mode in ['full','skip']:
  for story in ([args.story] if args.story else ['S005','S006','S007','S008']):
   pack=json.loads((HERE/'stories'/story/'story.json').read_text());steps=[s for scene in pack['sceneOrder'] for s in pack['scenes'][scene]['steps']];qs=[s['id'] for s in steps if s['type']=='challenge'];answers=[pack['challenges'][q]['modelEn'] for q in qs];ctx=browser.new_context(viewport={'width':844,'height':390});ctx.add_init_script(HOOK)
   if args.mode=='full':ctx.add_init_script('window.answers='+json.dumps(answers)+';')
   page=ctx.new_page();errors=[];page.on('pageerror',lambda e,errors=errors:errors.append(str(e)));goto(page,story);decoded={};question=0
   for turn in range(600):
    kind=page.locator('#dialogue').get_attribute('data-screen');assert not page.get_by_role('button',name='聞き取りをやめる',exact=True).count();assert kind!='error',page.locator('#text').inner_text()
    asset=page.locator('#backdrop').get_attribute('aria-label')
    if asset and asset not in decoded:
     size=page.locator('#backdrop').evaluate('async e=>{const i=new Image();i.src=getComputedStyle(e).backgroundImage.slice(5,-2);await i.decode();return [i.naturalWidth,i.naturalHeight]}');decoded[asset]=size
     if story=='S008':
      assert size==[1560,720]
      page.locator('.game').screenshot(path=str(OUT/f'{LABEL}-{args.mode}-{story}-{Path(asset).stem}.png'))
    if kind=='end':break
    buttons=page.locator('#actions button').all_text_contents()
    if kind=='story':
     assert buttons==['次へ','ピコサポート'];line=events(page)[-1];assert line['type']=='line';before=page.locator('#text').inner_text()
     if args.mode=='full':
      click(page,'ピコサポート');expect(page.locator('#actions button')).to_have_text(['次へ','英文を見る','日本語を見る','もう一度聞く']);assert page.get_by_role('button',name='もう一度聞く',exact=True).is_disabled()
      if line.get('supportText'):click(page,'日本語を見る');assert page.locator('#text').inner_text()==line['supportText']
      else:assert page.get_by_role('button',name='日本語を見る',exact=True).is_disabled()
      click(page,'英文を見る');assert page.locator('#text').inner_text()==before
     click(page,'次へ')
    elif kind=='question':
     assert buttons==['話す','ピコサポート'];visible_rescue(page);state=page.evaluate('()=>__runner.state().question');assert state['supportStage']==0;assert page.locator('#dialogue').get_attribute('data-support-stage')=='0';goal=page.locator('#text').inner_text();qid=next(e['id'] for e in reversed(events(page)) if e['type']=='challenge');assert qid==qs[question];question+=1
     if args.mode=='full':
      for level in [1,2,3,3]:
       click(page,'ピコサポート');assert page.locator('#text').inner_text()==goal;assert page.locator('#support').inner_text()=='ピコ：'+pack['challenges'][qid]['hints'][level-1]
      rev=int(page.locator('#dialogue').get_attribute('data-revision'));page.get_by_role('button',name='話す',exact=True).click();page.wait_for_function('(n)=>Number(document.querySelector("#dialogue").dataset.revision)>=n+2',arg=rev,timeout=30000)
     else:click(page,'冒険に戻る')
    elif kind=='document':
     state=page.evaluate('()=>__runner.state().feature.content');lines=state.get('lines',[])
     if args.mode=='full' and '日本語' in buttons:
      click(page,'日本語');assert page.locator('#support').inner_text();click(page,'English')
     click(page,'次の文' if '次の文' in buttons else '読み終えた')
    else:raise AssertionError((story,kind,buttons))
   else:raise AssertionError('step limit')
   es=events(page);assert question==len(qs);assert sum(e['type']=='line' for e in es)==sum(s['type']=='line' for s in steps);assert sum(e['type']=='accepted' for e in es)==(len(qs) if args.mode=='full' else 0);assert sum(e['type']=='question-skipped' for e in es)==(len(qs) if args.mode=='skip' else 0)
   if story=='S008':assert len(decoded)==19,decoded
   saved=page.evaluate('(id)=>JSON.parse(localStorage.getItem("quest.v2.test."+id))',story);assert saved['status']=='READY';page.reload(wait_until='load');page.wait_for_function('()=>document.querySelector("#dialogue").dataset.screen==="end"');assert not errors,errors
   row={'story':story,'mode':args.mode,'lines':sum(e['type']=='line' for e in es),'questions':question,'accepted':sum(e['type']=='accepted' for e in es),'skipped':sum(e['type']=='question-skipped' for e in es),'decoded':decoded,'saved':saved,'errors':errors,'result':'PASS'};report.append(row);page.screenshot(path=str(OUT/f'{LABEL}-{args.mode}-{story}-end.png'));print(story,args.mode,row['lines'],'lines',question,'questions',len(decoded),'graphics; reload PASS',flush=True);ctx.close()
 elif args.mode=='compat':
  for story in ['S005','S006','S007']:
   pack=json.loads((HERE/'stories'/story/'story.json').read_text());mapping=json.loads((HERE/'stories'/story/'legacy-cursors.json').read_text())['cursors'];candidates=[]
   for i,c in enumerate(mapping):
    steps=pack['scenes'][c['scene']]['steps'];j=c['index']
    while j<len(steps) and steps[j]['type'] in ['scene','clear','hideDialogue']:j+=1
    if j<len(steps) and steps[j]['type']=='line':candidates.append((i,c,steps[j]))
   for i,c,line in [candidates[0],candidates[len(candidates)//2],candidates[-1]]:
    old={'saveVersion':1,'progress':{'currentStoryId':story,'currentStepIndex':i},'flags':{}};raw=json.dumps(old);ctx=browser.new_context();ctx.add_init_script(HOOK);ctx.add_init_script('if(!localStorage.getItem("eigo-de-quest:save:v2"))localStorage.setItem("eigo-de-quest:save:v2",'+json.dumps(raw)+');');page=ctx.new_page();goto(page,story);assert line['text'] in page.locator('#text').inner_text();assert page.evaluate('()=>localStorage.getItem("eigo-de-quest:save:v2")')==raw;page.reload();page.wait_for_function('()=>window.__runner&&document.querySelector("#dialogue").dataset.screen!=="loading"');other='S006' if story=='S005' else 'S005';page.locator('#story-select').select_option(other);page.wait_for_function('(id)=>window.__runner?.state().storyId===id',arg=other);assert page.evaluate('()=>localStorage.getItem("eigo-de-quest:save:v2")')==raw;report.append({'story':story,'legacyCursor':i,'result':'PASS'});ctx.close()
   print(story,'3 legacy cursors + reload + switch PASS',flush=True)
  # Current S008 V2 schema/cursors, including the approved older Q5 positions.
  for index in [3,4,8]:
   ctx=browser.new_context();ctx.add_init_script(HOOK);snap={'schemaVersion':1,'storyId':'S008','scene':'scene09','index':index,'status':'READY','flags':{}};ctx.add_init_script('localStorage.setItem("quest.v2.test.S008",'+json.dumps(json.dumps(snap))+');');page=ctx.new_page();goto(page,'S008');assert page.locator('#dialogue').get_attribute('data-screen')!='error';assert page.evaluate('()=>__runner.state().scene')=='scene09';report.append({'story':'S008','cursor':index,'result':'PASS'});ctx.close()
  # Storage failure must not silently commit a skip; current question can retry.
  ctx=browser.new_context();ctx.add_init_script(HOOK);page=ctx.new_page();goto(page,'S005')
  for _ in range(200):
   if page.locator('#dialogue').get_attribute('data-screen')=='question':break
   click(page,'次へ')
  goal=page.locator('#text').inner_text();before=page.evaluate('()=>__runner.state().index');page.evaluate('()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith("quest.v2.test."))throw Error("quota");return originalSetItem.call(this,k,v)}}');click(page,'冒険に戻る');assert page.locator('#text').inner_text()==goal and page.evaluate('()=>__runner.state().index')==before;visible_rescue(page);page.evaluate('()=>{Storage.prototype.setItem=originalSetItem;window.answers=["purple bananas"]}');page.get_by_role('button',name='話す',exact=True).click();page.wait_for_function('()=>window.__runner.state().question.state==="READY"');assert page.locator('#support').inner_text()==page.evaluate('()=>__runner.state().question.feedbackJa');click(page,'冒険に戻る');assert page.evaluate('()=>__runner.state().index')>before;page.reload();page.wait_for_function('()=>window.__runner&&document.querySelector("#dialogue").dataset.screen!=="loading"');assert page.evaluate('()=>__runner.state().index')>before;report.append({'storageFailureRetry':'PASS'});ctx.close();print('S008 V2 old cursors + durable skip failure/retry/reload PASS',flush=True)
  # Real 12-second recognition timeout, without the accelerated state-suite clock.
  ctx=browser.new_context();ctx.add_init_script(HOOK);page=ctx.new_page();goto(page,'S005')
  for _ in range(200):
   if page.locator('#dialogue').get_attribute('data-screen')=='question':break
   click(page,'次へ')
  goal=page.locator('#text').inner_text();page.get_by_role('button',name='話す',exact=True).click();page.wait_for_function('()=>window.__runner.state().question.state==="READY"',timeout=15000);assert page.locator('#text').inner_text()==goal;assert '聞き取り時間' in page.locator('#support').inner_text();visible_rescue(page);report.append({'real12SecondTimeout':'PASS'});ctx.close()
  # A cached obsolete bootstrap with the wrong digest must never execute.
  ctx=browser.new_context();page=ctx.new_page();page.route('**/unified.js*',lambda r:r.fulfill(body='window.obsoleteExecuted=true;document.querySelector("#actions").innerHTML="<button>聞き取りをやめる</button>"',content_type='application/javascript'));page.goto(BASE+'?story=S005',wait_until='load')
  if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
  assert not page.evaluate('()=>window.obsoleteExecuted===true');assert not page.get_by_role('button',name='聞き取りをやめる',exact=True).count();report.append({'mixedObsoleteBootstrapRejected':'PASS'});ctx.close();print('real timeout and obsolete bootstrap integrity rejection PASS',flush=True)
 elif args.mode=='monster':
  fixture=json.loads((HERE/'fixture.json').read_text());fixture['battles']['vocab']['words'].append({'prompt':'second word','answers':['rainy']});ctx=browser.new_context();ctx.add_init_script(HOOK);ctx.add_init_script('window.answers=["hello","hello","sunny","rainy"];');page=ctx.new_page();page.route('**/stories/catalog.json',lambda r:r.fulfill(json={'stories':[{'id':fixture['id'],'path':'fixture.json','status':'TEST'}]}));page.route('**/stories/fixture.json',lambda r:r.fulfill(json=fixture));goto(page,fixture['id']);click(page,'次へ');rev=int(page.locator('#dialogue').get_attribute('data-revision'));page.get_by_role('button',name='話す',exact=True).click();page.wait_for_function('()=>document.querySelector("#dialogue").dataset.screen==="battle"');assert page.get_by_role('button',name='英単語を話す',exact=True).count();click(page,'英単語を話す');page.wait_for_function('()=>window.__runner.state().battle.status==="READY"');assert page.evaluate('()=>__runner.state().battle.index')==0;page.get_by_role('button',name='英単語を話す',exact=True).click();page.wait_for_function('()=>window.__runner.state().battle?.index===1&&window.__runner.state().battle.status==="READY"');assert page.locator('#dialogue').get_attribute('data-screen')=='battle';page.get_by_role('button',name='英単語を話す',exact=True).click();page.wait_for_function('()=>document.querySelector("#dialogue").dataset.screen==="document"');click(page,'読み終えた');click(page,'次へ');assert page.locator('#dialogue').get_attribute('data-screen')=='end';assert page.evaluate('()=>__runner.state().flags.found');report.append({'syntheticOriginalFixture':'Communication ACCEPT → Vocabulary REJECT → intermediate Vocabulary ACCEPT → Vocabulary complete → document → Save → end','result':'PASS'});ctx.close();print('Monster connection and Judge isolation PASS',flush=True)
 browser.close()
(OUT/f'{LABEL}-{args.mode}.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));server.shutdown()
