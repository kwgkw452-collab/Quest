import ast,functools,http.server,threading,os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent;root=here.parents[1];out=Path(os.environ.get('REBUILD_EVIDENCE','/tmp/pr72-rescue-visibility'));out.mkdir(parents=True,exist_ok=True)
module=ast.parse((here/'rebuild-browser.py').read_text());init=next(ast.literal_eval(n.value) for n in module.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='init' for t in n.targets))
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
label=os.environ.get('LABEL','after');records=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROME_EXECUTABLE') or __import__('shutil').which('google-chrome') or __import__('shutil').which('chromium'),headless=True)
 for story in ['S005','S008']:
  ctx=browser.new_context();ctx.add_init_script(init);page=ctx.new_page();page.goto(os.environ.get('PICO_URL',f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html')+'?story='+story)
  if page.get_by_text('Open the page',exact=True).count():page.get_by_text('Open the page',exact=True).click()
  page.locator('#actions button').first.wait_for(timeout=60000)
  pack=json.loads((here/'stories'/story/'story.json').read_text());scene,index=next((s,i) for s in pack['sceneOrder'] for i,st in enumerate(pack['scenes'][s]['steps']) if st['type']=='challenge')
  for w,h in [(1280,720),(390,844),(375,667),(844,390),(390,280)]:
   page.set_viewport_size({'width':w,'height':h})
   for state in ['before','listening','reject','support']:
    snap=dict(schemaVersion=1,storyId=story,scene=scene,index=index,status='READY',flags={});page.evaluate('(s)=>localStorage.setItem("quest.v2.test."+s.storyId,JSON.stringify(s))',snap);page.locator('#resume').click();page.get_by_role('button',name='話す',exact=True).wait_for()
    if state in ['listening','reject']:
     page.get_by_role('button',name='話す',exact=True).click()
    if state=='reject':
     q=pack['challenges'][pack['scenes'][scene]['steps'][index]['id']]
     page.evaluate('(text)=>__finish("final",text)',q['rule']['excludeExact'][0]);page.wait_for_function('()=>!document.querySelector("#actions button").disabled')
     assert json.loads(page.locator('#log').text_content().strip().splitlines()[-1])['type']=='rejected'
    if state=='support':
     for _ in range(3):page.get_by_role('button',name='ピコサポート',exact=True).click()
    page.wait_for_timeout(100)
    # Verify independently of scrollIntoView: the rescue must not live below the game.
    page.evaluate('()=>window.scrollTo(0,0)');page.wait_for_timeout(50)
    d=page.evaluate('()=>__visible()');d.update(story=story,state=state,viewport=[w,h]);records.append(d)
    page.screenshot(path=str(out/f'{label}-{story}-{w}x{h}-{state}-page-top.png'))
    page.locator('.game').evaluate('e=>e.scrollIntoView({block:"nearest"})')
    page.screenshot(path=str(out/f'{label}-{story}-{w}x{h}-{state}.png'))
    if label!='before':
     assert not d['outsideGame'] and d['hit'] and not d['hidden'] and d['rect']['top']>=0 and d['rect']['bottom']<=h,d
     assert [a['text'] for a in d['actions']]==['話す','ピコサポート']
     assert not page.get_by_role('button',name='聞き取りをやめる',exact=True).count()
     # No overlap with Goal, support or speech controls.
     assert page.evaluate('()=>{const a=document.querySelector("#question-return").getBoundingClientRect();return ["text","support","actions"].every(id=>{const b=document.getElementById(id).getBoundingClientRect();return a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom})}')
     page.locator('#question-return').click();page.wait_for_function('()=>document.querySelector("#log").textContent.includes("question-skipped")');assert page.locator('#question-return').is_hidden() or page.evaluate('()=>__runner.state().question.id')!=pack['scenes'][scene]['steps'][index]['id']
  ctx.close()
 browser.close()
(out/f'{label}.json').write_text(json.dumps(records,ensure_ascii=False,indent=2));print(label,len(records),'cases; outside viewport:',sum(d['rect']['bottom']>d['height'] for d in records),flush=True)
server.shutdown()
