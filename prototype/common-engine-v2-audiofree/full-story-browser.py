"""Full Story acceptance: play each approved S005-S007 pack start-to-end on one V2 player.
Only browser recognition is mocked. Real packaged Judge, runner, graphics, Pico UI
and document page flow are exercised. Audio/Voice and S001-S004 stay untouched.
"""
import functools
import http.server
import json
import threading
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0),
    functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(headless=True)
        except Exception:
            chrome = next((which(n) for n in ('google-chrome','google-chrome-stable',
                                             'chromium','chromium-browser') if which(n)), None)
            if not chrome: raise RuntimeError('Chromium unavailable')
            browser = p.chromium.launch(headless=True, executable_path=chrome,
                                         args=['--no-sandbox'])
        for story in ('S005','S006','S007'):
            pack = json.loads((HERE/'stories'/story/'story.json').read_text())
            page = browser.new_page(viewport={'width':390, 'height':844})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script("""window.__speechRecognizers=[];
              window.SpeechRecognition=class {
                start(){window.__speechRecognizers.push(this);window.__activeSpeech=this;}
                abort(){this.onend?.();}
              };""")
            page.goto(f'http://127.0.0.1:{server.server_port}/prototype/common-engine-v2-audiofree/unified.html?story={story}')
            page.locator('#actions button').first.wait_for(timeout=15000)
            seen = []
            total_documents = 0
            for turn in range(550):
                events = [json.loads(s) for s in page.locator('#log').inner_text().splitlines() if s.strip()]
                assert not any('error' in e for e in events), (story,turn,'logged error',events[-3:])
                state = events[-1] if events else {}
                if state.get('type')=='end':
                    assert len(set(seen))==len(pack['challenges']), (story,'missing challenges',seen)
                    assert not errors,(story,errors)
                    print('STORY_END_TO_END_PASS',story,'questions',len(seen),'turns',turn,'documents',total_documents,flush=True)
                    break
                buttons = page.locator('#actions button').all_text_contents()
                old_len = len(events)
                if '話す' in buttons:
                    assert state.get('type') in ('challenge','hint','rejected','no-speech'),(story,turn,state,buttons)
                    question_id = next(e['id'] for e in reversed(events) if e.get('type')=='challenge')
                    assert question_id not in seen,(story,'question repeated',question_id)
                    seen.append(question_id)
                    answer = pack['challenges'][question_id]['modelEn']
                    page.get_by_role('button',name='話す',exact=True).click()
                    page.wait_for_function('()=>!!window.__activeSpeech',timeout=8000)
                    page.evaluate("""answer=>{
                      const r=window.__activeSpeech;window.__activeSpeech=null;
                      r.onresult({results:[[{transcript:answer}]],resultIndex:0});r.onend?.();
                    }""",answer)
                elif '次の文' in buttons:
                    page.get_by_role('button',name='次の文',exact=True).click()
                    total_documents += 1
                    # Document pagination is local UI; it intentionally does not emit a runner event.
                    continue
                elif '読み終えた' in buttons:
                    page.get_by_role('button',name='読み終えた',exact=True).click()
                    total_documents += 1
                elif '次へ' in buttons:
                    page.get_by_role('button',name='次へ',exact=True).click()
                else:
                    raise AssertionError((story,turn,'no supported action',buttons,state))
                page.wait_for_function('(n)=>document.querySelector("#log").textContent.split("\\n").filter(Boolean).length>n',arg=old_len,timeout=12000)
                # If a successful Communication answer auto advances, allow the next line to render.
                page.wait_for_function("""()=>document.querySelector('#actions button') ||
                  document.querySelector('#log').textContent.includes('"type":"end"')""",timeout=12000)
            else:
                raise AssertionError((story,'never reached end',seen))
            page.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
