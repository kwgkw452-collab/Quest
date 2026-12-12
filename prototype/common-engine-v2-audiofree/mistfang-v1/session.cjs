/* New Mistfang-specific orchestration. No PR50 implementation is used. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('../runner.cjs'),require('../judge.cjs'));else root.MistfangNew=factory(root.QuestV2,root.QuestV2);})(typeof globalThis!=='undefined'?globalThis:this,function(core,judge){
'use strict';
const {createRunner}=core,{normalize}=judge;
function createStore({storage,locks,words,introLength,endingLength,prefix='quest.mistfang.fresh-v1.'}){
 if(!storage||!locks||typeof locks.request!=='function')throw Error('SAFE_STORAGE_UNAVAILABLE');
 const allowed=new Set(words),lock=prefix+'write';
 function read(){
  let intro=0,ending=0,handoff=false,corrupt=0;const accepted=new Set();
  for(let i=0;i<storage.length;i++){
   const key=storage.key(i);if(!key?.startsWith(prefix))continue;
   try{
    const e=JSON.parse(storage.getItem(key));if(e?.schemaVersion!==1)throw Error();
    if(e.kind==='intro'&&Number.isInteger(e.value)&&e.value>=1&&e.value<=introLength&&key===prefix+'intro.'+e.value)intro=Math.max(intro,e.value);
    else if(e.kind==='ending'&&Number.isInteger(e.value)&&e.value>=1&&e.value<=endingLength&&key===prefix+'ending.'+e.value)ending=Math.max(ending,e.value);
    else if(e.kind==='word'&&allowed.has(e.value)&&key===prefix+'word.'+e.value)accepted.add(e.value);
    else if(e.kind==='handoff'&&e.value===true&&key===prefix+'handoff')handoff=true;
    else throw Error();
   }catch{corrupt++;}
  }
  const found=words.filter(w=>accepted.has(w)).slice(0,3),score=found.length;
  const phase=intro<introLength?'intro':score<3?'battle':ending<endingLength?'ending':'complete';
  return {phase,intro,ending,accepted:found,score,graphic:phase==='intro'?0:score,handoff,corrupt};
 }
 function put(kind,value){storage.setItem(prefix+kind+(kind==='handoff'?'':'.'+value),JSON.stringify({schemaVersion:1,kind,value}));}
 const transact=fn=>locks.request(lock,()=>fn(read()));
 async function next(phase,cursor){return transact(s=>{
  if(s.phase!==phase||s[phase]!==cursor)return {type:'stale',state:s};
  if(!['intro','ending'].includes(phase))return {type:'stale',state:s};
  put(phase,cursor+1);return {type:'next',state:read()};
 });}
 async function accept(text){return transact(s=>{
  if(s.phase!=='battle')return {type:'stale',state:s};
  const word=normalize(text);
  if(!allowed.has(word))return {type:'wrong',state:s};
  if(s.accepted.includes(word))return {type:'duplicate',word,state:s};
  put('word',word);return {type:'accepted',word,state:read()};
 });}
 async function handoff(){return transact(s=>{if(s.phase!=='complete')return {type:'stale',state:s};put('handoff',true);return {type:'handoff',state:read()};});}
 return Object.freeze({prefix,read,next,accept,handoff});
}
function createSession({story,store,speech,onChange=()=>{},onEvent=()=>{}}){
 let current=null,renderEpoch=0,speechEpoch=0,listening=false,feedback='';
 const rows=name=>story.scenes[name].steps.filter(s=>s.type==='line');
 async function lineAt(phase,cursor){
  const index=story.scenes[phase].steps.findIndex((s,i,a)=>s.type==='line'&&a.slice(0,i).filter(x=>x.type==='line').length===cursor);
  const runner=createRunner(story,{initialSnapshot:{schemaVersion:1,storyId:story.id,scene:phase,index,status:'READY',flags:{}}});
  return runner.advance();
 }
 async function refresh(){
  const epoch=++renderEpoch,state=store.read();
  if(state.phase!=='battle'&&listening){listening=false;++speechEpoch;speech.cancel();}
  const line=['intro','ending'].includes(state.phase)?await lineAt(state.phase,state[state.phase]):null;
  if(epoch!==renderEpoch)return current;
  current={...state,line,listening,feedback};onChange(current);return current;
 }
 async function next(phase,cursor){const result=await store.next(phase,cursor);feedback='';onEvent(result);return refresh();}
 async function speak(){
  if(listening||store.read().phase!=='battle')return;
  const token=++speechEpoch;listening=true;feedback='';await refresh();let result;
  try{result=await speech.recognize();}catch{result={status:'error'};}
  if(token!==speechEpoch||!listening)return {type:'stale'};
  listening=false;
  if(result?.status!=='final'||!result.text){feedback=result?.status==='permission-denied'?'マイクの許可を確認してね。':'うまく聞き取れなかったよ。もう一度話してね。';onEvent({type:'recognition-failure',status:result?.status});return refresh();}
  const decision=await store.accept(result.text);
  feedback=decision.type==='wrong'?'天気に関係する単語を1つ、英語で言ってね。':decision.type==='duplicate'?'その単語はもう答えたよ。別の単語を言ってね。':decision.type==='accepted'?'いいね！ '+decision.word:'';
  onEvent({...decision,type:'answer',decision:decision.type,recognized:result.text});await refresh();return decision;
 }
 async function handoff(){const result=await store.handoff();onEvent(result);await refresh();return result.type==='handoff';}
 function dispose(){++renderEpoch;++speechEpoch;listening=false;speech.cancel();}
 return Object.freeze({refresh,next,speak,handoff,dispose,view:()=>current,introLength:rows('intro').length,endingLength:rows('ending').length});
}
return Object.freeze({createStore,createSession});
});
