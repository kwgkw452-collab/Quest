"""Real m002 data and unchanged legacy manager in V2 isolated bridge."""
import functools,http.server,threading,json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'docs/qa/v2-monster-bridge';OUT.mkdir(exist_ok=True,parents=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=s.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  try:b=p.chromium.launch()
  except Exception:
   chrome=next((which(n) for n in ('google-chrome','google-chrome-stable','chromium','chromium-browser') if which(n)),None)
   if not chrome:raise RuntimeError('Chromium unavailable')
   b=p.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
  page=b.new_page();audio=[];page.on('request',lambda r:audio.append(r.url) if '/audio/' in r.url else None);page.add_init_script("localStorage.setItem('eigo-de-quest:save:v2','PROTECTED');window.SpeechRecognition=class{start(){window.rec=this;}abort(){}};")
  page.goto(f'http://127.0.0.1:{s.server_port}/prototype/common-engine-v2-audiofree/legacy-monster-demo.html?monster=m002')
  frame=page.frame_locator('iframe')
  def next_dialog():
   for _ in range(600):
    if frame.get_by_role('button',name='話す',exact=True).count():return
    labels=frame.locator('#actions button').all_text_contents()
    if labels and labels[0]!='中断':frame.locator('#actions button').first.click()
    else:page.wait_for_timeout(50)
   raise AssertionError('question not reached')
  def answer(text):
   next_dialog();frame.get_by_role('button',name='話す',exact=True).click();f=page.frames[1];f.evaluate("t=>{rec.onresult({results:[[{transcript:t}]]});rec.onend()}",text)
  answer('wrong');answer('one');answer('1');answer('two');answer('three')
  for _ in range(600):
   if 'V2次Scene' in page.locator('#result').inner_text():break
   labels=frame.locator('#actions button').all_text_contents()
   if labels and labels[0]!='中断':frame.locator('#actions button').first.click()
   page.wait_for_timeout(50)
  page.wait_for_function("document.querySelector('#result').textContent.includes('V2次Scene')")
  page.frames[1].wait_for_function("['normal','reaction','purify','smile'].every(s=>window.__decodedGraphics.some(x=>x.state===s&&x.width>0))")
  graphics=page.frames[1].evaluate('window.__monsterGraphics');assert len(graphics)>=4,graphics
  assert page.evaluate('verificationRunner.snapshot().index')==2
  context=json.loads(frame.locator('#state').inner_text());assert context['cleared'] and context['hitCount']==3 and context['failureCount']==2,context
  assert page.evaluate("localStorage.getItem('eigo-de-quest:save:v2')")=='PROTECTED'
  save=json.loads(page.evaluate("localStorage.getItem('quest.v2.monster-save.eigo-de-quest:save:v2')"));assert save['bestiary']['m002']['defeated']
  page.screenshot(path=str(OUT/'m002-complete.png'),full_page=True)

  page.reload();page.wait_for_function("document.querySelector('#result').textContent.includes('V2次Scene')")
  assert 'm002_smile' in frame.locator('#monster').get_attribute('src')
  reloaded=json.loads(page.evaluate("localStorage.getItem('quest.v2.monster-save.eigo-de-quest:save:v2')"));assert reloaded['bestiary']['m002']['defeatCount']==1
  page2=b.new_page();page2.add_init_script("window.SpeechRecognition=class{start(){window.rec=this;}abort(){}};")
  page2.goto(f'http://127.0.0.1:{s.server_port}/prototype/common-engine-v2-audiofree/legacy-monster-demo.html?monster=m002')
  fr=page2.frame_locator('iframe');fr.get_by_role('button',name='挑戦する',exact=True).click();fr.get_by_role('button',name='話す',exact=True).click()
  page2.frames[1].evaluate("()=>{rec.onresult({results:[[{transcript:'one'}]]});rec.onend()}")
  page2.wait_for_function("()=>JSON.parse(localStorage.getItem('quest.v2.monster-save.quest.v2.monster-checkpoint.m002')||'{}').hitCount===1")
  page2.reload();fr.get_by_text('HOLD:',exact=False).wait_for();assert '途中進捗' in fr.locator('#message').inner_text()
  page3=b.new_page();page3.add_init_script("window.SpeechRecognition=class{start(){window.rec=this;}abort(){}};")
  page3.goto(f'http://127.0.0.1:{s.server_port}/prototype/common-engine-v2-audiofree/legacy-monster-demo.html?monster=m002');f3=page3.frame_locator('iframe')
  f3.get_by_role('button',name='挑戦する',exact=True).click();f3.get_by_role('button',name='話す',exact=True).click();f3.get_by_role('button',name='中断',exact=True).click()
  page3.wait_for_function("document.querySelector('#result').textContent==='V2中断'");assert page3.evaluate('verificationRunner.snapshot().index')==1
  assert not audio,audio
  (OUT/'browser-result.json').write_text(json.dumps({'monster':'m002','manager':'unchanged real MonsterBattleManager','context':context,'graphics':graphics,'bestiary':save['bestiary']['m002'],'oldSavePreserved':True,'status':'PASS','completeReload':'PASS','partialResume':'HOLD_preserved_progress','interrupt':'PASS','audioRequests':audio},indent=2))
  b.close()
finally:s.shutdown()
print('REAL_M002_BRIDGE_PASS wrong/duplicate/three unique answers/graphic/complete/legacy Save isolation/V2 completion callback')
