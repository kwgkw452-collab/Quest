'use strict';
// No legacy Audio/Voice scripts are loaded. Frozen ports are silent only in this isolated realm.
window.GameConfig={initialStoryId:'S888',autoSaveStepInterval:0};
const selected=new URLSearchParams(location.search).get('monster'),actions=document.getElementById('actions'),message=document.getElementById('message');
const speech=QuestV2.createBrowserSpeech({env:window});let pending=null;
const checkpointKey='quest.v2.monster-checkpoint.'+selected;
function snapshot(){const value=window.MonsterBattleManager?.getContext();if(value){value.graphicState=document.getElementById('monster').dataset.state||null;localStorage.setItem(checkpointKey,JSON.stringify(value));document.getElementById('state').textContent=JSON.stringify(value);}return value;}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;actions.append(b);}
window.AudioManager={playSe(){},stopBgm:async()=>{},playBgm(){}};
window.EffectManager={play:async()=>{},wait:ms=>new Promise(r=>setTimeout(r,ms)),setBattleDamage(){snapshot();},setBackground(){}};
window.__monsterGraphics=[];window.__decodedGraphics=[];
window.MonsterBattlePresenter={showMonster(monster,state){const asset=monster.image[state]||monster.image.normal;document.getElementById('monster').onload=()=>window.__decodedGraphics.push({state,asset,width:document.getElementById('monster').naturalWidth});document.getElementById('monster').src=new URL('../../'+asset,location.href).href;document.getElementById('monster').dataset.state=state;window.__monsterGraphics.push({state,asset});snapshot();}};
window.DialogManager={show(speaker,text){message.textContent=(speaker?speaker+'：':'')+text;snapshot();},showRecognized(text){document.getElementById('heard').textContent=text;},next(label){actions.replaceChildren();return new Promise(done=>button(label||'次へ',()=>{actions.replaceChildren();done();}));},choice(options){actions.replaceChildren();return new Promise(done=>options.forEach(o=>button(o.label,()=>done(o.value))));}};
window.CampManager={cancel(){},start:async()=>{throw Error('HOLD: formal Camp bridge not configured');}};
window.QuestionManager={start:async function(id){snapshot();const monster=MonsterBattleData.getMonster(selected),q=QuestionDatabase.get(id);message.textContent=q.prompt;actions.replaceChildren();
 return new Promise(done=>{pending=done;const interrupt=()=>{if(pending!==done)return;MonsterBattleManager.cancel();const end=pending;pending=null;end?.({status:'cancelled'});};button('話す',async()=>{actions.replaceChildren();button('中断',interrupt);const r=await speech.recognize();if(pending!==done)return;const end=done;pending=null;actions.replaceChildren();
 const canonical=r.status==='final'?MonsterBattleData.canonicalAnswer(monster,r.text):null;
 end(r.status==='final'?{status:canonical?'success':'failure',answer:r.text}:{status:'speech-failure',error:r.status});});button('中断',interrupt);});},cancel(){speech.cancel();}};
window.startExistingMonster=async function(){
 if(!/^m002$/.test(selected)){message.textContent='HOLD: unsupported Monster contract';return;}
 let prior;try{prior=JSON.parse(localStorage.getItem(checkpointKey)||'null');if(prior&&(prior.monsterId!==selected||!Array.isArray(prior.acceptedAnswers)||prior.hitCount!==prior.acceptedAnswers.length||new Set(prior.acceptedAnswers).size!==prior.acceptedAnswers.length||!Number.isInteger(prior.failureCount)||prior.failureCount<0))throw Error('invalid checkpoint');}catch{message.textContent='HOLD: 保存状態が不正です。元データは保持します。';return;}
 if(prior?.cleared){const monster=MonsterBattleData.getMonster(selected);MonsterBattlePresenter.showMonster(monster,monster.battle.graphicFlow.complete||'defeated');message.textContent='浄化完了（保存済み）';document.getElementById('state').textContent=JSON.stringify(prior);window.parent.postMessage({type:'quest-monster-complete',result:prior},location.origin);return;}
 if(prior&&!prior.cleared&&(prior.acceptedAnswers?.length||prior.failureCount)){const monster=MonsterBattleData.getMonster(selected);if(monster.image[prior.graphicState])MonsterBattlePresenter.showMonster(monster,prior.graphicState);message.textContent='HOLD: 保存された途中進捗があります。既存管理器には状態復元APIがなく、無断で進捗をリセットしません。';document.getElementById('state').textContent=JSON.stringify(prior);return;}
 try{const result=await MonsterBattleManager.start(selected);snapshot();message.textContent=result.cleared?'浄化完了':'中断しました';window.parent.postMessage({type:'quest-monster-complete',result},location.origin);}
 catch(e){message.textContent=String(e);snapshot();}
};
