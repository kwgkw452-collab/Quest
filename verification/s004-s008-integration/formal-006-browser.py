"""Real UI after an explicitly synthetic S005 entry. Only SpeechRecognition is simulated."""
import http.server, json, re, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout
ROOT=Path(__file__).resolve().parents[2]
answers={}
for sid in ('S005','S006'):
    pack=json.loads((ROOT/'verification/quest-v2-certified-c8ec26/stories'/sid/'story.json').read_text())
    answers[sid]={c['goalJa']:c['modelEn'] for c in pack['challenges'].values()}
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(ROOT),**kwargs)
    def log_message(self,*args): pass
js=r"""(()=>{
 const answers=ANSWERS;
 if(window.top===window){
   sessionStorage.setItem('quest.formal-route.004-008.v1',JSON.stringify({
    version:1,runId:'01234567-1111-2222-3333-123456789abc',index:4,
    outcomes:['completed','completed','completed','completed']}));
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
       if(title.includes('キメラ')&&text&&!seen.has(text)){
         seen.add(text);
         console.info('FORMAL_CHIMERA_MESSAGE:'+text);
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
   const transcript=stage?answers[stage]?.[goal]:title.includes('キメラ')?['bird','xyzzy','dog','dogs','cat','snake'][i++]:title.includes('朝')?'happy':null;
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
        page.on('console',lambda m:observed.add(m.text.removeprefix('FORMAL_CHIMERA_MESSAGE:')) if m.text.startswith('FORMAL_CHIMERA_MESSAGE:') else None)
        page.on('response',lambda r:assets.append(r.url) if r.ok and 'm005_' in r.url else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/verification/s004-s008-integration/formal.html')
        child=page.frame_locator('iframe')
        child.get_by_text('夕方、一行が新しい町に着く。',exact=True).wait_for(timeout=20000)
        seq=[]
        action=re.compile(r'^(?:つぎへ|次へ|休む|出発|バトル開始|挑戦する|(?:🎤\s*)?話す|もう一度言う|聞いてみる|聞き取る|続ける|進む|次の文|読み終えた)[！。]?$')
        limit=time.monotonic()+235
        while time.monotonic()<limit:
            status=page.locator('#route-status').inner_text()
            if status.startswith('007の前のキャンプ'): break
            assert not page.locator('#route-retry').is_visible(), status
            iframe=page.locator('iframe')
            if not iframe.count(): continue
            title=iframe.get_attribute('title') or ''
            if not seq or title!=seq[-1]:
                seq.append(title)
                if title.startswith('006（'):
                    assert 'stage=S006' in (iframe.get_attribute('src') or '')
                    child.locator('#backdrop[aria-label^="images/006/S006-Scene-01.png"]').wait_for(timeout=15000)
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
            raise AssertionError(f'Expected certified S006 ending and following camp boundary. Status={status!r}, sequence={seq!r}; body={body}')
        assert seq==['005 ベン（認定V2）','006の前のキャンプ','006の前の朝','百獣のキメラ','006（認定V2）'],seq
        print('Formal 006 UI boundary:',seq,'; Chimera messages:',sorted(observed),'; asset requests:',assets,flush=True)
        for msg in ('ほ乳類か、は虫類のなかまを言ってね！','ごめんね、ピコの辞書にはないみたい。'):
            assert msg in observed,(msg,observed)
        for file in ('m005_chimera_stage_0.png','m005_chimera_stage_3.png','se_m005_hit_purify_v1.wav'):
            assert any(file in f for f in assets),(file,assets)
        outcome=json.loads(page.evaluate("sessionStorage.getItem('quest.formal-route.004-008.v1')"))
        assert outcome['outcomes']==['completed']*9,outcome
        assert not errors,errors
        print('PASS real UI S005 V2 ending → Camp → Morning → Chimera → S006 V2 ending. Only recognition simulated; synthetic S005 entry boundary.')
        browser.close()
    server.shutdown()
