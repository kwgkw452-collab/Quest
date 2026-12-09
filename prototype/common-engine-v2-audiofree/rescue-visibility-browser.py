"""Natural S008/S005 scroll regression: no seeded Save, no DOM scrolling, no locator auto-scroll."""
import ast,functools,http.server,threading,os,json,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1];OUT=Path(os.environ.get('REBUILD_EVIDENCE','/tmp/pr73-scroll-evidence'));OUT.mkdir(parents=True,exist_ok=True)
module=ast.parse((HERE/'rebuild-browser.py').read_text());HOOK=next(ast.literal_eval(n.value) for n in module.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='init' for t in n.targets))
# Hold the mocked recognition state while screenshots are collected. Real adapter/timeouts
# remain covered by rebuild-browser.py and the unchanged compat journey.
HOOK += """const originalAPI=Object.getOwnPropertyDescriptor(window,'QuestV2');Object.defineProperty(window,'QuestV2',{configurable:true,get:originalAPI.get,set(value){originalAPI.set(value);value.createBrowserSpeech=()=>{let pending=null;return {recognize:()=>new Promise(resolve=>{pending=resolve;window.__finish=(type,text)=>{const finish=pending;pending=null;finish?.({status:type,text})}}),cancel:()=>{const finish=pending;pending=null;finish?.({status:'cancelled'})}}}}});"""

class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=os.environ.get('PICO_URL') or f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html';LABEL=os.environ.get('PICO_LABEL','scroll');rows=[]
def settled(page):page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
def wheel(page,amount):page.mouse.wheel(0,amount);page.wait_for_timeout(150);settled(page)
def click(page,selector):
 r=page.locator(selector).bounding_box();height=page.evaluate('innerHeight')
 for _ in range(5):
  if r and 0<=r['y'] and r['y']+r['height']<=height:break
  wheel(page,height/2 if r and r['y']>0 else -height/2);r=page.locator(selector).bounding_box()
 assert r and 0<=r['y'] and r['y']+r['height']<=height,('main control not visible',selector,r)
 old=page.locator('#dialogue').get_attribute('data-revision');page.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2);page.wait_for_function('(old)=>document.querySelector("#dialogue").dataset.revision!==old',arg=old);settled(page)
def inspect(page,name,records):
 settled(page);d=page.evaluate('()=>({...__visible(),scrollY,documentHeight:document.documentElement.scrollHeight,placement:document.querySelector("#question-return").dataset.picoPlacement,console:document.querySelector("[data-pico-console]").getBoundingClientRect().toJSON(),buttonPosition:getComputedStyle(document.querySelector("#question-return")).position,relativeToDialogue:document.querySelector("#question-return").getBoundingClientRect().top-document.querySelector("#dialogue").getBoundingClientRect().bottom})')
 assert not d['hidden'] and d['display']!='none' and d['visibility']=='visible' and d['hit'],d
 assert 0<=d['rect']['left']<d['rect']['right']<=d['width'] and 0<=d['rect']['top']<d['rect']['bottom']<=d['height'],d
 assert d['outsideGame'] and d['reservedLayout'];assert d['rect']['top']>=d['stage']['bottom']-.5,('Graphic overlap',d)
 assert d['buttonPosition']=='static' and d['placement']=='console';assert abs(d['relativeToDialogue']-8)<.5,d
 for r in [d['dialogue'],*[x['rect'] for x in d['actions']]]:assert r['top']>=0 and r['bottom']<=d['height'],('operation console left viewport',d)
 assert [x['text'] for x in d['actions']]==['話す','ピコサポート'];assert not page.get_by_role('button',name='聞き取りをやめる',exact=True).count()
 if '-listening-' in name:assert d['question']['state']=='LISTENING' and d['actions'][0]['disabled'],d
 assert d['rect']['height']>=44
 expected=140 if d['question']['displayMode'] in ['feedback','notice'] else 108
 assert abs(d['dialogue']['height']*1560/(d['stage']['width']-2)-expected)<.25,d
 for m in d['textMetrics']:assert m['scroll']<=m['client']+1,m
 page.screenshot(path=str(OUT/(name+'.png')));records.append({'name':name,**d});return d
def expected(pack,scene,index):
 for _ in range(500):
  step=pack['scenes'][scene]['steps'][index]
  if step['type'] in ['line','challenge','document','battle','end']:return step
  if step['type']=='goto':scene,index=step['to'],0
  else:index+=1
 raise AssertionError('Story runaway')
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('google-chrome') or shutil.which('chromium'))
 for story in ['S008','S005']:
  pack=json.loads((HERE/'stories'/story/'story.json').read_text())
  for width,height in [(1560,720),(1280,720),(844,390),(390,844),(375,667)]:
   ctx=browser.new_context(viewport={'width':width,'height':height});ctx.add_init_script(HOOK);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));prefix=f'{LABEL}-{story}-{width}x{height}';records=[]
   page.goto(BASE+'?story='+story)
   if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
   page.locator('#actions button').first.wait_for(timeout=60000);page.screenshot(path=str(OUT/(prefix+'-opened.png')));opened=page.evaluate('()=>({scrollY,screen:document.querySelector("#dialogue").dataset.screen,hidden:document.querySelector("#question-return").hidden})');lines=0
   while page.locator('#dialogue').get_attribute('data-screen') in ['story','story-support']:
    click(page,'#actions button[data-command="NEXT"]');lines+=1;assert lines<200
   assert page.locator('#dialogue').get_attribute('data-screen')=='question';before=page.evaluate('()=>__runner.state()');qid=next(e['id'] for e in reversed(before['events']) if e['type']=='challenge');q=pack['challenges'][qid]
   for phase in ['before','listening','reject','support']:
    if phase=='listening':click(page,'#actions button[data-command="REQUEST_SPEECH"]')
    if phase=='reject':
     negative=(q['rule'].get('excludeExact') or q['rule'].get('exclude') or ['never'])[0];page.evaluate('(text)=>__finish("final",text)',negative);page.wait_for_function('()=>document.querySelector("#dialogue").dataset.displayMode==="feedback"');assert json.loads(page.locator('#log').text_content().splitlines()[-1])['type']=='rejected'
    if phase=='support':
     for level in [1,2,3,3]:
      click(page,'#actions button[data-command="OPEN_SUPPORT"]');assert page.locator('#dialogue').get_attribute('data-support-stage')==str(level)
    natural=inspect(page,prefix+'-'+phase+'-natural',records)
    wheel(page,height);down=inspect(page,prefix+'-'+phase+'-down',records)
    if natural['documentHeight']-height>natural['scrollY']+1:assert down['scrollY']>natural['scrollY'],'wheel must genuinely scroll, not be undone by the view'
    wheel(page,-2*height);up=inspect(page,prefix+'-'+phase+'-up',records);assert up['scrollY']<=down['scrollY']
    assert max(d['relativeToDialogue'] for d in [natural,down,up])-min(d['relativeToDialogue'] for d in [natural,down,up])<.5
   wheel(page,height);final=inspect(page,prefix+'-rescue-after-down',records)
   # Click exactly where it is after the former failing scroll; no auto-scroll or correction.
   r=final['rect'];page.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2);page.wait_for_function('()=>document.querySelector("#log").textContent.includes("question-skipped")');settled(page)
   es=[json.loads(x) for x in page.locator('#log').text_content().splitlines() if x];assert sum(e['type']=='question-skipped' for e in es)==1 and not any(e['type']=='accepted' for e in es);step=expected(pack,before['scene'],before['index']+1);following=es[-1];assert following['type']==step['type'];assert following.get('text')==step.get('text')
   saved=page.evaluate('(id)=>JSON.parse(localStorage.getItem("quest.v2.test."+id))',story);assert saved['status']=='READY';page.reload();page.locator('#actions button').first.wait_for();settled(page);last=json.loads(page.locator('#log').text_content().splitlines()[-1]);assert last['type']==expected(pack,saved['scene'],saved['index'])['type'];assert not errors,errors
   row={'story':story,'viewport':[width,height],'linesFromStart':lines,'opened':opened,'question':qid,'records':records,'afterRescue':following,'saved':saved,'accepted':0,'errors':errors,'mockASR':True,'result':'PASS'};rows.append(row);(OUT/(prefix+'.json')).write_text(json.dumps(row,ensure_ascii=False,indent=2));print(prefix,len(records),'natural/top/down/up states; physical rescue click + Save/reload PASS',flush=True);ctx.close()
 browser.close()
(OUT/(LABEL+'-natural-scroll.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2));server.shutdown()
