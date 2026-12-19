import functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'docs/qa/v2-rc-final';rows=json.loads((OUT/'coverage.json').read_text())['cursors'];results=[]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  for row in rows:
   page=b.new_page();old=json.dumps({'saveVersion':1,'progress':{'currentStoryId':row['id'],'currentStepIndex':row['position']},'flags':{},'player':{'name':'retained'},'inventory':{'retained':2}})
   page.add_init_script('if(!localStorage.getItem("eigo-de-quest:save:v2"))localStorage.setItem("eigo-de-quest:save:v2",'+json.dumps(old)+')')
   url=f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html?story='+row['id'];page.goto(url)
   page.wait_for_function('document.querySelector("#log").textContent.trim().length>0');assert 'エラー：' not in page.locator('#text').inner_text()
   assert page.evaluate('localStorage.getItem("eigo-de-quest:save:v2")')==old
   page.reload();page.wait_for_function('document.querySelector("#log").textContent.trim().length>0');assert 'エラー：' not in page.locator('#text').inner_text();assert page.evaluate('localStorage.getItem("eigo-de-quest:save:v2")')==old
   results.append({**row,'browserResume':'PASS','reload':'PASS','oldBytesRetained':'PASS'});page.close()
   if len(results)%50==0:print('SAVE_BROWSER_PASS',len(results),flush=True)
  b.close()
finally:server.shutdown();(OUT/'save-browser.json').write_text(json.dumps(results,indent=2))
assert len(results)==len(rows);print('ALL_SAVE_BROWSER_PASS',len(results))
