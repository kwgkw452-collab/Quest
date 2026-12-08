/* Pico Support 1.0.0 — no Story runner, storage, Judge or speech dependency. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PicoSupport=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='1.0.0',API_VERSION=1;
const EVENTS=Object.freeze({NEXT:'次へ',OPEN_SUPPORT:'ピコサポート',SHOW_ENGLISH:'英文を見る',SHOW_JAPANESE:'日本語を見る',REPLAY:'もう一度聞く',REQUEST_SPEECH:'話す',SKIP_QUESTION:'冒険に戻る'});
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const copy=x=>JSON.parse(JSON.stringify(x));
function validate(input){
 if(input?.apiVersion!==API_VERSION)throw Error('PICO_API_VERSION_MISMATCH');
 if(!['story','question','inactive'].includes(input.mode))throw Error('PICO_INVALID_MODE');
 if(typeof input.key!=='string'||!input.key)throw Error('PICO_CONTEXT_KEY_REQUIRED');
 if(input.mode==='story'&&typeof input.english!=='string')throw Error('PICO_ENGLISH_REQUIRED');
 if(input.mode==='question'){
  if(typeof input.goalJa!=='string'||!Array.isArray(input.hints)||input.hints.length!==3||input.hints.some(h=>typeof h!=='string'))throw Error('PICO_QUESTION_REQUIRES_GOAL_AND_THREE_HINTS');
  if(!['ready','listening'].includes(input.speech?.state))throw Error('PICO_INVALID_SPEECH_STATE');
 }
}
function createPicoSupport({onEvent=()=>{}}={}){
 let input=null,opened=false,language='en',stage=0,revision=0,screen=null,dismissedFeedback=false;
 const control=(type,disabled=false)=>({id:type,label:EVENTS[type],disabled,title:type==='REPLAY'?'音響凍結中':''});
 function project(){
  let model={kind:'inactive',text:'',secondary:'',buttons:[],rescue:null,threeRow:false,supportStage:0,displayMode:'normal'};
  if(input.mode==='story')model={...model,kind:opened?'story-support':'story',text:language==='ja'&&input.japanese?input.japanese:input.english,buttons:opened?[control('NEXT'),control('SHOW_ENGLISH'),control('SHOW_JAPANESE',!input.japanese),control('REPLAY',true)]:[control('NEXT'),control('OPEN_SUPPORT')]};
  if(input.mode==='question'){
   const listening=input.speech.state==='listening',hint=stage?'ピコ：'+input.hints[stage-1]:'',feedback=dismissedFeedback?'':input.speech.feedbackJa||'';
   model={...model,kind:'question',text:input.goalJa,secondary:input.notice||feedback||[hint,listening?'聞き取り中…':''].filter(Boolean).join('　'),buttons:[control('REQUEST_SPEECH',listening),control('OPEN_SUPPORT')],rescue:control('SKIP_QUESTION'),threeRow:!!(stage||feedback||input.notice),supportStage:stage,displayMode:input.notice?'notice':feedback?'feedback':listening?'listening':stage?'support':'normal'};
  }
  screen=freeze({...model,apiVersion:API_VERSION,version:VERSION,key:input.key,revision:++revision,dialogueHeight:model.threeRow?140:108});return screen;
 }
 function update(next){
  validate(next);const incoming=copy(next);
  if(!input||input.key!==incoming.key||input.mode!==incoming.mode){opened=false;language='en';stage=0;dismissedFeedback=false;}
  else if(JSON.stringify(input.speech)!==JSON.stringify(incoming.speech))dismissedFeedback=false;
  input=incoming;return project();
 }
 function act(type,lease=screen?.revision){
  if(!screen||lease!==screen.revision||![...screen.buttons,...(screen.rescue?[screen.rescue]:[])].some(b=>b.id===type&&!b.disabled))return null;
  if(type==='OPEN_SUPPORT'){if(input.mode==='story')opened=true;else{stage=Math.min(stage+1,3);dismissedFeedback=true;}}
  if(type==='SHOW_ENGLISH')language='en';if(type==='SHOW_JAPANESE')language='ja';
  const event=freeze({apiVersion:API_VERSION,type,key:input.key,revision:screen.revision});project();onEvent(event);return event;
 }
 return Object.freeze({update,act,screen:()=>screen,reset:()=>{input=null;screen=null;opened=false;language='en';stage=0;++revision;}});
}
function createView({document,root,rescueRoot}){
 if(!root||!rescueRoot)throw Error('PICO_MOUNT_REQUIRED');
 const rescue=document.createElement('button');rescue.id='question-return';rescue.dataset.picoRescue='';rescue.hidden=true;rescueRoot.append(rescue);let lease=0;
 function hide(){++lease;rescue.hidden=true;rescue.onclick=null;root.removeAttribute('data-pico-version');root.removeAttribute('data-support-stage');root.removeAttribute('data-display-mode');}
 function render(screen,onAction){
  const token=++lease;root.className='pico-dialogue '+(screen.threeRow?'threeRow':'twoRow');root.dataset.picoVersion=VERSION;root.dataset.supportStage=String(screen.supportStage);root.dataset.displayMode=screen.displayMode;root.replaceChildren();
  const text=document.createElement('div'),support=document.createElement('div'),actions=document.createElement('div');text.id='text';support.id='support';actions.id='actions';text.textContent=screen.text;support.textContent=screen.secondary;root.append(text,support,actions);
  const configure=(b,c)=>{b.textContent=c.label;b.disabled=c.disabled;b.title=c.title||'';b.dataset.command=c.id;b.onclick=()=>{if(token===lease&&b.isConnected&&!b.disabled)onAction(c.id,screen.revision);};};
  screen.buttons.forEach(c=>{const b=document.createElement('button');configure(b,c);actions.append(b);});rescue.hidden=!screen.rescue;rescue.onclick=null;if(screen.rescue)configure(rescue,screen.rescue);
 }
 return Object.freeze({render,hide,dispose:()=>{hide();rescue.remove();}});
}
return Object.freeze({VERSION,API_VERSION,EVENTS,createPicoSupport,createView});
});
