(async function(){'use strict';
const node=id=>document.getElementById(id),dm=window.DialogManager,pico=window.PicoSupportController;
dm.init({dialogueBox:node('dialogue-box'),speaker:node('speaker'),message:node('message'),recognizedText:node('recognized-text'),controls:node('controls')});
const read=async name=>{const r=await fetch('./'+name,{cache:'no-store'});if(!r.ok)throw Error('LOAD_FAILED');return r.json();};
const [story,vocabulary,manifest]=await Promise.all(['story.json','vocabulary.json','MANIFEST.json'].map(read));
const store=MistfangNew.createStore({storage:window.localStorage,locks:navigator.locks,words:vocabulary.words,introLength:story.scenes.intro.steps.filter(s=>s.type==='line').length,endingLength:story.scenes.ending.steps.filter(s=>s.type==='line').length,prefix:manifest.storagePrefix});
const speech=QuestV2.createBrowserSpeech({env:window});let identity='',session;
const events=[];
function fail(error){node('feedback').textContent='保存や操作を完了できなかったよ。もう一度試してね。';events.push({type:'error',message:String(error?.message||error)});}
async function action(fn){node('panel').inert=true;try{await fn();}catch(e){identity='';try{await session.refresh();}catch{}fail(e);}finally{node('panel').inert=false;}}
function render(view){
 node('graphic').src='./'+manifest.assets[view.graphic].path;node('graphic').dataset.stage=String(view.graphic+1);node('graphic').alt=view.graphic===3?'霧が晴れ、Long River Villageへの道標が現れた':'霧に包まれた谷のMistfang（第'+(view.graphic+1)+'段階）';
 node('score').textContent=view.phase==='intro'?'':'天気のことば '+view.score+' / 3';node('feedback').textContent=view.feedback;
 node('battle-info').hidden=view.phase!=='battle';node('words').replaceChildren(...view.accepted.map(word=>{const e=document.createElement('span');e.textContent=word;return e;}));
 const key=view.phase+':'+(view[view.phase]??'');
 if(view.phase==='intro'||view.phase==='ending'){
  if(identity!==key){identity=key;pico.dismiss();pico.present({speaker:view.line.speaker,text:view.line.text,supportText:view.line.supportText,showEnglishInitially:true,button:'次へ'}).then(()=>action(()=>session.next(view.phase,view[view.phase])));}
 }else{
  identity=key;pico.dismiss();dm.show('ピコ',view.phase==='complete'?'霧が晴れたね！ Long River Villageへ進もう！':view.listening?'聞き取り中…':'天気のことばを言ってね。');
  if(view.phase==='battle')dm.addControl('話す',()=>action(()=>session.speak()),{disabled:view.listening});
  else dm.addControl('S008へ進む',()=>action(async()=>{if(await session.handoff())location.assign(manifest.s008URL);}));
 }
 node('mistfang-player').dataset.phase=view.phase;
}
session=MistfangNew.createSession({story,store,speech,onChange:render,onEvent:e=>events.push(e)});
window.MistfangPlay=Object.freeze({snapshot:()=>session.view(),events:()=>events.slice(),source:()=>manifest});
window.addEventListener('storage',e=>{if(e.key?.startsWith(store.prefix))session.refresh().catch(fail);});
window.addEventListener('pagehide',()=>{pico.dismiss();session.dispose();});
await session.refresh();
})().catch(error=>{document.getElementById('message').textContent='このChromeでは保存を安全に使えません。保存の設定を確認して開き直してください。';document.getElementById('feedback').textContent='開始できませんでした。';console.error(error);});
