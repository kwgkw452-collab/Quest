import json
import os
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from playwright.sync_api import expect, sync_playwright

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
OUT=Path(os.environ.get('MISTFANG_SHOTS','/tmp/mistfang-v5-shots'))
STORY=json.loads((HERE/'story.json').read_text())
MOCK="""window.SpeechRecognition=class{
 start(){if(window.holdRecognition)return;const me=this;const answer=window.answer;queueMicrotask(()=>{
 if(answer)me.onresult?.({results:[[{transcript:answer}]]});me.onend?.();
 });}
 abort(){}
};"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def verify(page,url,width):
    page.add_init_script(MOCK)
    page.add_init_script("""window.storageCalls=[];
        for(const operation of ['getItem','setItem','removeItem','clear']){
          const original=Storage.prototype[operation];
          Storage.prototype[operation]=function(...args){storageCalls.push(operation);return original.apply(this,args)};
        }
    """)
    page.goto(url)
    button=lambda name: page.get_by_role('button',name=name,exact=True)
    text=page.locator('#text')
    status=page.locator('#status')
    support=page.locator('#support')

    def shot(name,reference):
        box=page.locator('.game')
        values=box.evaluate("""g=>{
          const d=g.querySelector('#dialogue'), b=g.querySelector('#backdrop'),
            t=g.querySelector('#text'), s=g.querySelector('#support'), a=g.querySelector('#actions');
          const rect=d.getBoundingClientRect();
          return [rect.height,rect.height*1560/g.clientWidth,
            getComputedStyle(d).gridTemplateRows.split(' ').length,
            b.getBoundingClientRect().bottom-rect.top,getComputedStyle(b).backgroundSize,
            [t,s].every(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1),
            a.scrollWidth<=a.clientWidth+1];
        }""")
        print(width,name,values,flush=True)
        assert abs(values[1]-reference)<0.15 and values[2:]==[2 if reference==108 else 3,0,'contain',True,True]
        box.screenshot(path=OUT/f'{width}-{name}.png')

    def intro():
        for step in STORY['scenes']['intro']['steps'][:-1]:
            expect(text).to_have_text(step['speaker']+'：'+step['text'])
            button('次へ').click()
        expect(status).to_have_text('0/3')

    def stage(n):
        backdrop=page.locator('#backdrop')
        expect(backdrop).to_have_attribute('aria-label',f'Mistfang {n}')
        assert backdrop.evaluate("""async e=>{
          const i = new Image();i.src=getComputedStyle(e).backgroundImage.slice(5,-2);
          await i.decode();return i.naturalWidth===1560&&i.naturalHeight===720;
        }""")

    def say(word):
        page.evaluate('word=>window.answer=word',word)
        button('話す').click()

    def morning():
        expect(text).to_have_text("Pico：Let's leave Morning Garden.")
        expect(page.locator('#backdrop')).to_have_attribute('aria-label','Morning Garden')

    morning()
    button('ピコサポート').click()
    expect(page.locator('#actions button')).to_have_text(['次へ','英文を見る','日本語を見る','もう一度聞く'])
    assert page.locator('#backdrop').evaluate("""async e=>{
      const i=new Image();i.src=getComputedStyle(e).backgroundImage.slice(5,-2);await i.decode();return i.naturalWidth>0;
    }""")
    shot('morning',108)
    intro()
    stage(1)
    shot('battle',108)
    page.evaluate('window.holdRecognition=true')
    button('話す').click()
    expect(page.locator('#actions button')).to_have_text(['ピコサポート','冒険に戻る'])
    expect(support).to_contain_text('聞き取り中')
    shot('listening-two-buttons',108)
    button('ピコサポート').click()
    expect(support).to_contain_text('rain のように')
    shot('support-1',140)
    page.evaluate('window.holdRecognition=false')
    say('apple')
    expect(support).to_have_text('apple と聞こえたよ。もう一度話してみよう。')
    shot('heard-apple',140)
    say(None)
    expect(support).to_have_text('うまく聞き取れなかったピコ。')
    for n, hint in enumerate(['「晴れ」','sunny、windy','sunny、windy'],2):
        button('ピコサポート').click()
        expect(support).to_contain_text(hint)
        shot(f'support-{n}',140)
    say('snow')
    stage(2)
    expect(support).to_be_empty()
    say('Snow!')
    expect(support).to_contain_text('と聞こえたよ')
    stage(2)
    say('wind')
    stage(3)
    shot('stage-3',108)
    say('fog')
    stage(4)
    expect(text).to_have_text('Mistfang：Very good! You may pass. Good luck!')
    shot('stage-4',108)
    button('次へ').click()
    expect(text).to_have_text('Pico：Thank you, Mistfang!')
    button('次へ').click()
    button('最初から').click()
    morning()

    intro()
    say('rain')
    stage(2)
    page.evaluate('window.holdRecognition=true')
    button('話す').click()
    expect(page.locator('#actions button')).to_have_text(['ピコサポート','冒険に戻る'])
    button('冒険に戻る').click()
    page.evaluate('window.holdRecognition=false')
    expect(text).to_contain_text("Let's go back.")
    expect(status).to_have_text('1/3')
    stage(2)
    shot('rescue',108)
    button('次へ').click()
    button('最初から').click()
    morning()
    intro()
    say('sunny')
    stage(2)
    assert page.evaluate('storageCalls')==[]
    page.reload()
    morning()
    assert page.evaluate('storageCalls')==[]
    intro()
    stage(1)
    print(f'{width}: PASS: feedback, no speech, support, 3 distinct words, rescue, restart, reload and no storage',flush=True)

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT)) as server, sync_playwright() as p:
        Thread(target=server.serve_forever,daemon=True).start()
        chrome=which('google-chrome') or which('chromium')
        browser=p.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
        entry=HERE.relative_to(ROOT).as_posix()+'/index.html'
        for width in (390,844,1586):
            with browser.new_page(viewport={'width':width,'height':844}) as page:
                verify(page,f'http://127.0.0.1:{server.server_port}/{entry}',width)
        browser.close()
