"""Mistfang 34-word, four-stage isolated Chromium smoke test with mock SpeechRecognition."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from contextlib import contextmanager
import json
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
    ctx.add_init_script("""window.SpeechRecognition=class {
      start(){
        const value=window.qaAnswer;
        const deliver = () => {this.onresult?.({resultIndex:0,results:[[{transcript:value}]]});this.onend?.();};
        if (window.qaHoldAnswer) window.qaDeliver = deliver;
        else queueMicrotask(deliver);
      }
      abort(){this.onend?.();}
    };""")
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    battle_url = f'http://127.0.0.1:{port}/prototype/common-engine-v2-audiofree/mistfang/index.html'
    save_key = 'quest.v2.mistfang.progress.v2'
    other_saves = {
        'quest.v2.test.S007': 'S007 save sentinel',
        'eigo-de-quest:save:v2': '{"progress":{"currentStoryId":"S007"}}',
    }
    page.goto(battle_url)
    for key, value in other_saves.items():
        page.evaluate("([key,value]) => localStorage.setItem(key,value)", [key, value])

    def verify(stage, tab=page):
        tab.wait_for_function("""(s) => {
          const img = document.querySelector('#graphic');
          return img.dataset.stage === String(s) && img.currentSrc.endsWith('mistfang_stage_'+s+'.png') &&
            img.complete && img.naturalWidth === 1560 && img.naturalHeight === 720;
        }""",arg=stage)
        graphic_rect = tab.locator('#graphic').bounding_box()
        dialogue_rect = tab.locator('#dialogue').bounding_box()
        assert dialogue_rect['y'] >= graphic_rect['y'] + graphic_rect['height'] * (612/720) - 1
        assert tab.locator('#stage').inner_text().endswith(f'{stage+1} / 4')
    def capture(name):
        if SCREENSHOTS:
            target = Path(SCREENSHOTS)
            target.mkdir(parents=True, exist_ok=True)
            page.locator('#battle').screenshot(path=target / (name + '.png'))
    def raw_save():
        return page.evaluate('key => localStorage.getItem(key)', save_key)

    def verify_progress(count, tab=page):
        tab.wait_for_function("""count => {
            const raw = document.querySelector('#debug').textContent;
            return raw && JSON.parse(raw).index === count;
        }""", arg=count)
        verify(STAGES[count], tab)
        assert tab.locator('#continue-s008').is_visible() == (count == len(WORDS))
        assert tab.locator('#speak').is_disabled() == (count == len(WORDS))

    def try_word(word, kind, count):
        page.evaluate('word => window.qaAnswer = word', word)
        page.locator('#speak').click()
        page.wait_for_function("""([kind, count]) => {
            const state = JSON.parse(document.querySelector('#debug').textContent);
            return state.type === kind && state.index === count;
        }""", arg=[kind, count])
        verify_progress(count)

    def assert_saved(count):
        saved = json.loads(raw_save())
        assert saved.pop('generation')
        assert saved == {
            'version': 2, 'correctWords': WORDS[:count],
            'stage': STAGES[count], 'purified': count == len(WORDS),
        }

    def reload_and_revisit(count):
        stored = raw_save()
        page.reload()
        verify_progress(count)
        assert raw_save() == stored
        page.goto('about:blank')
        page.goto(battle_url)
        verify_progress(count)
        assert raw_save() == stored

    reload_and_revisit(0)
    assert_saved(0)
    initial_save = raw_save()
    stale = ctx.new_page()
    stale.on('pageerror', lambda e: errors.append(str(e)))
    stale.goto(battle_url)
    verify_progress(0, stale)
    capture('stage-1')
    try_word('banana', 'rejected', 0)
    assert raw_save() == initial_save
    for count, word in enumerate(WORDS, 1):
        try_word(word, 'complete' if count == len(WORDS) else 'accepted', count)
        assert_saved(count)
        if count in (11, 22, 34):
            reload_and_revisit(count)
            capture(f'stage-{STAGES[count]+1}')
            print(f'MISTFANG SAVE: {count}/34 words reloaded and revisited', flush=True)
        if count == 11:
            stored = raw_save()
            try_word(word, 'rejected', count)
            assert raw_save() == stored
    complete_save = raw_save()
    stale.evaluate("window.qaAnswer = 'sun'")
    stale.locator('#speak').click()
    verify_progress(34, stale)
    assert raw_save() == complete_save
    reload_and_revisit(34)
    capture('mistfang-multitab-completion-preserved')
    print('MISTFANG MULTITAB: stale 0-word tab cannot replace 34-word completion')
    assert '霧が晴れました' in page.locator('#message').inner_text()
    page.set_viewport_size({'width':390,'height':844})
    verify_progress(34)
    capture('stage-4-mobile')
    page.locator('#continue-s008').click()
    page.wait_for_url('**/unified.html?story=S008')
    page.wait_for_function("() => document.querySelector('#backdrop').getAttribute('aria-label') === 'images/008/s008_g01.png'")
    assert 'Pico' in page.locator('#text').inner_text()
    s008_key = 'quest.v2.test.S008'
    page.wait_for_function('key => !!localStorage.getItem(key)', arg=s008_key)
    other_saves[s008_key] = page.evaluate('key => localStorage.getItem(key)', s008_key)
    page.goto(battle_url)
    verify_progress(34)
    page.locator('#restart').click()
    verify_progress(0)
    assert_saved(0)
    assert json.loads(raw_save())['generation'] != json.loads(complete_save)['generation']
    reload_and_revisit(0)

    for damaged in (
        '{',
        json.dumps({'version': 2, 'generation': 'fixture', 'correctWords': ['sun'] * 34, 'stage': 3, 'purified': True}),
        json.dumps({'version': 2, 'generation': 'fixture', 'correctWords': WORDS[:11], 'stage': 3, 'purified': True}),
    ):
        page.evaluate("([key,value]) => localStorage.setItem(key,value)", [save_key, damaged])
        page.reload()
        verify_progress(0)
        assert raw_save() == damaged
    try_word(WORDS[0], 'accepted', 1)
    assert_saved(1)
    stale.reload()
    verify_progress(1, stale)
    for tab in (page, stale):
        tab.evaluate("window.qaAnswer = 'sunny'; window.qaHoldAnswer = true")
        tab.locator('#speak').click()
        tab.wait_for_function('() => typeof window.qaDeliver === "function"')

    # Hold the actual browser lock so both answer transactions queue before either writes.
    lock_holder = ctx.new_page()
    lock_holder.goto(battle_url)
    verify_progress(1, lock_holder)
    lock_holder.evaluate("""key => {
        void navigator.locks.request(key, () => new Promise(resolve => {window.releaseSaveLock = resolve;}));
    }""", save_key)
    lock_holder.wait_for_function('() => typeof window.releaseSaveLock === "function"')
    for tab in (page, stale):
        tab.evaluate('window.qaDeliver()')
    lock_holder.wait_for_function("""async key =>
        (await navigator.locks.query()).pending.filter(lock => lock.name === key).length === 2
        """, arg=save_key)
    assert_saved(1)
    lock_holder.evaluate('window.releaseSaveLock()')
    for tab in (page, stale):
        verify_progress(2, tab)
    assert_saved(2)
    reload_and_revisit(2)
    print('MISTFANG MULTITAB: two queued correct answers advance once in the same generation')

    # Queue reset before a delayed speech result; both operations must wait for the lock.
    stale.evaluate("window.qaAnswer = 'rain'; window.qaHoldAnswer = true; window.qaDeliver = null")
    stale.locator('#speak').click()
    stale.wait_for_function('() => typeof window.qaDeliver === "function"')
    generation_before_reset = json.loads(raw_save())['generation']
    lock_holder.evaluate("""key => {
        window.releaseSaveLock = null;
        void navigator.locks.request(key, () => new Promise(resolve => {window.releaseSaveLock = resolve;}));
    }""", save_key)
    lock_holder.wait_for_function('() => typeof window.releaseSaveLock === "function"')
    page.locator('#restart').click()
    lock_holder.wait_for_function("""async key =>
        (await navigator.locks.query()).pending.filter(lock => lock.name === key).length === 1
        """, arg=save_key)
    stale.evaluate('window.qaDeliver()')
    lock_holder.wait_for_function("""async key =>
        (await navigator.locks.query()).pending.filter(lock => lock.name === key).length === 2
        """, arg=save_key)
    assert_saved(2)
    lock_holder.evaluate('window.releaseSaveLock()')
    for tab in (page, stale):
        verify_progress(0, tab)
    assert_saved(0)
    assert json.loads(raw_save())['generation'] != generation_before_reset
    reload_and_revisit(0)
    capture('mistfang-multitab-reset-preserved')
    print('MISTFANG MULTITAB: queued reset wins over prior-generation recognition; no progress resurrection')
    # A zero-to-zero reset must also reject a pending first answer.
    stale.evaluate("window.qaAnswer = 'sun'; window.qaHoldAnswer = true; window.qaDeliver = null")
    stale.locator('#speak').click()
    stale.wait_for_function('() => typeof window.qaDeliver === "function"')
    reset_save = raw_save()
    page.locator('#restart').click()
    page.wait_for_function("([key, raw]) => localStorage.getItem(key) !== raw", arg=[save_key, reset_save])
    verify_progress(0)
    reset_save = raw_save()
    stale.evaluate('window.qaDeliver()')
    verify_progress(0, stale)
    assert raw_save() == reset_save
    print('MISTFANG MULTITAB: pending first answer cannot cross a zero-to-zero reset')
    for key, value in other_saves.items():
        assert page.evaluate("key => localStorage.getItem(key)", key) == value, key
    # A legacy client can still write v1, but cannot modify the migrated v2 generation.
    legacy_key = 'quest.v2.mistfang.progress.v1'
    legacy_save = json.dumps({
        'version': 1, 'correctWords': WORDS[:11], 'stage': 1, 'purified': False,
    })
    migration_context = browser.new_context()
    migration_context.add_init_script('window.SpeechRecognition = class {};')
    migrated = migration_context.new_page()
    migrated.goto(battle_url)
    verify_progress(0, migrated)
    migrated.evaluate("""([key, oldKey, value]) => {
        localStorage.removeItem(key);
        localStorage.setItem(oldKey, value);
    }""", [save_key, legacy_key, legacy_save])
    migrated.reload()
    verify_progress(11, migrated)
    assert migrated.evaluate('key => localStorage.getItem(key)', legacy_key) == legacy_save
    migrated.locator('#restart').click()
    verify_progress(0, migrated)
    reset_save = migrated.evaluate('key => localStorage.getItem(key)', save_key)
    migrated.evaluate('key => localStorage.setItem(key, "{")', legacy_key)
    migrated.reload()
    verify_progress(0, migrated)
    assert migrated.evaluate('key => localStorage.getItem(key)', save_key) == reset_save

    migration_context.add_init_script('Object.defineProperty(navigator, "locks", {value: undefined});')
    migrated.reload()
    migrated.wait_for_function("() => document.querySelector('#message').textContent.includes('進行を保存できません')")
    migrated.locator('#restart').click()
    verify_progress(0, migrated)
    assert migrated.evaluate('key => localStorage.getItem(key)', save_key) == reset_save
    print('MISTFANG SAVE: v1 migration, legacy writer isolation and no-Web-Locks storage isolation')
    assert not errors, errors
    print('MISTFANG BROWSER PASS: 0/11/22/34, wrong/duplicate speech, corrupt saves, S008 link, explicit restart, unrelated saves unchanged')
    browser.close()
