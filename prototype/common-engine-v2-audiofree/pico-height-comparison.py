"""Compare actual Chromium geometry and screenshots, using identical story data per scene."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from shutil import which
from subprocess import check_output
from threading import Thread

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CLIENT = HERE.relative_to(ROOT).as_posix()
VERSIONS = {
    'certified': 'c8ec26ecdc9a91961b2d9c7077a44928ad701299',
    'pr63': '91f6a9ceb5d797806c609ccf43d8039cfaa14878',
    'before': 'f3dd742182c22ebbdf9f6a51d9fc4cb776752de3',
    'after': None,
}
ASSETS = {
    'unified.html': 'text/html; charset=utf-8', 'unified.css': 'text/css',
    'unified.js': 'application/javascript', 'quest-v2.browser.js': 'application/javascript',
}
HEIGHTS = {'dialogue': 108, 'ready': 108, 'listening': 108, 'feedback': 140,
           'support1': 140, 'support2': 140, 'support3': 140, 'listening-support3': 140}


def measure(page, state, story, version, width, out):
    rects = page.evaluate("""() => {
      const g=document.querySelector('.game');
      const stage=g.getBoundingClientRect();
      return Object.fromEntries(['#dialogue','#text','#support','#actions'].map(selector=>{
        const r=document.querySelector(selector).getBoundingClientRect();
        return [selector,[r.x-stage.x,r.y-stage.y,r.width,r.height]];
      }).concat([['stageWidth',g.clientWidth]]));
    }""")
    scaled = rects['#dialogue'][3] * 1560 / rects['stageWidth']
    assert abs(scaled - HEIGHTS[state]) <= 0.25, (version, story, width, state, scaled)
    if width == 390:
        page.locator('.game').screenshot(path=out / f'{story}-{state}-{version}.png')
    return {'referenceHeight': scaled, **rects}


def record(browser, url, story, version, files, width, out):
    page = browser.new_page(viewport={'width': width, 'height': 844})
    def responder(payload, mime):
        def serve(route):
            route.fulfill(body=payload, content_type=mime)
        return serve

    if files:
        for filename, content in files.items():
            page.route(f'**/{CLIENT}/{filename}*', responder(content, ASSETS[filename]))
    page.add_init_script('window.SpeechRecognition=class{start(){window.rec=this} abort(){}}')
    page.goto(url + '?story=' + story)
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    talk = button('発話する' if version == 'before' else '話す')
    button('次へ').wait_for()
    states = {'dialogue': measure(page, 'dialogue', story, version, width, out)}
    for _ in range(160):
        if talk.count():
            break
        button('次へ').click()
    else:
        raise AssertionError((story, version, 'challenge not reached'))
    goal = page.locator('#text').inner_text()

    def checkpoint(state):
        expect(page.locator('#text')).to_have_text(goal)
        if version == 'after':
            expect(page.locator('#actions button')).to_have_text(['話す', 'ピコサポート'])
            if state.startswith('listening'):
                expect(talk).to_be_disabled()
            else:
                expect(talk).to_be_enabled()
        states[state] = measure(page, state, story, version, width, out)

    checkpoint('ready')
    talk.click()
    expect(page.locator('#support')).to_contain_text('聞き取り中')
    checkpoint('listening')
    page.evaluate("rec.onresult({results:[[{transcript:'xyzzy'}]]});rec.onend?.()")
    expect(page.locator('#support')).to_contain_text('xyzzy と聞こえたよ')
    checkpoint('feedback')
    for level in range(1, 4):
        button('ピコサポート').click()
        expect(page.locator('#support')).to_contain_text('ピコ：')
        checkpoint(f'support{level}')
    talk.click()
    expect(page.locator('#support')).to_contain_text('聞き取り中')
    checkpoint('listening-support3')
    page.close()
    return states


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def main():
    out = Path(os.environ['PICO_HEIGHT_EVIDENCE'])
    out.mkdir(parents=True, exist_ok=True)
    payloads = {version: {name: check_output(['git', 'show', f'{sha}:{CLIENT}/{name}'], cwd=ROOT)
                          for name in ASSETS}
                for version, sha in VERSIONS.items() if sha}
    report = {}
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=ROOT)) as server, sync_playwright() as p:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            browser = p.chromium.launch(executable_path=which('google-chrome') or which('chromium'), args=['--no-sandbox'])
            url = f'http://127.0.0.1:{server.server_port}/{CLIENT}/unified.html'
            for story in ('S005', 'S006', 'S007', 'S008'):
                for width in (390, 1200):
                    rows = {v: record(browser, url, story, v, payloads.get(v), width, out)
                            for v in VERSIONS if story != 'S008' or v != 'certified'}
                    for version, states in rows.items():
                        for state, geometry in states.items():
                            for selector in ('#dialogue', '#text', '#support', '#actions'):
                                assert geometry[selector] == rows['after'][state][selector], (story, width, version, state, selector)
                    report[f'{story}-{width}'] = rows
            browser.close()
        finally:
            server.shutdown()
            worker.join()
    (out / 'dialogue-geometry.json').write_text(json.dumps(report, indent=2) + '\n')
    print('PICO_HEIGHT_COMPARISON_PASS: S005–S008; 390/1200px; before/after/reference heights and row positions match')


if __name__ == '__main__':
    main()
