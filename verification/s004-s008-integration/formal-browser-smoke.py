from pathlib import Path
import http.server
import threading
from playwright.sync_api import sync_playwright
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
        browser.close()
    server.shutdown()
