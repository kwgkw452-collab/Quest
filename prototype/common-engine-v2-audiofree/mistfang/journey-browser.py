"""Play the formal chapter route in Chromium using deterministic microphone results."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ENGINE = HERE.parent
PLAYER = ENGINE.relative_to(ROOT).as_posix() + '/journey.html'
STORY = json.loads((ENGINE / 'stories/S007/story.json').read_text())
WORDS = re.findall(r"'([a-z]+)'", re.search(r'const words = \[(.*?)\]', (HERE / 'stage-browser.js').read_text()).group(1))
OUT = os.environ.get('MISTFANG_SCREENSHOTS')


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def verify(page, base):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""window.SpeechRecognition = class {
      start() {const answer = window.qaAnswer;
        queueMicrotask(() => {this.onresult?.({results:[[{transcript:answer}]]});this.onend?.();});
      }
      abort() {this.onend?.();}
    };""")
    button = lambda name: page.get_by_role('button', name=name, exact=True)

    def capture(name):
        if OUT:
            out = Path(OUT)
            out.mkdir(parents=True, exist_ok=True)
            page.locator('.game').screenshot(path=out / ('journey-' + name + '.png'))

    page.goto(f'{base}/{PLAYER}?story=S007')
    turns = [step for name in STORY['sceneOrder'] for step in STORY['scenes'][name]['steps']
             if step['type'] in ('line', 'challenge')]
    for step in turns:
        if step['type'] == 'line':
            expect(page.locator('#text')).to_contain_text(step['text'])
            button('次へ').click()
        else:
            question = STORY['challenges'][step['id']]
            expect(page.locator('#text')).to_have_text(question['goalJa'])
            page.evaluate('answer => window.qaAnswer = answer', question['modelEn'])
            button('話す').click()

    button('村へ向かう').click()
    page.wait_for_url('**/mistfang/battle.html')
    expect(page.locator('#text')).to_contain_text('I can’t see the road.')
    expect(page.locator('#support')).to_contain_text('道が見えないよ')
    stage_width = page.locator('.game').evaluate('(stage) => stage.clientWidth')
    dialogue_height = page.locator('#dialogue').bounding_box()['height']
    assert abs(dialogue_height * 1560 / stage_width - 108) < 0.25
    capture('encounter')
    for _ in range(3):
        button('次へ').click()
    button('挑戦する').click()
    expect(page.locator('#text')).to_contain_text('1 / 34')

    def submit(word):
        page.evaluate('word => window.qaAnswer = word', word)
        button('話す').click()

    submit('banana')
    expect(page.locator('#support')).to_contain_text('もう一度言ってみよう')
    expect(page.locator('#text')).to_contain_text('1 / 34')
    assert len(WORDS) == 34
    for index, word in enumerate(WORDS, 1):
        submit(word)
        if index < 34:
            expect(page.locator('#text')).to_contain_text(f'{index + 1} / 34')
        stage = 3 if index == 34 else 2 if index >= 22 else 1 if index >= 11 else 0
        expect(page.locator('#graphic')).to_have_attribute('data-stage', str(stage))
        if index in (11, 22, 34):
            page.wait_for_function("() => document.querySelector('#graphic').naturalWidth === 1560")
            capture('stage-' + str(stage + 1))
        if index in (11, 22):
            page.reload()
            expect(page.locator('#text')).to_contain_text(f'{index + 1} / 34')
    expect(page.locator('#text')).to_contain_text('The mist is gone!')
    expect(button('ロングリバー村へ進む')).to_be_hidden()
    button('次へ').click()
    expect(page.locator('#text')).to_contain_text('Thank you, my friends.')
    button('次へ').click()
    expect(page.locator('#text')).to_contain_text('Look at the sign.')
    capture('sign')
    page.set_viewport_size({'width': 390, 'height': 844})
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    capture('sign-mobile')
    button('ロングリバー村へ進む').click()
    page.wait_for_url('**/journey.html?story=S008')
    expect(page.locator('#backdrop')).to_have_attribute('aria-label', 'images/008/s008_g01.png')
    expect(page.locator('#text')).to_contain_text('Long River Village')
    capture('s008-arrival')
    assert not errors, errors
    print('MISTFANG JOURNEY PASS: S007 full route → introduction → 34 words and saves → four stages → ending → S008')


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=ROOT)) as server, sync_playwright() as playwright:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            chrome = which('google-chrome') or which('chromium')
            browser = playwright.chromium.launch(executable_path=chrome, args=['--no-sandbox'])
            verify(browser.new_page(viewport={'width': 1040, 'height': 650}), f'http://127.0.0.1:{server.server_port}')
            browser.close()
        finally:
            server.shutdown()
            worker.join()
