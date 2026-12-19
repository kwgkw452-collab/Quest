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
 harvest.hidden=!['battle','clear','skip','entry'].includes(phase);
 const accepted=battle?.state().accepted??[];
 slots.forEach((li,n)=>{
  if(accepted[n])li.dataset.filled='true';else delete li.dataset.filled;
  li.querySelector('.slot-word').textContent=accepted[n]??((n+1)+' 未回答');
 });
}
function draw(){
 drawHarvest();
 if(phase==='intro'){status.textContent='農場の入口';showLine('Scarecrow',intro[index]);return;}
 if(phase==='battle'){
  const s=battle.state();
  art.dataset.stage=String(s.graphicStage);
  status.textContent='ちがう単語：'+s.count+' / 3'+(s.accepted.length?'　'+s.accepted.join(' ・ '):'');
  view.render(bridge.sync(),act);
  return;
 }
 if(phase==='clear'){status.textContent='バトルクリア：3 / 3';showLine('Scarecrow',clearLine);return;}
 if(phase==='skip'){status.textContent='発話なしで進みます。バトルはクリア扱いにしません。';showLine('Pico',["Let’s continue our adventure.","発話しなくても冒険は続けられるよ。"]);return;}
 if(phase==='entry'){
  sceneArt('entry','S009 本編入口');
  view.hide();by('dialogue').replaceChildren();
  by('dialogue').hidden=true;
  status.textContent=(battle.state().skipped?'未クリア（発話なし）｜':'クリア（3 / 3）｜')+'S009 本編入口（ここまでがバトル検証版）';
  by('result-actions').hidden=false;
 }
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
  if(phase==='clear'||phase==='skip')phase='entry';
 }
 draw();
}
function reset(){
 session?.dispose();session=null;battle=null;bridge=null;pico.reset();generation++;index=0;phase='intro';
 sceneArt('gate','畑の入口');art.dataset.stage='0';
 by('dialogue').hidden=false;by('result-actions').hidden=true;draw();
}
by('restart').addEventListener('click',reset);
window.addEventListener('pagehide',event=>{if(event.persisted&&session)session.cancel();else session?.dispose();});
reset();
})();
