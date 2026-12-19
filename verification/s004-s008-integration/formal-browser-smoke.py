from pathlib import Path
import http.server
import threading
import json
import re
import time
import os
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout
ROOT = Path(__file__).resolve().parents[2]
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs): super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, *args): pass
with http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/verification/s004-s008-integration/formal.html"
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        page = browser.new_page(viewport={"width": 390, "height": 844})
        errors, voices = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: voices.append(r.url) if r.ok and "voice_c02_st004_001" in r.url else None)
        page.goto(url)
        frame = page.frame_locator("iframe")
        frame.get_by_role("button", name="冒険を開始", exact=True).click(timeout=20000)
        frame.get_by_role("button", name="ピコサポート", exact=True).click(timeout=20000)
        frame.get_by_role("button", name="英文を見る", exact=True).click(timeout=12000)
        frame.get_by_text("Wow!", exact=True).wait_for(timeout=10000)
        frame.get_by_role("button", name="つぎへ", exact=True).click(timeout=15000)
        assert voices, "S004 initial recorded voice was not fetched"
        assert not errors, errors
        page.close()
        resume = browser.new_page(viewport={"width": 390, "height": 844})
        # A synthetic committed boundary verifies the real V2 host, not legacy through-play.
        resume.add_init_script("""if(window.top===window) {
          sessionStorage.setItem('quest.formal-route.004-008.v1', JSON.stringify({
            version:1, runId:'01234567-1111-2222-3333-123456789abc',index:4,
            outcomes:['completed','completed','completed','completed']
          }));
        }""")
        resume.goto(url)
        certified = resume.frame_locator("iframe")
        certified.get_by_text("夕方、一行が新しい町に着く。", exact=True).wait_for(timeout=20000)
        assert "認定V2" in resume.locator("#route-status").inner_text()
        assert "images/005/reference-v1/Scene1.png" in certified.locator("#backdrop").get_attribute("aria-label")
        print("PASS: Chrome original voiced S004 launch and actual certified S005 launch via synthetic saved boundary. No end-to-end play claim.")
        if os.environ.get("QUEST_FORMAL_THROUGH_PLAY")=="1":
            real=browser.new_page(viewport={"width": 1100,"height": 760})
            observed=[]
            real.on("pageerror",lambda e: observed.append(str(e)))
            real.add_init_script("""(() => {
              if (window.top === window || !location.pathname.endsWith('/formal-legacy.html')) return;
              let idx=0;
              class MockSpeech {
                start(){
                  this.ended=false;
                  const title=window.parent.document.querySelector('iframe')?.title || '';
                  const words=title.startsWith('004')?['banana','map','stay here','goodbye']:
                    title === '朝'?['happy']:title.includes('顔なし')?['eyes','nose','mouth','ears']:[];
                  const transcript=words[idx++];
                  if(!transcript)throw Error('MOCK_ANSWER_EXHAUSTED:'+title);
                  setTimeout(()=>{
                    if(this.ended)return;
                    this.onstart?.(); this.onaudiostart?.(); this.onsoundstart?.(); this.onspeechstart?.();
                    setTimeout(()=>{
                      if(this.ended)return;
                      const alt=[{transcript,confidence:1}];alt.isFinal=true;
                      this.onresult?.({resultIndex:0,results:[alt]});
                      setTimeout(()=>this.stop(),80);
                    },80);
                  },20);
                }
                stop(){
                  if(this.ended)return;
                  this.ended=true;
                  setTimeout(()=>this.onend?.(),30);
                }
                abort(){this.stop();}
              }
              window.SpeechRecognition=window.webkitSpeechRecognition=MockSpeech;
            })()""")
            real.goto(url)
            legacy=real.frame_locator('iframe')
            legacy.get_by_role('button',name='冒険を開始',exact=True).click(timeout=20000)
            action=re.compile(r'^(?:つぎへ|次へ|S004を終了する|休む|出発|バトル開始|挑戦する|🎤?\s*話す|もう一度言う|聞いてみる|聞き取る|続ける|進む)[！。]?$')
            limit=time.monotonic()+235
            while time.monotonic()<limit:
                title=real.locator('iframe').get_attribute('title') or ''
                if title.startswith('005'):
                    legacy.get_by_text('夕方、一行が新しい町に着く。',exact=True).wait_for(timeout=16000)
                    outcome=json.loads(real.evaluate("sessionStorage.getItem('quest.formal-route.004-008.v1')"))
                    assert outcome['outcomes']==['completed']*4, outcome
                    assert not observed, observed
                    print('PASS real UI traversal: 004 ending→Camp→Morning→m004→certified V2 005; only recognition was simulated.')
                    break
                try:
                    legacy.locator("#controls").get_by_role("button",name=action).first.click(timeout=2500)
                except PlaywrightTimeout:
                    if real.get_by_role('button',name='保存地点から再試行',exact=True).is_visible():
                        raise AssertionError(real.locator('#route-status').inner_text())
            else:
                raise AssertionError(f"Did not reach certified S005; status={real.locator('#route-status').inner_text()}; UI={legacy.locator('body').inner_text()[:800]}")
        browser.close()
    server.shutdown()
