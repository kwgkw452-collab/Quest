"""Real UI after an explicitly synthetic S006 entry. Only SpeechRecognition is simulated."""
import http.server, json, re, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout
ROOT=Path(__file__).resolve().parents[2]
answers={}
for sid in ('S006','S007'):
    pack=json.loads((ROOT/'verification/quest-v2-certified-c8ec26/stories'/sid/'story.json').read_text())
    answers[sid]={c['goalJa']:c['modelEn'] for c in pack['challenges'].values()}
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(ROOT),**kwargs)
    def log_message(self,*args): pass
js=r"""(()=>{
 const answers=ANSWERS;
 if(window.top===window){
   sessionStorage.setItem('quest.formal-route.004-008.v1',JSON.stringify({
    version:1,runId:'01234567-1111-2222-3333-123456789abc',index:8,
    outcomes:Array(8).fill('completed')}));
   return;
 }
 const stage=new URLSearchParams(location.search).get('stage');
 if(location.pathname.endsWith('/formal-legacy.html')) {
   document.addEventListener('DOMContentLoaded',()=>{
     const message=document.querySelector('#message');
     if(!message)return;
     const seen=new Set();
     const observe=()=>{
       const title=parent.document.querySelector('iframe')?.title||'';
       const text=message.textContent?.trim();
       if(title.includes('バーディ')&&text&&!seen.has(text)){
         seen.add(text);
         console.info('FORMAL_BIRDIE_MESSAGE:'+text);
       }
     };
     new MutationObserver(observe).observe(message,{subtree:true,childList:true,characterData:true});
     observe();
   },{once:true});
 }
 let i=0;
 window.__routeMock={count:0,last:null};
 class MockSpeech {
  start(){
   this.ended=false;
   const title=parent.document.querySelector('iframe')?.title||'';
   const goal=document.getElementById('text')?.textContent.trim();
   const transcript=stage?answers[stage]?.[goal]:title.includes('バーディ')?['birdy','bird','crow','swallow'][i++]:title.includes('朝')?'happy':null;
   window.__routeMock.count++;window.__routeMock.last={stage,title,goal,transcript:transcript||null};
   if(!transcript)throw Error('MOCK_ANSWER_MISSING:'+JSON.stringify(window.__routeMock.last));
   setTimeout(()=>{
    if(this.ended)return;
    this.onstart?.();this.onaudiostart?.();this.onsoundstart?.();this.onspeechstart?.();
    setTimeout(()=>{
     if(this.ended)return;
     const alt=[{transcript,confidence:1}];alt.isFinal=true;
     this.onresult?.({resultIndex:0,results:[alt]});setTimeout(()=>this.stop(),75);
    },75);
   },20);
  }
  stop(){if(this.ended)return;this.ended=true;setTimeout(()=>this.onend?.(),25);}
  abort(){this.stop();}
 }
 window.SpeechRecognition=window.webkitSpeechRecognition=MockSpeech;
})()""".replace("ANSWERS",json.dumps(answers,ensure_ascii=False))
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',headless=True)
        page=browser.new_page(viewport={'width':1100,'height':760})
        page.add_init_script(js)
        errors=[]; assets=[]; observed=set()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:observed.add(m.text.removeprefix('FORMAL_BIRDIE_MESSAGE:')) if m.text.startswith('FORMAL_BIRDIE_MESSAGE:') else None)
        page.on('response',lambda r:assets.append(r.url) if r.ok and 'birdie_stage' in r.url else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/verification/s004-s008-integration/formal.html')
        child=page.frame_locator('iframe')
        child.get_by_text('祭りの翌日。電車、バス、馬車が集まる大ターミナル駅は大混雑。',exact=True).wait_for(timeout=20000)
        seq=[]
        action=re.compile(r'^(?:つぎへ|次へ|休む|出発|バトル開始|挑戦する|(?:🎤\s*)?話す|もう一度言う|聞いてみる|聞き取る|続ける|進む|次の鳥の名前を言う|話を聞く|次の文|読み終えた)[！。]?$')
        limit=time.monotonic()+235
        while time.monotonic()<limit:
            # Read the boundary label and the iframe identity in the same browser turn.
            status,title=page.evaluate("""() => [
                document.querySelector('#route-status').innerText,
                document.querySelector('iframe')?.title || ''
            ]""")
            if status.startswith('008の前のキャンプ'): break
            assert not page.locator('#route-retry').is_visible(), status
            if not title: continue
            # A replacement frame cannot consume a click meant for the previous stage.
            selector='iframe[title='+json.dumps(title,ensure_ascii=False)+']'
            iframe=page.locator(selector)
            child=page.frame_locator(selector)
            if not seq or title!=seq[-1]:
                seq.append(title)
                if title.startswith('007（'):
                    assert 'stage=S007' in (iframe.get_attribute('src') or '')
                    child.locator('#backdrop[aria-label^="images/007/S007-Scene-01.png"]').wait_for(timeout=15000)
            try:
                if '認定V2' in title:
                    speak=child.get_by_role('button',name='話す',exact=True)
                    if speak.is_visible():
                        goal=child.locator('#text').inner_text()
                        consumed=len(child.locator('#log').text_content().splitlines())
                        speak.click(timeout=4000)
                        stop=time.monotonic()+6
                        while time.monotonic()<stop:
                            recent=child.locator('#log').text_content(timeout=1500).splitlines()[consumed:]
                            if any(json.loads(line).get('type')=='accepted' for line in recent): break
                            time.sleep(.08)
                        else:
                            state=child.locator('body').evaluate("(el)=>el.ownerDocument.defaultView.__routeMock")
                            raise AssertionError(f'Speech did not accept at {goal!r}; mock={state!r}; events={recent!r}')
                        continue
                child.locator('#controls,#actions').get_by_role('button',name=action).first.click(timeout=1700)
            except PlaywrightTimeout:
                continue
        else:
            body=child.locator('body').inner_text(timeout=1500)[:900] if page.locator('iframe').count() else ''
            raise AssertionError(f'Expected certified S007 ending. Status={status!r}, sequence={seq!r}; body={body}')
        assert seq==['006（認定V2）','007の前のキャンプ','007の前の朝','バーディ','007（認定V2）'],seq
        print('Formal 007 UI boundary:',seq,'; Birdie messages:',sorted(observed),'; asset requests:',assets,flush=True)
        for msg in ('ひとつ覚えたピコ！あと2種類！','2種類覚えたピコ！あと1種類！','3種類そろったピコ！バーディも大喜び！'):
            assert msg in observed,(msg,observed)
        for n in range(4):
            file=f'birdie_stage{n}.png'
            assert any(file in f for f in assets),(file,assets)
        outcome=json.loads(page.evaluate("sessionStorage.getItem('quest.formal-route.004-008.v1')"))
        assert outcome['outcomes']==['completed']*13,outcome
        assert not errors,errors
        print('PASS real UI S006 V2 ending → Camp → Morning → Birdie → S007 V2 ending. Only recognition simulated; synthetic S006 entry boundary.')
        browser.close()
    server.shutdown()
