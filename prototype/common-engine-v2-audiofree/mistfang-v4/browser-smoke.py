"""Chromium checks for the Mistfang entry point, using mocked recognition."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ENTRY = HERE.relative_to(ROOT).as_posix() + '/index.html'
STORY = json.loads((HERE / 'story.json').read_text())
SCREENSHOTS = Path(os.environ.get('MISTFANG_SCREENSHOTS', '/tmp/mistfang-evidence'))
S008 = ('https://rawcdn.githack.com/kwgkw452-collab/Quest/'
        'c264d7e9b49c2e1ac21c300ba4b9f40021502bec/'
        'prototype/common-engine-v2-audiofree/unified.html?story=S008')
MOCK = """
window.SpeechRecognition = class {
  start() {
    window.deliverSpeech = (text) => {
      if (text) this.onresult?.({resultIndex:0,results:[[{transcript:text}]]});
      this.onend?.();
    };
  }
  abort() {}
};
"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def dimensions(page, tag):
    result = page.locator('.game').evaluate("""g => {
      const dialogue = g.querySelector('#dialogue');
      const rect = dialogue.getBoundingClientRect();
      const backdrop = g.querySelector('#backdrop');
      const text = dialogue.querySelector('#text'), actions = dialogue.querySelector('#actions');
      return {height:rect.height, reference:rect.height*1560/g.clientWidth,
        twoRows:getComputedStyle(dialogue).gridTemplateRows.split(' ').length === 2,
        textFits:text.scrollHeight <= text.clientHeight+1, buttonsFit:actions.scrollWidth <= actions.clientWidth+1,
        gap:backdrop.getBoundingClientRect().bottom-rect.top, fit:getComputedStyle(backdrop).backgroundSize};
    }""")
    assert abs(result['reference'] - 108) < 0.15, result
    assert result['twoRows'] and result['textFits'] and result['buttonsFit'], result
    assert abs(result['gap']) < 0.1 and result['fit'] == 'contain', result
    print(tag, result)
    page.locator('.game').screenshot(path=SCREENSHOTS / (tag + '.png'))


def stage(page, number):
    backdrop = page.locator('#backdrop')
    expect(backdrop).to_have_attribute('aria-label', f'Mistfang {number}')
    size = backdrop.evaluate("""async e => {
      const img = new Image();
      img.src = getComputedStyle(e).backgroundImage.slice(5,-2);
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }""")
    assert size == [1560, 720], size


def intro_to_battle(page):
    for step in STORY['scenes']['intro']['steps']:
        if step['type'] == 'line':
            expect(page.locator('#text')).to_have_text(step['speaker'] + '：' + step['text'])
            button(page, '次へ').click()
    expect(page.locator('#status')).to_have_text('0/3')


def begin_speech(page):
    page.evaluate('delete window.deliverSpeech')
    button(page, '英単語を話す').click()
    page.wait_for_function("typeof window.deliverSpeech === 'function'")


def say(page, word, match):
    begin_speech(page)
    page.evaluate('word => window.deliverSpeech(word)', word)
    expect(page.locator('#status')).to_contain_text(match)


def verify(browser, url):
    SCREENSHOTS.mkdir(parents=True, exist_ok=True)
    for width, height in ((390, 844), (844, 390), (1586, 900)):
        page = browser.new_page(viewport={'width': width, 'height': height})
        page.goto(url)
        button(page, '次へ').wait_for()
        expect(page.locator('#backdrop')).to_have_attribute('aria-label', 'Morning Garden')
        assert page.locator('#backdrop').evaluate("""async e => {
          const i=new Image();i.src=getComputedStyle(e).backgroundImage.slice(5,-2);
          await i.decode();return i.naturalWidth>0;
        }""")
        dimensions(page, f'{width}-morning')
        button(page, '次へ').click()
        expect(page.locator('#text')).to_contain_text('fog is thick')
        page.reload()
        expect(page.locator('#text')).to_contain_text('fog is thick')
        dimensions(page, f'{width}-story-resume')
        for _ in range(11):
            button(page, '次へ').click()
        stage(page, 1)
        dimensions(page, f'{width}-battle')
        page.close()

    context = browser.new_context(viewport={'width': 1100, 'height': 720})
    context.add_init_script(MOCK)
    one, two = context.new_page(), context.new_page()
    errors = []
    for page in (one, two):
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url)
    intro_to_battle(one)
    stage(two, 1)
    say(one, None, '聞き取れません')
    say(one, 'banana', '天気を表す英単語')
    stage(one, 1)
    for page in (one, two):
        begin_speech(page)
    # Resolve both attempts before allowing either UI to block on the other's update.
    one.evaluate("window.deliverSpeech('snow')")
    two.evaluate("window.deliverSpeech('snow')")
    for page in (one, two):
        stage(page, 2)
    one.reload()
    stage(one, 2)
    say(one, 'snow', '別の天気')
    stage(one, 2)
    one.locator('.game').screenshot(path=SCREENSHOTS / 'stage-2.png')

    say(two, 'wind', '2/3')
    one.reload()
    stage(one, 3)
    one.locator('.game').screenshot(path=SCREENSHOTS / 'stage-3.png')
    for page in (one, two):
        begin_speech(page)
    one.evaluate("window.deliverSpeech('fog')")
    two.evaluate("window.deliverSpeech('sunny')")
    for page in (one, two):
        stage(page, 4)
        expect(page.locator('#text')).to_have_text('Mistfang：Very good! You may pass. Good luck!')
    one.reload()
    stage(one, 4)
    one.locator('.game').screenshot(path=SCREENSHOTS / 'stage-4.png')
    button(one, '次へ').click()
    expect(two.locator('#text')).to_have_text('Pico：Thank you, Mistfang!')
    one.reload()
    expect(one.locator('#text')).to_have_text('Pico：Thank you, Mistfang!')
    one.route(S008, lambda route: route.fulfill(body='<title>S008 destination probe</title>', content_type='text/html'))
    button(one, 'Long River Villageへ').click()
    one.wait_for_url(S008)
    one.go_back()
    stage(one, 4)
    expect(one.locator('#text')).to_have_text('Pico：Thank you, Mistfang!')
    assert not errors, errors
    print('PASS: intro and 1/2/3-word reload, competing tabs, duplicate, wrong word, no speech, all four graphics, ending and pinned S008 navigation')
    context.close()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=ROOT)) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        chrome = which('google-chrome') or which('chromium')
        browser = p.chromium.launch(executable_path=chrome, args=['--no-sandbox'])
        try:
            verify(browser, f'http://127.0.0.1:{server.server_port}/{ENTRY}')
        finally:
            browser.close()
