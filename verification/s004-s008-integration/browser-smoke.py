from pathlib import Path
import threading, http.server, socketserver, time, os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(ROOT),**kwargs)
    def log_message(self,*args): pass
with socketserver.TCPServer(("127.0.0.1",0),Handler) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=os.environ.get("QUEST_TEST_URL") or f"http://127.0.0.1:{server.server_address[1]}/verification/s004-s008-integration/index.html"
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="chrome",headless=True)
        page=browser.new_page(viewport={"width":390,"height":844})
        errors=[]
        voice_responses=[]
        page.on("response", lambda response: voice_responses.append(response.url) if (200 <= response.status < 300 and "/audio/voice/" in response.url and "_st004_" in response.url) else None)
        page.on("pageerror",lambda e: errors.append(str(e)))
        response=page.goto(url,wait_until="load",timeout=30000)
        print('PAGE_DIAG', 'status',response.status if response else None,'url',page.url,'title',page.title(),'body',page.locator('body').inner_text()[:900],flush=True)
        if page.get_by_text('Open the page',exact=True).count():
            page.get_by_text('Open the page',exact=True).first.click()
            page.wait_for_load_state('load')
            print('AFTER_INTERSTITIAL',page.url,page.locator('body').inner_text()[:400],flush=True)
        button=page.get_by_role("button",name="冒険を開始")
        button.wait_for(timeout=12000)
        assert button.is_visible()
        button.click()
        page.wait_for_timeout(1000)
        status=page.locator("#integration-status").inner_text()
        assert "起動エラー" not in status, f"{status}; errors={errors}"
        assert "JavaScriptエラー" not in status, f"{status}; errors={errors}"
        assert page.locator("#integration-launcher").is_visible(), "Expected initial scene-loading indicator"
        page.wait_for_timeout(6500)
        assert page.locator("#integration-launcher").evaluate("(e)=>getComputedStyle(e).display")=="none",status
        assert not errors, str(errors)
        assert page.locator("#dialogue-box").is_visible(), "Dialogue did not appear after initial sequence"
        # Visual assertion: the starfield opening layer must be absent.
        opening=page.locator("#opening-layer")
        assert opening.evaluate("(el)=>getComputedStyle(el).display")=="none", "Opaque starfield covers game scene"
        background=page.locator("#background")
        bg=background.evaluate("(el)=>getComputedStyle(el).backgroundImage")
        assert 's004_ethnic_bazaar_overview_illustrated.png' in bg, f"Expected bazaar graphic behind dialogue, got {bg}"
        hit=page.locator("#controls button").first.evaluate("(el)=>{const r=el.getBoundingClientRect(); const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return top===el||el.contains(top)}")
        assert hit, "Dialogue controls blocked by another visual layer"
        print("VISUAL_DIAG",bg,"opening_hidden",True,"click_target",hit,flush=True)
        # Original voiced dialogue intentionally shows no English until Pico reveals it.
        # A downloaded voice response is evidence of the voice path; it is not an
        # assertion that speakers or a physical iPhone played audible sound.
        def reveal_original_dialogue():
            page.get_by_role("button", name="ピコサポート", exact=True).click(timeout=8000)
            page.get_by_role("button", name="英文を見る", exact=True).click(timeout=8000)
            message = page.locator("#message").inner_text().strip()
            assert message, "Original English did not appear after Pico Support"
            return message
        message = reveal_original_dialogue()
        page.get_by_role("button",name="もう一度聞く",exact=True).wait_for(timeout=8000)
        next_btn=page.get_by_role("button",name="つぎへ",exact=True)
        next_btn.click(timeout=15000)
        new_message = reveal_original_dialogue()
        assert new_message != message, f"Next did not advance dialogue: {message!r}, {new_message!r}"
        assert voice_responses, "No successful original st004 voice request was observed"
        assert not errors, str(errors)
        print("S004 original voice request, Pico reveal and NEXT PASS", voice_responses[0], repr(message), repr(new_message), flush=True)
        browser.close()
    server.shutdown()
