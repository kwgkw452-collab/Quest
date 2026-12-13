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
   model={...model,kind:'question',text:input.goalJa,secondary:input.notice||feedback||[hint,listening?'聞き取り中…':''].filter(Boolean).join('　'),buttons:[control('REQUEST_SPEECH',listening),control('OPEN_SUPPORT'),...(input.inlineRescue?[control('SKIP_QUESTION')]:[])],rescue:input.inlineRescue?null:control('SKIP_QUESTION'),threeRow:!!(stage||feedback||input.notice),supportStage:stage,displayMode:input.notice?'notice':feedback?'feedback':listening?'listening':stage?'support':'normal'};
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
 const win=document.defaultView,anchor=document.createComment('Pico stage origin'),dialogueAnchor=document.createComment('Pico dialogue origin'),layout=document.createElement('section'),console=document.createElement('section'),rail=document.createElement('div'),rescue=document.createElement('button');
 rescueRoot.before(anchor);root.before(dialogueAnchor);anchor.after(layout);layout.dataset.picoOperationLayout='';console.dataset.picoConsole='';rail.dataset.picoRescueRow='';rescueRoot.dataset.picoStage='';layout.append(rescueRoot,console);console.append(rail);rail.append(rescue);
 rescue.id='question-return';rescue.dataset.picoRescue='';rescue.dataset.picoPlacement='console';rescue.hidden=true;console.hidden=true;
 let lease=0,active=false,frame=0,dialogueHeight=108,savedStyle=null;
 const owned=['width','margin-top','margin-right','margin-bottom','margin-left'];
 function size(){
  frame=0;if(!active)return;
  const height=win.visualViewport?.height||win.innerHeight,row=rescue.getBoundingClientRect().height+16;
  // Fit Graphic + the complete console at page start; scrolling never chooses a button position.
  layout.style.setProperty('--pico-operation-max-width',Math.max(1,height-row-26-4)*1560/(720+dialogueHeight)+'px');
 }
 function schedule(){if(active&&!frame)frame=win.requestAnimationFrame(size);}
 const observer=new win.ResizeObserver(schedule);observer.observe(rescueRoot);observer.observe(rescue);
 win.addEventListener('resize',schedule);win.visualViewport?.addEventListener('resize',schedule);
 function restore(){
  if(dialogueAnchor.parentNode)dialogueAnchor.after(root);
  if(savedStyle){for(const [name,value,priority]of savedStyle){if(value)rescueRoot.style.setProperty(name,value,priority);else rescueRoot.style.removeProperty(name);}savedStyle=null;}
  if(anchor.parentNode&&anchor.nextSibling!==layout)anchor.after(layout);
 }
 function hide(){++lease;active=false;if(frame)win.cancelAnimationFrame(frame);frame=0;rescue.hidden=true;console.hidden=true;rescue.onclick=null;layout.removeAttribute('data-question');restore();root.removeAttribute('data-pico-version');root.removeAttribute('data-support-stage');root.removeAttribute('data-display-mode');}
 function render(screen,onAction){
  const token=++lease;root.className='pico-dialogue '+(screen.threeRow?'threeRow':'twoRow');root.dataset.picoVersion=VERSION;root.dataset.supportStage=String(screen.supportStage);root.dataset.displayMode=screen.displayMode;root.replaceChildren();
  const text=document.createElement('div'),support=document.createElement('div'),actions=document.createElement('div');text.id='text';support.id='support';actions.id='actions';text.textContent=screen.text;support.textContent=screen.secondary;root.append(text,support,actions);
  const configure=(b,c)=>{b.textContent=c.label;b.disabled=c.disabled;b.title=c.title||'';b.dataset.command=c.id;b.onclick=()=>{if(token===lease&&b.isConnected&&!b.disabled)onAction(c.id,screen.revision);};};
  screen.buttons.forEach(c=>{const b=document.createElement('button');configure(b,c);actions.append(b);});rescue.hidden=!screen.rescue;console.hidden=!screen.rescue;rescue.onclick=null;active=!!screen.rescue;
  if(active){
   if(!savedStyle)savedStyle=owned.map(name=>[name,rescueRoot.style.getPropertyValue(name),rescueRoot.style.getPropertyPriority(name)]);
   layout.dataset.question='';if(document.body.firstElementChild!==layout)document.body.prepend(layout);console.prepend(root);
   rescueRoot.style.width='min(calc(100% - 18px),1558px,var(--pico-operation-max-width,1558px))';rescueRoot.style.margin='8px auto 0';
   dialogueHeight=screen.dialogueHeight;configure(rescue,screen.rescue);size();
  }else{layout.removeAttribute('data-question');restore();}
 }
 function dispose(){hide();observer.disconnect();win.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('resize',schedule);rescue.remove();console.remove();if(layout.parentNode)layout.replaceWith(rescueRoot);rescueRoot.removeAttribute('data-pico-stage');anchor.remove();dialogueAnchor.remove();}
 return Object.freeze({render,hide,dispose});
}
return Object.freeze({VERSION,API_VERSION,EVENTS,createPicoSupport,createView});
});
