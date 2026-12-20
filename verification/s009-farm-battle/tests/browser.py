"""Local Chromium UI validation; mock only the browser SpeechRecognition boundary."""
import os, sys, pathlib
from playwright.sync_api import sync_playwright, expect
URL = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8769/'
WITH_ART=os.environ.get('S009_WITH_ART')=='1'
MOCK = """
window.speechQueue=[];
window.speechStarts=0;
class FakeSpeech {
 start(){
  window.speechStarts++;
  const next=window.speechQueue.shift();
  if(next==='pending')return;
  setTimeout(()=>{
   if(next==='denied')this.onerror?.({error:'not-allowed'});
   else if(next) this.onresult?.({resultIndex:0,results:[[{transcript:next}]]});
   this.onend?.();
  },20);
 }
 abort(){ this.onend?.(); }
}
window.SpeechRecognition=FakeSpeech;
"""
def battle(page):
 page.goto(URL+('?art=local' if WITH_ART else ''),wait_until='load')
 if WITH_ART:
  expect(page.get_by_role('img',name='畑の入口に立つ種袋の番人')).to_be_visible()
  assert page.locator('#art-local').evaluate('(img)=>img.complete && img.naturalWidth>0')
 else: expect(page.get_by_role('img',name='畑の入口')).to_be_visible()
 expect(page.locator('#text')).to_contain_text('This is a farm.')
 page.get_by_role('button',name='次へ').click()
 expect(page.locator('#text')).to_contain_text('three different crop words')
 page.get_by_role('button',name='次へ').click()
 expect(page.locator('#text')).to_contain_text('違うものを3つ')
 expect(page.locator('#harvest [data-filled]')).to_have_count(0)
def next_text(page,text):
 page.get_by_role('button',name='次へ').click()
 expect(page.locator('#text')).to_contain_text(text)

def say_story(page,text):
 page.evaluate('(text)=>window.speechQueue.push(text)',text)
 page.get_by_role('button',name='話す',exact=True).click()

def say(page,text,expected):
 page.evaluate('(text)=>window.speechQueue.push(text)',text)
 page.get_by_role('button',name='話す',exact=True).click()
 expect(page.locator('#status')).to_contain_text(expected)

with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1366,'height':800})
 page.add_init_script(MOCK)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and not r.url.endswith('/favicon.ico') else None)
 page.add_init_script("localStorage.setItem('quest.v2.prototype.save','untouched')")
 battle(page)
 for stage in [1,2,3,3]:
  page.get_by_role('button',name='ピコサポート').click()
  expect(page.locator('#dialogue')).to_have_attribute('data-support-stage',str(stage))
 say(page,'apple','0 / 3')
 expect(page.locator('#support')).to_contain_text('フルーツは今回はダメ')
 expect(page.locator('#harvest [data-filled]')).to_have_count(0)
 say(page,'denied','0 / 3')
 expect(page.locator('#support')).to_contain_text('マイク')
 say(page,'cabbage','1 / 3')
 expect(page.locator('#dialogue')).to_have_attribute('data-support-stage','0')
 say(page,'cabbages','1 / 3')
 expect(page.locator('#support')).to_contain_text('同じ単語')
 expect(page.locator('#harvest [data-filled]')).to_have_count(1)
 say(page,'radish','2 / 3')
 expect(page.locator('#harvest [data-filled]').nth(1)).to_have_text('radish')
 say(page,'daikon','2 / 3')
 say(page,'tomatoes','クリア：3 / 3')
 expect(page.locator('#text')).to_contain_text('Come in. They need help.')
 expect(page.locator('#harvest [data-filled]')).to_have_count(3)
 page.get_by_role('button',name='次へ').click()
 expect(page.locator('#status')).to_contain_text('009 本編冒頭')
 expect(page.locator('#text')).to_contain_text('Wow!')
 if WITH_ART:
  expect(page.get_by_role('img',name='小さなモンスターたちが収穫する農場')).to_be_visible()
  assert page.locator('#art-local').evaluate('(img)=>img.complete && img.naturalWidth>0')
 else: expect(page.get_by_role('img',name='S009 収穫のはじまり')).to_be_visible()
 next_text(page,'They’re working hard.')
 next_text(page,'何をしているの？')
 for level in [1,2,3,3]:
  page.get_by_role('button',name='ピコサポート').click()
  expect(page.locator('#dialogue')).to_have_attribute('data-support-stage',str(level))
 say_story(page,'What do you do?')
 expect(page.locator('#support')).to_contain_text('もう一度')
 expect(page.locator('#text')).to_contain_text('何をしているの？')
 say_story(page,'What are you doing now?')
 expect(page.locator('#text')).to_contain_text('We’re harvesting.')
 next_text(page,'手伝おうか？')
 expect(page.locator('#dialogue')).to_have_attribute('data-support-stage','0')
 say_story(page,'Can you help me?')
 expect(page.locator('#support')).to_contain_text('もう一度')
 say_story(page,'Shall we go home?')
 expect(page.locator('#support')).to_contain_text('もう一度')
 say_story(page,'Could you help us?')
 expect(page.locator('#support')).to_contain_text('もう一度')
 say_story(page,os.environ.get('S009_Q02_ANSWER','Shall we help you with the harvest?'))
 expect(page.locator('#text')).to_contain_text('Yes, please!')
 page.get_by_role('button',name='次へ').click()
 expect(page.locator('#status')).to_contain_text('会話 2 / 2、発話せず進んだ設問 0')
 assert page.evaluate("localStorage.getItem('quest.v2.prototype.save')")=='untouched'
 page.get_by_role('button',name='最初から').click()
 expect(page.locator('#text')).to_contain_text('This is a farm.')
 print('PASS desktop: introduction, 3-stage Pico, fruit, microphone denial, canonical duplicate, three crops, story Q01/Q02 reject and accept, retry, untouched save')
 page.set_viewport_size({'width':390,'height':739})
 battle(page)
 for b in page.locator('#actions button').all():
  box=b.bounding_box()
  assert box and box['x']>=0 and box['x']+box['width']<=390 and box['height']>=40,box
 page.screenshot(path='/tmp/S009-farm-opening-mobile.png',full_page=True)
 page.get_by_role('button',name='冒険に戻る').click()
 expect(page.locator('#status')).to_contain_text('クリア扱いにしません')
 assert page.evaluate('speechStarts')==0
 page.get_by_role('button',name='次へ').click()
 expect(page.locator('#status')).to_contain_text('農場バトル未クリア（発話なし）')
 next_text(page,'They’re working hard.')
 next_text(page,'何をしているの？')
 page.get_by_role('button',name='冒険に戻る').click()
 expect(page.locator('#text')).to_contain_text('We’re harvesting.')
 next_text(page,'手伝おうか？')
 page.get_by_role('button',name='冒険に戻る').click()
 expect(page.locator('#text')).to_contain_text('Yes, please!')
 page.get_by_role('button',name='次へ').click()
 expect(page.locator('#status')).to_contain_text('会話 0 / 2、発話せず進んだ設問 2')
 assert page.evaluate('speechStarts')==0
 battle(page)
 page.evaluate("speechQueue.push('pending')")
 page.get_by_role('button',name='話す',exact=True).click()
 expect(page.get_by_role('button',name='話す',exact=True)).to_be_disabled()
 page.get_by_role('button',name='冒険に戻る').click()
 expect(page.locator('#status')).to_contain_text('クリア扱いにしません')
 battle(page)
 say(page,'cucumber','1 / 3')
 say(page,'sweet potato','2 / 3')
 expect(page.locator('#harvest [data-filled]').nth(1)).to_have_text('sweet potato')
 say(page,'sweet potatoes','2 / 3')
 say(page,'lettuce','クリア：3 / 3')
 print('PASS mobile dimensions: three accessible controls, battle and both story skips with zero microphone starts, skip during recognition')
 assert not errors,errors
 browser.close()
