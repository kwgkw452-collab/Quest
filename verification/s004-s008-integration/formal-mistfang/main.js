/* Mistfang Story + 3-word battle host.
 * Uses the certified PR61 Story Runner and ONE common Pico Support.
 * Only authorized Story/Vocabulary data and fixed approved graphics are consumed.
 * Draft adds an isolated completion observer; no production or original asset changes. */
(function(){'use strict';
const by=id=>document.getElementById(id);
const route=window.QuestRouteProtocol,runId=new URLSearchParams(location.search).get('run');
if(parent===window||!route.validRun(runId))return;
const notify=(type,data={})=>parent.postMessage({channel:route.CHANNEL,runId,stage:'mistfang',type,...data},location.origin);
const ASSET_BASE='./assets/';
const ART=Object.freeze([0,1,2,3].map(n=>ASSET_BASE+'mistfang_stage_'+n+'.png'));
const events=[],pico=PicoSupport.createPicoSupport();
const view=PicoSupport.createView({document,root:by('dialogue'),rescueRoot:by('stage')});
const speech=QuestV2.createBrowserSpeech({env:window,timeoutMs:12000});
let story,words=[],supportJa={},runner=null,current=null,battle=null,bridge=null,session=null;
let phase='loading',sequence=0,busy=false,artStage=-1,artLoaded=new Set();
function log(type,detail={}){events.push({type,...detail});by('events').textContent=events.map(e=>JSON.stringify(e)).join('\n');}
function status(text){by('status').textContent=text;}
function drawArt(){
 const n=battle?.state().graphicStage??0,img=by('art');
 if(artStage!==n){artStage=n;img.dataset.stage=String(n);img.src=ART[n];img.alt='Mistfangの霧の谷・第'+(n+1)+'段階';}
}
function draw(){
 drawArt();
 if(phase==='battle'){
  const s=battle.state();status('Mistfang Battle：異なる天気の単語 '+s.count+' / 3');
  const screen=bridge.sync();if(screen)view.render(screen,action);
 }else if(current){
  status(phase==='intro'?'Morning Garden → Mistfang':phase==='ending'?'Mistfang：霧が晴れました':'');
  view.render(pico.update({apiVersion:1,key:'mistfang/'+phase+'/'+sequence,mode:'story',english:current.speaker+': '+current.text,japanese:supportJa[current.text]||current.supportText||''}),action);
 }
}
async function nextLine(){
 if(busy||!runner)return;
 busy=true;
 try{
  const event=await runner.advance();
  log('story',{phase,event});
  if(event.type==='line'){current=event;sequence++;draw();if(sequence===1)notify('ready',{runtime:'mistfang'});}
  else if(event.type==='end'&&phase==='intro'){startBattle();}
  else if(event.type==='end'&&phase==='ending'){phase='complete';current=null;view.hide();status('Mistfang Battle クリア！ 霧が晴れ、Long River Villageへの道標が見えました。');const s=battle.state();if(s.completed===true&&!s.skipped&&s.count===3)notify('finish',{result:'completed'});else notify('error',{message:'ミストファングの結果を確認できません。'});}
  else if(event.type==='end'&&phase==='rescued'){phase='complete';current=null;view.hide();status('冒険に戻りました（Vocabulary正解としては記録していません）。');notify('error',{message:'正解としては記録していません。保存地点から再試行できます。'});}
 }catch(e){log('story-error',{message:String(e)});status('Storyの読み込み・進行に失敗しました。');notify('error',{message:String(e?.message||e)});}
 finally{busy=false;}
}
function startBattle(){
 battle=MonsterBattle.createBattle({words,goal:3});
 bridge=MonsterPicoBridge.createBridge({battle,session:'mistfang',inlineRescue:true,goalJa:'異なる天気の英単語を3つ言おう',hints:MonsterWeatherHints.WEATHER_HINTS});
 session=MonsterSpeechSession.createSpeechSession({battle,recognize:speech.recognize,cancelSpeech:speech.cancel,onChange:changed});
 phase='battle';current=null;log('battle-start',{wordCount:words.length,state:battle.state()});draw();
}
function changed(){
 if(!battle)return;
 const s=battle.state();log('battle',{state:s});
 if(s.completed||s.skipped){finish(s.skipped);return;}
 draw();
}
function finish(skipped){
 if(phase!=='battle')return;
 session.dispose();session=null;bridge=null;
 if(skipped){
  phase='rescued';
  runner=QuestV2.createRunner({schemaVersion:1,id:'S999',title:'Mistfang rescue',entry:'end',sceneOrder:['end'],scenes:{end:{steps:[{type:'line',speaker:'Pico',text:'Let’s continue our adventure.',supportText:'冒険を続けよう。'},{type:'end'}]}},challenges:{},saveKeys:{}});
 }else{
  phase='ending';
  runner=QuestV2.createRunner({...story,entry:'ending'});
 }
 current=null;nextLine();
}
function action(type,revision){
 if(phase==='intro'||phase==='ending'||phase==='rescued'){
  const e=pico.act(type,revision);if(!e)return;
  if(type==='NEXT')nextLine();else draw();return;
 }
 if(phase!=='battle'||!bridge.act(type,revision))return;
 if(type==='OPEN_SUPPORT'){draw();log('support',{stage:bridge.screen().supportStage});}
 else if(type==='SKIP_QUESTION')session.skip();
 else if(type==='REQUEST_SPEECH')session.speak();
}
function checkArt(img,index){
 return new Promise(resolve=>{
  const pre=new Image();
  pre.onload=()=>{if(pre.naturalWidth!==1560||pre.naturalHeight!==720)log('art-size-warning',{index,width:pre.naturalWidth,height:pre.naturalHeight});artLoaded.add(index);resolve(true);};
  pre.onerror=()=>{log('art-error',{index,src:img});resolve(false);};
  pre.src=img;
 });
}
async function boot(){
 try{
  if(!window.QuestV2?.createRunner||!window.PicoSupport?.createView)throw Error('共通エンジンの読み込み失敗');
  const [a,b,t]=await Promise.all([fetch('./story.json'),fetch('./vocabulary.json'),fetch('./support-ja.json')]);
  if(!a.ok||!b.ok||!t.ok)throw Error('Mistfang原稿・語彙・日本語サポート取得失敗');
  story=await a.json();words=await b.json();supportJa=await t.json();
  if(story.id!=='S889'||words.length!==34||!words.includes('rain'))throw Error('Mistfang原本データ不一致');
  if(!MonsterWeatherHints.WEATHER_HINTS[2].includes('rain'))throw Error('Picoヒント不一致');
  const artResults=await Promise.all(ART.map(checkArt));
  if(artResults.some(x=>!x))throw Error('承認済みGraphicの読込に失敗');
  phase='intro';runner=QuestV2.createRunner(story);log('boot',{artCount:artLoaded.size,vocabularyCount:words.length});
  await nextLine();
 }catch(e){phase='error';log('boot-error',{message:String(e)});status(String(e));notify('error',{message:String(e?.message||e)});}
}
window.addEventListener('pagehide',()=>session?.dispose());
window.MistfangDemo=Object.freeze({snapshot:()=>({phase,state:battle?.state()||null,screen:phase==='battle'?bridge.screen():pico.screen(),artStage,artCount:artLoaded.size}),events:()=>events.slice(),artUrls:ART});
boot();
})();
