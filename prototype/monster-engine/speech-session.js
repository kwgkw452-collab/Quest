/* Recognition lifecycle only; no Pico DOM, Story cursor or persistent state. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.MonsterSpeechSession=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function createSpeechSession({battle,recognize,cancelSpeech=()=>{},onChange=()=>{},timeoutMs=15000}={}){
 if(!battle||typeof recognize!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<=0)throw Error('INVALID_MONSTER_SPEECH');
 let epoch=0,pending=null;
 function interrupt(){++epoch;const old=pending;pending=null;if(old){clearTimeout(old.timer);old.resolve({type:'stale'});}try{cancelSpeech();}catch{} }
 function speak(){
  if(pending||battle.state().phase!=='ready')return Promise.resolve({type:'ignored'});
  const token=++epoch;battle.listening();onChange();
  const promise=new Promise(resolve=>{
   const settle=result=>{if(token!==epoch||!pending)return;clearTimeout(pending.timer);pending=null;battle.observe(result);onChange();resolve({type:'observed',state:battle.state()});};
   pending={resolve,timer:setTimeout(()=>{settle({status:'timeout'});try{cancelSpeech();}catch{}},timeoutMs)};
   Promise.resolve().then(()=>token===epoch?recognize({attemptId:token}):{status:'cancelled'}).then(settle,()=>settle({status:'error'}));
  });
  return promise;
 }
 function cancel(){interrupt();if(battle.state().phase==='listening')battle.observe({status:'cancelled'});onChange();}
 function skip(){interrupt();battle.skip();onChange();}
 function dispose(){interrupt();battle.cancel();}
 return Object.freeze({speak,cancel,skip,dispose});
}
return Object.freeze({createSpeechSession});
});
