"""New S008 data registration on the frozen shared player. No old S008 runtime/test import."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from shutil import which
import json,os
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[4];PACKAGE=Path(__file__).resolve().parent
PACK=json.loads((PACKAGE/'story.json').read_text());OUT=Path(os.environ.get('S008_CLEAN_EVIDENCE','/tmp/s008-clean-evidence'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
records=[]
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT)) as server,sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 try:browser=pw.chromium.launch(headless=True)
 except Exception:browser=pw.chromium.launch(executable_path=which('google-chrome') or which('chromium'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1560,'height':900});requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script('''window.SpeechRecognition=class{start(){const text=window.qaAnswer;queueMicrotask(()=>{this.onresult?.({results:[[{transcript:text}]]});this.onend?.()})}abort(){this.onend?.()}}''')
 url=os.environ.get('S008_CLEAN_URL',f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html?story=S008');page.goto(url)
 if 'External Content Notice' in page.title():page.get_by_text('Open the page',exact=True).click()
 button=lambda s:page.get_by_role('button',name=s,exact=True)
 button('次へ').wait_for();page.evaluate("localStorage.setItem('quest.v2.test.S007','unrelated-save-sentinel')")
 seen=set();asset=None;line_count=0;question_count=0;reloaded=False
 def check_image():
  if not asset or asset in seen:return
  expect(page.locator('#backdrop')).to_have_attribute('aria-label',asset)
  shape=page.locator('#backdrop').evaluate('''async e=>{let image=new Image();image.src=getComputedStyle(e).backgroundImage.slice(5,-2);await image.decode();return [image.naturalWidth,image.naturalHeight]}''');assert shape==[1560,720]
  page.locator('.game').screenshot(path=OUT/(Path(asset).stem+'.png'));seen.add(asset)
 for scene in PACK['sceneOrder']:
  for step in PACK['scenes'][scene]['steps']:
   kind=step['type']
   if kind=='scene':asset=step['asset'];continue
   if kind=='line':
    line_count+=1;expect(page.locator('#text')).to_have_text((step.get('speaker')+'：' if step.get('speaker') else '')+step['text']);check_image()
    if scene=='scene10' and not reloaded:
     saved=page.evaluate("JSON.parse(localStorage.getItem('quest.v2.test.S008'))");expected=PACK['scenes'][saved['scene']]['steps'][saved['index']];assert expected['type']=='line';page.reload();expect(page.locator('#text')).to_contain_text(expected['text']);expect(page.locator('#backdrop')).to_have_attribute('aria-label',asset);reloaded=True
    else:button('次へ').click()
   elif kind=='challenge':
    question_count+=1;q=PACK['challenges'][step['id']];expect(page.locator('#text')).to_have_text(q['goalJa']);expect(page.locator('#support')).to_have_text('');expect(page.locator('#actions button')).to_have_text(['話す','ピコサポート']);check_image()
    for stage in [1,2,3,3]:button('ピコサポート').click();expect(page.locator('#support')).to_have_text('ピコ：'+q['hints'][stage-1])
    if question_count==1:
     page.evaluate("window.qaAnswer='xyzzy'");button('話す').click();expect(button('話す')).to_be_enabled();expect(page.locator('#text')).to_have_text(q['goalJa']);expect(page.locator('#support')).to_contain_text('xyzzy');button('ピコサポート').click();expect(page.locator('#support')).to_have_text('ピコ：'+q['hints'][2])
    page.evaluate('text=>window.qaAnswer=text',q['modelEn']);button('話す').click();button('次へ').wait_for();records.append({'id':step['id'],'goal':q['goalJa'],'model':q['modelEn']})
   elif kind=='end':expect(page.locator('#text')).to_have_text('このStoryをクリアしました。')
 assert line_count==106 and question_count==10 and len(seen)==19 and reloaded,(line_count,question_count,len(seen),reloaded)
 assert any('/stories/S008-master/story.json' in x for x in requests),requests
 assert not any('/stories/S008/' in x or '/play.js' in x or '/legacy-' in x for x in requests),requests
 assert not any('/stories/S008-master/' in x and '.js' in x.split('?')[0] and not x.endswith('story.json') for x in requests)
 assert page.evaluate("localStorage.getItem('quest.v2.test.S007')")=='unrelated-save-sentinel'
 page.reload();expect(page.locator('#text')).to_have_text('このStoryをクリアしました。');assert not errors,errors
 (OUT/'play-results.json').write_text(json.dumps({'url':url,'lines':line_count,'questions':records,'graphics':sorted(seen),'requests':requests,'errors':errors},ensure_ascii=False,indent=2))
 browser.close();server.shutdown()
print('S008_CLEAN_PLAY_PASS: 16 scenes / 106 lines / 10 challenges / 19 original images; new package only; common Pico; retry; auto progression; Save/reload; other Save unchanged')
