"""One continuous real S004–S008 UI run, plus S008 explicit no-speech continuation."""
import http.server,json,os,re,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout
ROOT=Path(__file__).resolve().parents[2]
ROUTE=ROOT/'verification/s004-s008-integration'
PREFIX=ROOT/'verification/quest-v2-certified-c8ec26/stories'
ANS={}
for sid,path in [(s,PREFIX/s/'story.json') for s in ('S005','S006','S007')]+[('S008',ROUTE/'formal-s008/story.json')]:
    pack=json.loads(path.read_text())
    ANS[sid]={c['goalJa']:('Shall we help you?' if key=='S008_Q03' else c['modelEn']) for key,c in pack['challenges'].items()}
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(ROOT),**kwargs)
    def log_message(self,*args): pass
ASR=r"""(() => {
 const approved=ANSWERS, seed=SEED;
 if(window.top===window){
  if(seed)sessionStorage.setItem('quest.formal-route.004-008.v1',JSON.stringify({
   version:1,runId:'01234567-1111-2222-3333-123456789abc',index:16,outcomes:Array(16).fill('completed')}));
  return;
 }
 let i=0;
 const stage=new URLSearchParams(location.search).get('stage');
 window.__formalMock=[];
 class SpeechMock {
  start(){
   this.ended=false;
   const title=parent.document.querySelector('iframe')?.title||'';
   const goal=document.querySelector(stage?'#text':'.dialogue-primary-goal')?.textContent.trim();
   const words=title.startsWith('004')?['banana','map','stay here','goodbye']:
     title.includes('顔なし')?['eyes','nose','mouth','ears']:
     title.includes('キメラ')?['dog','cat','snake']:
     title.includes('バーディ')?['duck','crow','swallow']:
     title.includes('ミストファング')?['rain','snow','wind']:[];
   const transcript=stage?approved[stage]?.[goal]:title.startsWith('008 ドリーム')?approved.S008?.[goal]:
     (title==='朝'||title.endsWith('朝'))?'happy':words[i++];
   window.__formalMock.push({stage,title,goal,transcript:transcript||null});
   if(!transcript)throw Error('NO_MOCK_TRANSCRIPT:'+JSON.stringify({stage,title,goal}));
   setTimeout(()=>{
    if(this.ended)return;
    this.onstart?.();this.onaudiostart?.();this.onsoundstart?.();this.onspeechstart?.();
    setTimeout(()=>{
     if(this.ended)return;
     const alt=[{transcript,confidence:1}];alt.isFinal=true;
     this.onresult?.({resultIndex:0,results:[alt]});setTimeout(()=>this.stop(),80);
    },80);
   },20);
  }
  stop(){if(this.ended)return;this.ended=true;setTimeout(()=>this.onend?.(),25);}
  abort(){this.stop();}
 }
 window.SpeechRecognition=window.webkitSpeechRecognition=SpeechMock;
})()"""
SELECT=re.compile(r'^(?:つぎへ|次へ|S004を終了する|休む|出発|バトル開始|挑戦する|(?:🎤\s*)?話す|英単語を話す|もう一度言う|聞いてみる|聞き取る|続ける|進む|次の文|読み終えた|次の鳥の名前を言う|話を聞く)[！。]?$')
SEQ=['004 サキの旅立ち','キャンプ','朝','顔なしモンスター','005 ベン（認定V2）','006の前のキャンプ','006の前の朝','百獣のキメラ','006（認定V2）','007の前のキャンプ','007の前の朝','バーディ','007（認定V2）','008の前のキャンプ','008の前の朝','ミストファング','008 ドリームモンスター（正式V2）']
def play(browser,url,no_answer):
    page=browser.new_page(viewport={'width':1100,'height':760})
    errors=[]; loaded=set(); seq=[]; skipped=0; accepts=0; alternative=False
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:loaded.add(r.url) if r.ok else None)
    page.add_init_script(ASR.replace('ANSWERS',json.dumps(ANS,ensure_ascii=False)).replace('SEED','true' if no_answer else 'false'))
    page.goto(url)
    child=page.frame_locator('iframe')
    if not no_answer: child.get_by_role('button',name='冒険を開始',exact=True).click(timeout=20000)
    limit=time.monotonic()+(180 if no_answer else 660)
    last=''
    while time.monotonic()<limit:
        last=page.locator('#route-status').inner_text()
        if last.startswith('008の終幕に到達'):break
        assert not page.locator('#route-retry').is_visible(),last
        iframe=page.locator('iframe')
        if not iframe.count():continue
        title=iframe.get_attribute('title') or ''
        if not seq or title!=seq[-1]: seq.append(title);print('Mounted:',title,flush=True)
        try:
            if title.startswith('008 ドリーム'):
                button=child.locator('#question-return') if no_answer else child.locator('[data-command="REQUEST_SPEECH"]')
                if button.is_visible():
                    body=child.locator('body')
                    prior=body.evaluate("(el)=>el.ownerDocument.defaultView.S008Acceptance.events.length")
                    button.click(timeout=4500)
                    name='question-skipped' if no_answer else 'accepted'
                    stop=time.monotonic()+8
                    while time.monotonic()<stop:
                        seen=body.evaluate("(el)=>el.ownerDocument.defaultView.S008Acceptance.events")
                        if any(e.get('type')==name for e in seen[prior:]):break
                        time.sleep(.08)
                    else:
                        mock=body.evaluate("(el)=>el.ownerDocument.defaultView.__formalMock")
                        raise AssertionError(f'Expected S008 {name}, mock={mock!r}, events={seen[prior:]!r}')
                    if no_answer:
                        skipped+=1
                        assert not any(e.get('type')=='accepted' for e in seen),seen
                        assert body.evaluate("(el)=>el.ownerDocument.defaultView.__formalMock.length")==0
                        if skipped==1:child.get_by_text(re.compile(r'What monster\?')).wait_for(timeout=3000)
                    else:
                        accepts+=1
                        mock=body.evaluate("(el)=>el.ownerDocument.defaultView.__formalMock")
                        alternative|=bool(mock and mock[-1].get('transcript')=='Shall we help you?')
                    continue
            scope='#dialogue' if title=='ミストファング' else '#actions' if '認定V2' in title else '#controls'
            child.locator(scope).get_by_role('button',name=SELECT).first.click(timeout=2200)
        except PWTimeout:
            continue
    else:
        b=child.locator('body').inner_text(timeout=2000)[:1200] if page.locator('iframe').count() else ''
        raise AssertionError(f'008未到達: {last};route={seq!r};UI={b}')
    assert seq==(SEQ[-1:] if no_answer else SEQ),seq
    result=json.loads(page.evaluate("sessionStorage.getItem('quest.formal-route.004-008.v1')"))
    assert result['outcomes']==['completed']*17,result
    assert not errors,errors
    if no_answer:
        assert skipped==10 and accepts==0,(skipped,accepts)
        print('PASS S008 ten no-speech returns, Q01 advances to What monster?, no false ACCEPT, normal ending.')
    else:
        assert accepts==10 and alternative,(accepts,alternative)
        for asset in ['voice_c02_st004_001','birdie_stage3.png','mistfang_stage_3.png','s008_g19.png']:
            assert any(asset in x for x in loaded),asset
        print('PASS continuous S004→S008 actual UI, recognition only mocked and approved S008 Q03 alternate accepted.')
    page.close()
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',headless=True)
        url=f'http://127.0.0.1:{server.server_port}/verification/s004-s008-integration/formal.html'
        play(browser,url,os.environ.get('QUEST_FORMAL_MODE')=='no-speech')
        browser.close()
    server.shutdown()
