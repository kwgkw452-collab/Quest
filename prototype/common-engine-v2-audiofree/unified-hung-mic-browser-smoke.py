"""Regression: Pico Support remains usable while mobile SpeechRecognition never ends.
Mocks a recognizer whose start() never fires result/end and abort() does nothing,
checks speech event transitions, Support levels and adventure return on S005-S008.
This does not claim actual iPhone hardware testing.
"""
import functools
import http.server
import json
import threading
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  try: browser=pw.chromium.launch(headless=True)
  except Exception:
   chrome=next((which(x) for x in ('google-chrome','google-chrome-stable','chromium','chromium-browser') if which(x)),None)
   if not chrome:raise RuntimeError('Chromium unavailable')
   browser=pw.chromium.launch(headless=True,executable_path=chrome,args=['--no-sandbox'])
  for story in ('S005','S006','S007','S008'):
   data=json.loads((HERE/'stories'/story/'story.json').read_text(encoding='utf8'))
   first=next(s['id'] for scene in data['sceneOrder'] for s in data['scenes'][scene]['steps'] if s['type']=='challenge')
   hint=data['challenges'][first]['hints']
   goal=data['challenges'][first]['goalJa']
   page=browser.new_page(viewport={'width':390,'height':844})
   page.add_init_script(script="""
window.__micStarted=0;window.__micAborted=0;
window.SpeechRecognition=class {
 start(){ window.__micStarted++; window.rec=this; } // events are dispatched explicitly
 abort(){ window.__micAborted++; } // deliberately NO onend
};
""")
   page.clock.install()
   page.goto(f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html?story={story}')
   button=lambda name:page.get_by_role('button',name=name,exact=True)
   button('次へ').wait_for(timeout=15000)
   for _ in range(160):
    if button('発話する').count(): break
    button('次へ').click()
   else:raise AssertionError(story+' did not reach question')
   def controls(listening=False, three_rows=False):
    expect(page.locator('#actions button')).to_have_text(['ピコサポート','発話する'])
    expect(page.locator('#text')).to_have_text(goal)
    expect(page.locator('#dialogue')).to_have_class('threeRow' if three_rows else 'twoRow')
    assert button('発話する').is_disabled()==listening
    assert button('ピコサポート').is_enabled()
    assert button('冒険に戻る').is_visible()
    assert page.locator('#actions').get_by_role('button',name='冒険に戻る').count()==0
    assert button('聞き取りをやめる').count()==0

   controls()
   button('発話する').click()
   controls(listening=True)
   expect(page.locator('#support')).to_have_text('聞き取り中…')
   button('発話する').evaluate('b => b.click()')
   assert page.evaluate('window.__micStarted')==1
   page.evaluate("rec.onresult({results:[Object.assign([{transcript:'xyzzy'}], {isFinal:false})]})")
   controls(listening=True)
   page.evaluate("rec.onresult({results:[[{transcript:'xyzzy'}]]})")
   expect(page.locator('#support')).to_contain_text('xyzzy と聞こえたよ')
   controls(three_rows=True)
   assert page.evaluate('window.__micAborted')==1

   for event, feedback in (
    ('rec.onend()', 'うまく聞き取れなかったピコ'),
    ("rec.onerror({error:'no-speech'})", 'うまく聞き取れなかったピコ'),
    ("rec.onerror({error:'not-allowed'})", 'マイクの許可'),
    ("rec.onerror({error:'network'})", 'うまく聞き取れなかったピコ'),
    (None, '聞き取り時間を超えたピコ'),
   ):
    button('発話する').click()
    if event:
     page.evaluate(event)
    else:
     page.clock.run_for(12001)
    expect(page.locator('#support')).to_contain_text(feedback)
    controls(three_rows=True)

   button('発話する').click()
   page.evaluate('window.oldResult = rec.onresult; window.oldEnd = rec.onend')
   button('ピコサポート').click()
   page.evaluate("oldResult({results:[[{transcript:'stale'}]]}); oldEnd()")
   controls(three_rows=True)
   expect(page.locator('#support')).to_have_text('ピコ：'+hint[0])
   for target in (2,3,3):
    button('ピコサポート').click()
    expect(page.locator('#support')).to_have_text('ピコ：'+hint[target-1])
    controls(three_rows=True)
   button('発話する').click()
   controls(listening=True, three_rows=True)
   aborted_before_return=page.evaluate('window.__micAborted')
   button('冒険に戻る').click()
   expect(page.locator('#text')).to_have_text('冒険に戻りました。')
   expect(button('冒険を再開')).to_be_visible()
   assert button('冒険に戻る').count()==0
   assert page.evaluate('window.__micAborted')==aborted_before_return+1
   assert 'NOT_READY' not in page.locator('#log').text_content()
   page.close()
   print(story+' PICO_SPEECH_STATES_PASS',flush=True)
  browser.close()
finally:
 server.shutdown()
 server.server_close()
