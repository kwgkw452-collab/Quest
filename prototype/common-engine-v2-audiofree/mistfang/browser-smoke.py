"""Mistfang 34-word, four-stage isolated Chromium smoke test with mock SpeechRecognition."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from contextlib import contextmanager
import os

SCREENSHOTS = os.environ.get('MISTFANG_SCREENSHOTS')

ROOT = Path(__file__).resolve().parents[3]
WORDS = ['sun','sunny','rain','rainy','cloud','cloudy','snow','snowy','wind','windy','fog','foggy','mist','misty','storm','stormy','thunder','lightning','rainbow','shower','ice','frost','hot','cold','warm','cool','fine','clear','wet','dry','humid','weather','frosty','chilly']
STAGES = [3 if n == 34 else 2 if n >= 22 else 1 if n >= 11 else 0 for n in range(35)]

@contextmanager
def server():
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self,*args,**kwargs):
            super().__init__(*args,directory=str(ROOT),**kwargs)
        def log_message(self,*args): pass
    s=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    t=Thread(target=s.serve_forever,daemon=True);t.start()
    try: yield s.server_address[1]
    finally: s.shutdown();s.server_close();t.join()

with server() as port,sync_playwright() as p:
    from shutil import which
    chrome=next((which(n) for n in ('google-chrome','google-chrome-stable','chromium','chromium-browser') if which(n)),None)
    browser=p.chromium.launch(headless=True,executable_path=chrome,args=['--no-sandbox']) if chrome else p.chromium.launch(headless=True)
    ctx=browser.new_context(viewport={'width':1040,'height':650})
    ctx.add_init_script("""window.__mistfangAnswers=['banana','sun','sunny','rain','rainy','cloud','cloudy','snow','snowy','wind','windy','fog','foggy','mist','misty','storm','stormy','thunder','lightning','rainbow','shower','ice','frost','hot','cold','warm','cool','fine','clear','wet','dry','humid','weather','frosty','chilly'];
window.SpeechRecognition=class {
 start(){
   const value=window.__mistfangAnswers.shift();
   queueMicrotask(()=>{this.onresult?.({resultIndex:0,results:[[{transcript:value}]]});this.onend?.();});
 }
 abort(){this.onend?.();}
};
""")
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{port}/prototype/common-engine-v2-audiofree/mistfang/index.html')
    page.wait_for_function("() => document.getElementById('graphic').naturalWidth===1560")
    def verify(stage):
        page.wait_for_function("""(s) => {
          const img = document.querySelector('#graphic');
          return img.dataset.stage === String(s) && img.currentSrc.endsWith('mistfang_stage_'+s+'.png') &&
            img.complete && img.naturalWidth === 1560 && img.naturalHeight === 720;
        }""",arg=stage)
        graphic_rect = page.locator('#graphic').bounding_box()
        dialogue_rect = page.locator('#dialogue').bounding_box()
        assert dialogue_rect['y'] >= graphic_rect['y'] + graphic_rect['height'] * (612/720) - 1
        assert page.locator('#stage').inner_text().endswith(f'{stage+1} / 4')
    def capture(name):
        if SCREENSHOTS:
            target = Path(SCREENSHOTS)
            target.mkdir(parents=True, exist_ok=True)
            page.locator('#battle').screenshot(path=target / (name + '.png'))
    verify(0)
    assert page.locator('#continue-s008').is_hidden()
    capture('stage-1')
    page.get_by_role('button',name='英単語を話す').click()
    page.wait_for_function("() => JSON.parse(document.querySelector('#debug').textContent).type==='rejected'")
    verify(0)
    for i,word in enumerate(WORDS):
        page.get_by_role('button',name='英単語を話す').click()
        page.wait_for_function("(n) => {const d=document.querySelector('#debug').textContent;try{return JSON.parse(d).index===n}catch{return false}}",arg=i+1)
        verify(STAGES[i+1])
        if i+1 in (11,22,34):
            capture(f'stage-{STAGES[i+1]+1}')
    page.wait_for_function("() => JSON.parse(document.querySelector('#debug').textContent).ending==='end'")
    assert '霧が晴れました' in page.locator('#message').inner_text()
    page.set_viewport_size({'width':390,'height':844})
    verify(3)
    capture('stage-4-mobile')
    assert page.get_by_role('button',name='英単語を話す').is_disabled()
    assert not errors,errors
    assert page.locator('#graphic').evaluate("(img)=>img.getAttribute('src')").endswith('mistfang_stage_3.png')
    print('MISTFANG BROWSER PASS: 34 correct + 1 incorrect, all four 1560x720 graphics, complete')
    page.locator('#continue-s008').click()
    page.wait_for_url('**/unified.html?story=S008')
    page.wait_for_function("() => document.querySelector('#backdrop').getAttribute('aria-label') === 'images/008/s008_g01.png'")
    assert 'Pico' in page.locator('#text').inner_text()
    assert not errors, errors
    print('MISTFANG → S008: completion link opens the shared player and S008 opening')
    browser.close()
