"""Chrome full journey from S005 through S008. Uses actual V2/Judge/Pico/UI and skips
speech questions via the real visible rescue button, never injects a fake pass."""
from pathlib import Path
import functools,http.server,threading,os,json,shutil
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUT=Path(os.environ.get('JOURNEY_EVIDENCE','/tmp/quest-journey-evidence'))
OUT.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/prototype/journey/index.html'
records=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_EXECUTABLE') or shutil.which('chromium') or shutil.which('google-chrome'))
 for width,height in [(1560,900),(390,844)]:
  page=browser.new_page(viewport={'width':width,'height':height})
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url)
  seen=[]
  prev=None
  # Real authored Story steps across all 4 packs, including documents.
  for n in range(650):
   page.wait_for_function("window.QuestJourney && QuestJourney.state().screen?.kind && QuestJourney.state().screen.kind!=='loading'",timeout=45000)
   state=page.evaluate('QuestJourney.state()')
   story=state['story']
   if story!=prev:
    seen.append(story)
    page.screenshot(path=str(OUT/f'journey-{width}-{story}.png'),full_page=True)
    prev=story
   if state['finished']:
    break
   kind=state['screen']['kind']
   if kind in ('story','story-support'):
    page.locator('#actions [data-command="NEXT"]').click(timeout=6000)
   elif kind=='question':
    # All authored Communication questions stay in original data,
    # and skip is the approved non-score rescue.
    page.locator('#question-return').click(timeout=6000)
   elif kind=='document':
    buttons=page.locator('#actions button')
    if page.locator('#actions [data-command="document-next"]').count():
     page.locator('#actions [data-command="document-next"]').click()
    else:
     page.locator('#actions [data-command="document-done"]').click()
   elif kind=='end':
    page.wait_for_timeout(200)
   elif kind=='error':
    raise AssertionError('Journey error: '+json.dumps(state['screen'],ensure_ascii=False))
   else:
    raise AssertionError('Unexpected kind: '+kind)
  else:
   raise AssertionError(f'Exceeded step limit, last={state} stories={seen}')
  assert seen==['S005','S006','S007','S008'],seen
  assert state['finished'],state
  assert not errors,errors
  page.screenshot(path=str(OUT/f'journey-{width}-finished.png'),full_page=True)
  records.append({'viewport':[width,height],'stories':seen,'steps':n+1,'finished':True,'errors':errors})
  page.close()
 browser.close()
(OUT/'results.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
print('S005_S008_JOURNEY_PASS',len(records))
server.shutdown()
