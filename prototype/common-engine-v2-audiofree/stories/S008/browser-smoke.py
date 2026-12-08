"""Run S008 in the actual shared player with deterministic SpeechRecognition."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[4]
PACK = json.loads(Path(__file__).with_name('story.json').read_text())
EVIDENCE = os.environ.get('S008_SCREENSHOTS')
PLAYER = '/prototype/common-engine-v2-audiofree/unified.html'
SAVE = 'quest.v2.test.S008'


@contextmanager
def server():
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *_args):
            pass

    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=ROOT)) as http:
        worker = Thread(target=http.serve_forever, daemon=True)
        worker.start()
        try:
            yield f'http://127.0.0.1:{http.server_port}'
        finally:
            http.shutdown()
            worker.join()


def capture(page, name):
    if EVIDENCE:
        folder = Path(EVIDENCE)
        folder.mkdir(parents=True, exist_ok=True)
        page.locator('.game').screenshot(path=folder / f'{name}.png')


def verify_frame(page, reference_height):
    stage = page.locator('#backdrop').bounding_box()
    dialogue = page.locator('#dialogue').bounding_box()
    assert abs(stage['height'] - stage['width'] * 720 / 1560) <= 1.5, stage
    assert abs(dialogue['height'] - stage['width'] * reference_height / 1560) <= 1, dialogue
    assert abs(dialogue['y'] + dialogue['height'] - stage['y'] - stage['height']) <= 1


def wait_event(page, kind, previous):
    return page.wait_for_function("""([kind, previous]) => {
        const events = document.querySelector('#log').textContent.trim().split('\\n')
          .filter(Boolean).map(JSON.parse);
        return events.slice(previous).find(event => event.type === kind || event.error);
    }""", arg=[kind, previous]).json_value()


def main(browser, base):
    page = browser.new_page(viewport={'width': 1200, 'height': 750})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""window.SpeechRecognition = class {
        start() {
          const transcript = window.qaTranscript;
          queueMicrotask(() => {
            this.onresult?.({resultIndex: 0, results: [[{transcript}]]});
            this.onend?.();
          });
        }
        abort() { this.onend?.(); }
    };""")
    page.goto(base + PLAYER + '?story=S007')
    page.wait_for_function("() => localStorage.getItem('quest.v2.test.S007')")
    original_save = page.evaluate("localStorage.getItem('quest.v2.test.S007')")

    page.goto(base + PLAYER + '?story=S008')
    expect(page.locator('#story-select')).to_have_value('S008')
    expected = [(scene, step) for scene in PACK['sceneOrder'] for step in PACK['scenes'][scene]['steps']
                if step['type'] in ('scene', 'line', 'challenge', 'end')]
    seen, expected_assets, actual_assets = set(), [], []
    events, next_count, questions, lines = 0, 0, 0, 0
    asset = None
    resumed_mid_story = False
    for scene, step in expected:
        kind = step['type']
        if kind == 'scene':
            asset = step['asset']
            expected_assets.append(asset)
            continue
        event = wait_event(page, kind, events)
        assert event.get('type') == kind, event
        expect(page.locator('#status')).to_contain_text(scene)
        if kind == 'end':
            expect(page.locator('#text')).to_have_text('このStoryをクリアしました。')
            break
        backdrop = page.locator('#backdrop')
        expect(backdrop).to_have_attribute('aria-label', asset)
        if not actual_assets or actual_assets[-1] != asset:
            actual_assets.append(asset)
        if asset not in seen:
            dimensions = backdrop.evaluate("""async element => {
                const image = new Image();
                image.src = getComputedStyle(element).backgroundImage.slice(5, -2);
                await image.decode();
                return [image.naturalWidth, image.naturalHeight];
            }""")
            assert dimensions == [1560, 720], (asset, dimensions)
            verify_frame(page, 108)
            capture(page, Path(asset).stem)
            seen.add(asset)
        if kind == 'line':
            lines += 1
            expect(page.locator('#text')).to_contain_text(step['text'])
            frame_checks = {
                ('scene09', 'I am hungry.'): '08',
                ('scene09', 'Can you cook for me?'): '08',
                ('scene09', 'I can help you.'): '08',
                ('scene09', 'Here you are.'): '09',
                ('scene14', 'I love these pictures!'): '16',
                ('scene15', 'Here is a very big rice ball.'): '16',
            }
            graphic = frame_checks.get((scene, step['text']))
            if graphic:
                expect(backdrop).to_have_attribute('aria-label', f'images/008/s008_g{graphic}.png')
                capture(page, f'{scene}-line-{lines}-g{graphic}')
            events += 1
            if scene == 'scene10' and not resumed_mid_story:
                checkpoint = page.evaluate('key => JSON.parse(localStorage.getItem(key))', SAVE)
                assert checkpoint['scene'] == scene
                next_line = PACK['scenes'][scene]['steps'][checkpoint['index']]
                assert next_line['type'] == 'line' and next_line['text'] != step['text']
                capture(page, 's008-scene10-before-reload')
                page.reload()
                expect(page.locator('#text')).to_contain_text(next_line['text'])
                expect(page.locator('#backdrop')).to_have_attribute('aria-label', asset)
                assert page.evaluate('key => JSON.parse(localStorage.getItem(key)).index', SAVE) == checkpoint['index'] + 1
                capture(page, 's008-scene10-resumed')
                events = 0
                resumed_mid_story = True
                print('S008 SAVE: restored the next line and backdrop after reload in scene10')
            else:
                page.get_by_role('button', name='次へ', exact=True).click()
                next_count += 1
            continue

        questions += 1
        challenge = PACK['challenges'][event['id']]
        expect(page.locator('#text')).to_have_text(challenge['goalJa'])
        assert event['view']['supportStage'] == 0, event
        events += 1
        if questions == 1:
            for stage in (1, 2, 3, 3):
                page.get_by_role('button', name='ピコサポート', exact=True).click()
                assert wait_event(page, 'hint', events)['view']['supportStage'] == stage
                events += 1
            for viewport_width in (320, 390, 768, 1200):
                page.set_viewport_size({'width': viewport_width, 'height': 750})
                verify_frame(page, 140)
                capture(page, f'q01-support-{viewport_width}')
            for transcript, decision in [('Where is the hotel?', 'rejected'), ('banana', 'unknown')]:
                page.evaluate('text => window.qaTranscript = text', transcript)
                page.get_by_role('button', name='話す', exact=True).click()
                assert wait_event(page, decision, events)['type'] == decision
                events += 1
        answer = challenge['modelEn']
        if event['id'] == 'S008_Q05':
            expect(backdrop).to_have_attribute('aria-label', 'images/008/s008_g10.png')
            for stage in (1, 2, 3, 3):
                page.get_by_role('button', name='ピコサポート', exact=True).click()
                assert wait_event(page, 'hint', events)['view']['supportStage'] == stage
                events += 1
            for transcript, decision in [('Can you cook for me?', 'rejected'), ('The dish is good.', 'unknown'), ('Is the chair excellent?', 'unknown')]:
                page.evaluate('text => window.qaTranscript = text', transcript)
                page.get_by_role('button', name='話す', exact=True).click()
                assert wait_event(page, decision, events)['type'] == decision
                events += 1
            answer = 'Is an dish excellent?'
            capture(page, 'scene09-q05-g10')
        elif event['id'] == 'S008_Q09':
            expect(backdrop).to_have_attribute('aria-label', 'images/008/s008_g17.png')
            capture(page, 'scene15-q09-g17')
        page.evaluate('text => window.qaTranscript = text', answer)
        page.get_by_role('button', name='話す', exact=True).click()
        assert wait_event(page, 'accepted', events)['type'] == 'accepted'
        events += 1

    assert (lines, next_count, questions, len(seen)) == (106, 105, 10, 19)
    assert resumed_mid_story
    assert actual_assets == expected_assets, (actual_assets, expected_assets)
    assert page.evaluate("localStorage.getItem('quest.v2.test.S007')") == original_save
    expect(page.locator('#text')).to_have_text('このStoryをクリアしました。')
    page.locator('#restart').click()
    expect(page.locator('#backdrop')).to_have_attribute('aria-label', expected_assets[0])
    checkpoint = page.evaluate('key => JSON.parse(localStorage.getItem(key))', SAVE)
    page.reload()
    second_line = PACK['scenes']['scene01']['steps'][2]['text']
    expect(page.locator('#text')).to_contain_text(second_line)
    expect(page.locator('#backdrop')).to_have_attribute('aria-label', expected_assets[0])
    assert page.evaluate('key => JSON.parse(localStorage.getItem(key))', SAVE) != checkpoint
    old_q05_save = {'schemaVersion': 1, 'storyId': 'S008', 'scene': 'scene09',
                    'index': 4, 'status': 'READY', 'flags': {}}
    page.evaluate('([key, data]) => localStorage.setItem(key, JSON.stringify(data))', [SAVE, old_q05_save])
    page.reload()
    expect(page.locator('#text')).to_contain_text('I can help you.')
    expect(page.locator('#backdrop')).to_have_attribute('aria-label', 'images/008/s008_g08.png')
    page.get_by_role('button', name='次へ', exact=True).click()
    expect(page.locator('#text')).to_contain_text('Here you are.')
    expect(page.locator('#backdrop')).to_have_attribute('aria-label', 'images/008/s008_g09.png')
    page.get_by_role('button', name='次へ', exact=True).click()
    expect(page.locator('#text')).to_have_text('この料理はおいしいですか？')
    expect(page.locator('#backdrop')).to_have_attribute('aria-label', 'images/008/s008_g10.png')
    print('S008 SAVE: old Q5 checkpoint resumes and reaches the new Q5 with G10')
    assert not errors, errors
    print('S008 Chromium: 16 scenes, 106 lines, 19 PNGs, flashback/restoration, 10 ACCEPT, REJECT, UNKNOWN, Pico 1/2/3/3, 108/140 layout, save reload and S007 save isolation')


def rescue(browser, base):
    narrative = [step for scene in PACK['sceneOrder'] for step in PACK['scenes'][scene]['steps']
                 if step['type'] in ('line', 'challenge', 'end')]
    for reload_after_first in (True, False):
        page = browser.new_page()
        page.add_init_script("""window.SpeechRecognition = class {
            start() {queueMicrotask(() => {
                this.onresult?.({results: [[{transcript: 'banana'}]]});
                this.onend?.();
            });}
            abort() {}
        };""")
        page.goto(base + PLAYER + '?story=S008')
        button = lambda name: page.get_by_role('button', name=name, exact=True)
        skipped = 0
        for i, step in enumerate(narrative):
            if step['type'] == 'line':
                expect(page.locator('#text')).to_contain_text(step['text'])
                button('次へ').click()
            elif step['type'] == 'challenge':
                question = PACK['challenges'][step['id']]
                expect(page.locator('#text')).to_have_text(question['goalJa'])
                expect(page.locator('#support')).to_be_empty()
                if skipped == 1:
                    button('話す').click()
                    expect(page.locator('#support')).to_contain_text('banana')
                if skipped == 2:
                    for hint in question['hints']:
                        button('ピコサポート').click()
                        expect(page.locator('#support')).to_have_text('ピコ：' + hint)
                button('冒険に戻る').click()
                expect(page.locator('#text')).to_contain_text(narrative[i+1]['text'])
                skipped += 1
                if reload_after_first:
                    page.reload()
                    expect(page.locator('#text')).to_contain_text(narrative[i+2]['text'])
                    break
            else:
                expect(page.locator('#text')).to_have_text('このStoryをクリアしました。')
        if not reload_after_first:
            event_types = [json.loads(line)['type'] for line in page.locator('#log').text_content().splitlines()]
            assert skipped == event_types.count('question-skipped') == 10, (skipped, event_types)
            assert 'accepted' not in event_types
        else:
            assert skipped == 1
        page.close()
    print('S008 RESCUE PASS: no speech, wrong speech, support 3, reload and all ten skips')


if __name__ == '__main__':
    with server() as base, sync_playwright() as playwright:
        chrome = which('google-chrome') or which('chromium')
        browser = playwright.chromium.launch(executable_path=chrome, args=['--no-sandbox'])
        try:
            main(browser, base)
            rescue(browser, base)
        finally:
            browser.close()
