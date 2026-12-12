// Generated from certified PR #61 sources by build.cjs.
export function createCertifiedPicoRenderer(view, hooks) {
const {next,error}=hooks;
const {talk,stop,support,rescue}=hooks;
const setText=(main,secondary='')=>{view.text.textContent=main;view.support.textContent=secondary;};
const clearButtons=()=>view.actions.replaceChildren();
const addButton=(label,action)=>{const b=document.createElement('button');b.textContent=label;b.addEventListener('click',action);view.actions.append(b);return b;};

const questionActions={
 talk:['話す',talk], stop:['聞き取りをやめる',stop],
 support:['ピコサポート',support], return:['冒険に戻る',rescue],
};
function paintQuestion(v){
 view.dialogue.className=v.layoutMode;
 setText(v.goalJa,v.displayText);
 view.support.scrollTop=0;
 clearButtons();
 for(const action of v.actions){
  const [label,handle]=questionActions[action];
  addButton(label,()=>{try{handle();}catch(e){error(e);}});
 }
}
function paintDialogueLine(event){
 const english=(event.speaker?event.speaker+'：':'')+event.text;
 const japanese=event.supportText||'';
 let opened=false;
 function display(language){
  view.dialogue.className='twoRow';
  setText(language==='ja'&&japanese?japanese:english,'');
  clearButtons();
  addButton('次へ',()=>void next());
  if(!opened){addButton('ピコサポート',()=>{opened=true;display('en');});return;}
  addButton('英文を見る',()=>display('en'));
  const jp=addButton('日本語を見る',()=>display('ja'));
  jp.disabled=!japanese;
  const replay=addButton('もう一度聞く',()=>{});
  replay.disabled=true;
  replay.title='音響凍結中';
 }
 display('en');
}

return {paintQuestion,paintDialogueLine,setText,clearButtons,addButton};
}
const localJudge=window.QuestV2.judge;
export function createCommunication(q,{recognize,judge=localJudge,cancelSpeech}={}){
 let stage=0,state='READY',attempt=0,active=0,feedback=null;
 const view=()=>{
  const supportText=stage?q.hints[stage-1]:null;
  const listening=state==='LISTENING';
  const displayMode=listening?'listening':feedback?'feedback':supportText?'support':'normal';
  const help=supportText?'ピコ：'+supportText:'';
  const displayText=feedback?.feedbackJa??[help,listening?'聞き取り中…':''].filter(Boolean).join('　');
  return {
   state,
   goalJa:q.goalJa,
   supportStage:stage,
   supportText,
   recognizedText:feedback?.recognizedText??null,
   feedbackJa:feedback?.feedbackJa??null,
   displayMode,
   displayText,
   layoutMode:(supportText||feedback)?'threeRow':'twoRow',
   actions:state==='LISTENING'?['stop','support','return']:state==='READY'?['talk','support','return']:[],
  };
 };
 function support(){if(state!=='READY')throw Error('NOT_READY');feedback=null;stage=Math.min(stage+1,3);return view();}
 // User may open Pico Support even if Safari's ASR is still listening.
 // Invalidate the pending attempt without cancelling the question itself.
 function stopListening(){
  if(state!=='LISTENING')return view();
  active=++attempt;state='READY';
  try{cancelSpeech?.();}catch{}
  feedback=null;
  return view();
 }
 function cancel(){active=++attempt;state='CANCELLED';cancelSpeech?.();return view();}
 async function speak(){if(state!=='READY')throw Error('NOT_READY');if(typeof recognize!=='function')throw Error('NO_RECOGNIZER');
  state='LISTENING';feedback=null;const token=++attempt;active=token;let r;
  try{r=await recognize({attemptId:token});}catch(e){r={status:'error',reason:String(e)};}
  if(active!==token||state==='CANCELLED')return {type:'stale',view:view()};
  if(r?.status!=='final'||!r.text){state='READY';feedback={feedbackJa:r?.status==='permission-denied'?'マイクの許可を確認してください。':r?.status==='unsupported'?'このブラウザは音声認識に対応していません。':r?.status==='timeout'?'聞き取り時間を超えたピコ。もう一度話してみよう。':'うまく聞き取れなかったピコ。'};return {type:'no-speech',view:view()};}
  let answer;try{answer=await judge(q.rule||{accept:q.accept||[]},r.text);}catch(e){if(active!==token||state==='CANCELLED')return {type:'stale',view:view()};state='READY';throw e;}
  if(active!==token||state==='CANCELLED')return {type:'stale',view:view()};
  const decision=typeof answer==='string'?answer:answer?.decision;
  if(decision==='ACCEPT'){state='ACCEPTED';return {type:'accepted',view:view(),recognizedText:r.text};}
  state='READY';feedback={recognizedText:r.text,feedbackJa:`${r.text} と聞こえたよ。もう一度話してみよう。`};return {type:decision==='UNKNOWN'?'unknown':'rejected',view:view()};
 }
 return {view,support,stopListening,cancel,speak};
}
