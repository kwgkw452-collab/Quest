/* S009 isolated verification host. Does not load/write any Quest save or route. */
(function(){
'use strict';
const by=id=>document.getElementById(id);
const art=by('art-placeholder'), localArt=by('art-local'), status=by('status'), harvest=by('harvest');
const slots=[...harvest.querySelectorAll('li')];
const localMode=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('art')==='local';
const artwork=Object.freeze({gate:{url:'assets/b00-approved.png',alt:'畑の入口に立つ種袋の番人'},entry:{url:'assets/g01-key-visual-approved.png',alt:'小さなモンスターたちが収穫する農場'}});
let sceneKey=null, artEpoch=0;
const pico=PicoSupport.createPicoSupport();
const view=PicoSupport.createView({document,root:by('dialogue'),rescueRoot:by('stage')});
const speech=QuestV2.createBrowserSpeech({env:window,timeoutMs:12000});
const intro=[
 ["This is a farm. We’re busy. Please don’t get in the way.","ここは農場だよ。今は忙しいんだ。邪魔しないでね。"],
 ["Are you here to help? Then say three different crop words.","手伝いに来たの？ じゃあ、農作物の名前を英語で3つ、違うものを言ってね。"]
];
const clearLine=["Come in. They need help.","入っていいよ。みんな、手が足りないんだ。"];
let phase='intro', index=0, battle=null, bridge=null, session=null, generation=0;
let story=null, storyEvent=null, storyBusy=false, storySerial=0, storyCorrect=0, storySkipped=0;
const opening=window.S009Opening;
function makeStory(initialSnapshot){
 return QuestV2.createRunner(opening,{recognize:speech.recognize,cancelSpeech:speech.cancel,initialSnapshot});
}
function enterStory(){
 phase='opening';story=makeStory();storyEvent=null;
 sceneArt('entry','S009 収穫のはじまり');
 nextStory();
}
async function nextStory(){
 if(phase!=='opening'||storyBusy||!story)return;
 const currentRunner=story;storyBusy=true;
 try{
  const event=await currentRunner.advance();
  if(story!==currentRunner||phase!=='opening')return;
  storyEvent=event;storySerial++;
  if(event.type==='end')phase='opening-end';
  draw();
 }catch(error){
  if(story===currentRunner){phase='opening-error';draw();console.error(error);}
 }finally{if(story===currentRunner)storyBusy=false;}
}
function drawStory(){
 const prefix=battle.state().skipped?'農場バトル未クリア（発話なし）':'農場バトルクリア（3 / 3）';
 if(phase==='opening-end'||phase==='opening-error'){
  view.hide();by('dialogue').replaceChildren();by('dialogue').hidden=true;
  status.textContent=phase==='opening-error'?'009冒頭の読み込みに失敗しました。':
   prefix+'｜009 冒頭の検証はここまで：会話 '+storyCorrect+' / 2、発話せず進んだ設問 '+storySkipped;
  by('result-actions').hidden=false;
  return;
 }
 if(!storyEvent)return;
 status.textContent=prefix+'｜009 本編冒頭（試作）';
 if(storyEvent.type==='line'){
  view.render(pico.update({apiVersion:1,key:generation+'/opening/'+storySerial,mode:'story',
   english:storyEvent.speaker+': '+storyEvent.text,japanese:storyEvent.supportText||''}),act);
 }else if(storyEvent.type==='challenge'){
  const q=opening.challenges[storyEvent.id],v=story.state().question;
  view.render(pico.update({apiVersion:1,key:generation+'/opening/'+storyEvent.id,mode:'question',
   goalJa:q.goalJa,hints:q.hints,inlineRescue:true,
   speech:{state:v.state==='LISTENING'?'listening':'ready',recognizedText:v.recognizedText,feedbackJa:v.feedbackJa}}),act);
 }
}
async function actStory(type,revision){
 if(storyBusy||!pico.act(type,revision))return;
 if(storyEvent.type==='line'){if(type==='NEXT')await nextStory();else draw();return;}
 if(storyEvent.type!=='challenge')return;
 if(type==='OPEN_SUPPORT'){
  if(story.state().question.state==='LISTENING')story.stopSpeech();
  draw();
 }else if(type==='SKIP_QUESTION'){
  // V2 RETURNED intentionally ends the active runner. Resume at the next step
  // in this preview's in-memory cursor, without recording ACCEPT or writing a save.
  const cursor=story.snapshot();
  story.returnToAdventure();storySkipped++;
  story=makeStory({...cursor,index:cursor.index+1,status:'READY'});storyEvent=null;
  await nextStory();
 }else if(type==='REQUEST_SPEECH'){
  const runner=story,event=storyEvent;
  try{
   const pending=runner.talk();
   draw();
   const result=await pending;
   if(phase!=='opening'||story!==runner||storyEvent!==event||result.type==='stale')return;
   if(result.type==='accepted'){storyCorrect++;storyEvent=null;await nextStory();}
   else draw();
  }catch(error){
   if(story===runner&&storyEvent===event){phase='opening-error';draw();console.error(error);}
  }
 }
}
function showLine(name,line){
 view.render(pico.update({apiVersion:1,key:generation+'/'+phase+'/'+index,mode:'story',english:name+': '+line[0],japanese:line[1]}),act);
}
function sceneArt(key,label){
 if(sceneKey===key)return;
 sceneKey=key;
 const epoch=++artEpoch;
 art.textContent=label;art.setAttribute('aria-label',label);
 art.hidden=false;localArt.hidden=true;localArt.removeAttribute('src');
 if(!localMode)return;
 const selected=artwork[key], pending=new Image();
 pending.onload=()=>{
  if(epoch!==artEpoch)return;
  localArt.alt=selected.alt;localArt.src=selected.url;localArt.hidden=false;art.hidden=true;
 };
 pending.src=selected.url;
}
function drawHarvest(){
 harvest.hidden=!['battle','clear','skip'].includes(phase);
 const accepted=battle?.state().accepted??[];
 slots.forEach((li,n)=>{
  if(accepted[n])li.dataset.filled='true';else delete li.dataset.filled;
  li.querySelector('.slot-word').textContent=accepted[n]?.replace(/-/g,' ')??((n+1)+' 未回答');
 });
}
function draw(){
 drawHarvest();
 if(phase==='intro'){status.textContent='農場の入口';showLine('Scarecrow',intro[index]);return;}
 if(phase==='battle'){
  const s=battle.state();
  art.dataset.stage=String(s.graphicStage);
  status.textContent='ちがう単語：'+s.count+' / 3'+(s.accepted.length?'　'+s.accepted.map(word=>word.replace(/-/g,' ')).join(' ・ '):'');
  view.render(bridge.sync(),act);
  return;
 }
 if(phase==='clear'){status.textContent='バトルクリア：3 / 3';showLine('Scarecrow',clearLine);return;}
 if(phase==='skip'){status.textContent='発話なしで進みます。バトルはクリア扱いにしません。';showLine('Pico',["Let’s continue our adventure.","発話しなくても冒険は続けられるよ。"]);return;}
 if(phase.startsWith('opening'))drawStory();
}
function startBattle(){
 battle=FarmRules.createFarmBattle();
 bridge=MonsterPicoBridge.createBridge({battle,goalJa:FarmRules.goalJa,hints:FarmRules.hints,session:'s009/'+generation,inlineRescue:true});
 session=MonsterSpeechSession.createSpeechSession({battle,recognize:speech.recognize,cancelSpeech:speech.cancel,onChange:()=>{
  if(phase!=='battle')return;
  const result=battle.state();
  if(result.completed||result.skipped){
   session.dispose();session=null;bridge=null;phase=result.completed?'clear':'skip';
  }
  draw();
 }});
 phase='battle';draw();
}
function act(type,revision){
 if(phase==='opening'){void actStory(type,revision);return;}
 if(phase==='battle'){
  if(!bridge.act(type,revision))return;
  if(type==='REQUEST_SPEECH')session.speak();
  if(type==='OPEN_SUPPORT')draw();
  if(type==='SKIP_QUESTION')session.skip();
  return;
 }
 if(!pico.act(type,revision))return;
 if(type==='NEXT'){
  if(phase==='intro'&&++index>=intro.length){startBattle();return;}
  if(phase==='clear'||phase==='skip'){enterStory();return;}
 }
 draw();
}
function reset(){
 if(story?.state().status==='QUESTION')story.returnToAdventure();
 story=null;storyEvent=null;storyBusy=false;storySerial=0;storyCorrect=0;storySkipped=0;
 session?.dispose();session=null;battle=null;bridge=null;pico.reset();generation++;index=0;phase='intro';
 sceneArt('gate','畑の入口');art.dataset.stage='0';
 by('dialogue').hidden=false;by('result-actions').hidden=true;draw();
}
by('restart').addEventListener('click',reset);
window.addEventListener('pagehide',event=>{
 if(event.persisted&&session)session.cancel();else session?.dispose();
 if(phase==='opening'&&story?.state().question?.state==='LISTENING'){story.stopSpeech();if(event.persisted)draw();}
});
reset();
})();
