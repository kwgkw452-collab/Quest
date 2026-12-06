(function(){'use strict';
const api=window.QuestV2;
const release=JSON.parse(document.getElementById('runtime-lock').textContent);
async function readLockedJSON(relative){
 const expected=release.files[relative];
 if(!expected)throw Error('UNREGISTERED_RELEASE_DATA:'+relative);
 const response=await fetch(new URL(relative,location.href),{cache:'no-store'});
 if(!response.ok)throw Error('RELEASE_FETCH_FAILED:'+response.status);
 const bytes=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==expected)throw Error('RELEASE_DATA_MISMATCH:'+relative);
 const record=document.getElementById('runtime-lock');
 const loaded=JSON.parse(record.dataset.loaded||'[]');
 loaded.push({url:response.url,sha256:digest});record.dataset.loaded=JSON.stringify(loaded);
 return JSON.parse(new TextDecoder().decode(bytes));
}
const view={backdrop:document.getElementById('backdrop'),dialogue:document.getElementById('dialogue'),text:document.getElementById('text'),support:document.getElementById('support'),actions:document.getElementById('actions'),questionReturn:document.getElementById('question-return'),status:document.getElementById('status'),log:document.getElementById('log'),select:document.getElementById('story-select')};
// Stage and its independent rescue control share one viewport-sized surface.
// Scrolling an individual dialogue button must not strand rescue off-screen.
const surface=document.createElement('div'),stage=view.dialogue.closest('.game');
surface.className='play-surface';
stage.before(surface);
surface.append(stage,view.questionReturn);
view.questionReturn.removeAttribute('style');
let catalog=[],runner=null,store=null,recognizer=null,documentCursor=0,documentLanguage='en',lastSceneAsset=null,sessionEpoch=0,advanceBusy=false,speechRequest=0,controlsEpoch=0;
const revealQuestionSurface=()=>{if(runner?.state().status==='QUESTION')surface.scrollIntoView({block:'nearest',inline:'nearest'});};
new ResizeObserver(revealQuestionSurface).observe(surface);
window.addEventListener('resize',revealQuestionSurface);
const showStatus=s=>{view.status.textContent=s;};
const setText=(main,secondary='')=>{view.text.textContent=main;view.support.textContent=secondary;};
// Retire every rendered control, including captured utility callbacks, on repaint.
const clearButtons=()=>{++controlsEpoch;view.actions.replaceChildren();view.questionReturn.hidden=true;view.questionReturn.onclick=null;};
const addButton=(label,action)=>{const generation=controlsEpoch,b=document.createElement('button');b.textContent=label;b.addEventListener('click',()=>{if(generation===controlsEpoch&&b.isConnected&&!b.disabled)action();});view.actions.append(b);return b;};
const report=e=>{view.log.textContent+=JSON.stringify(e)+'\n';view.log.scrollTop=view.log.scrollHeight;};
const error=e=>{report({error:String(e)});setText('エラー：'+String(e?.message||e));clearButtons();addButton('保存地点から再試行',()=>void reset(true));};
function setBackdrop(asset){
 if(typeof asset!=='string'||!/^images\/\d{3}\/[\w./-]+\.png(?:\?v=[\w.-]+)?$/.test(asset)||asset.split('?')[0].split('/').includes('..')){report({warning:'INVALID_ASSET',asset});return;}
 view.backdrop.style.backgroundImage='url("'+new URL('../../'+asset,location.href).href+'")';
 view.backdrop.setAttribute('aria-label',asset);
}
function lastBackdropBeforeCursor(pack,snapshot){
 if(!snapshot||!Array.isArray(pack.sceneOrder))return null;
 const last=pack.sceneOrder.indexOf(snapshot.scene);
 if(last<0)return null;
 let backdrop=null;
 for(let n=0;n<=last;n++){
  const name=pack.sceneOrder[n],steps=pack.scenes[name]?.steps||[];
  const limit=n===last?Math.min(snapshot.index,steps.length):steps.length;
  for(let i=0;i<limit;i++)if(steps[i]?.type==='scene')backdrop=steps[i].asset;
 }
 return backdrop;
}
// PR #59: the communication view owns the available actions.
// Keep the approved two in-game slots; return uses the existing utility control.
const questionActions={
 talk:['話す',()=>void speech()],
 stop:['話す',null],
 support:['ピコサポート',()=>{interruptSpeech();paint(runner.support());}],
 return:['冒険に戻る',()=>{++speechRequest;paint(runner.leaveQuestion());}]
};
function paintQuestion(v){
 view.dialogue.className=v.layoutMode;
 setText(v.goalJa,v.displayText);
 view.support.scrollTop=0;
 clearButtons();
 const owner=runner,epoch=sessionEpoch,generation=controlsEpoch,cursor=owner.state();
 const isCurrent=()=>{
  if(epoch!==sessionEpoch||owner!==runner||generation!==controlsEpoch)return false;
  const state=owner.state();
  return state.status==='QUESTION'&&state.scene===cursor.scene&&state.index===cursor.index;
 };
 // Preserve PR #59's declared action ownership, with rescue outside the Stage.
 for(const action of v.actions){
  const pair=questionActions[action];
  if(!pair)continue;
  const [label,handler]=pair;
  const invoke=()=>{if(!isCurrent()||!handler||(action==='return'&&view.questionReturn.onclick!==invoke))return;try{handler();}catch(e){error(e);}};
  if(action==='return'){
   view.questionReturn.textContent=label;
   view.questionReturn.onclick=invoke;
   view.questionReturn.hidden=false;
  }else{
   const button=addButton(label,invoke);
   button.disabled=!handler;
  }
 }
 revealQuestionSurface();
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
function showDocument(content){
 const lines=Array.isArray(content.lines)?content.lines:[];
 if(!lines.length){setText(content.title||'文書',(content.body||[]).join('\n'));clearButtons();addButton('読み終えた',()=>{runner.documentDone();if(lastSceneAsset)setBackdrop(lastSceneAsset);void next();});return;}
 const item=lines[documentCursor];
 const line=documentLanguage==='ja'?item.japanese:item.english;
 setText((content.title||'文書')+' ('+(documentCursor+1)+' / '+lines.length+')',line||'');
 clearButtons();
 addButton(documentLanguage==='en'?'日本語':'English',()=>{documentLanguage=documentLanguage==='en'?'ja':'en';report({type:'document-language',language:documentLanguage,index:documentCursor});showDocument(content);});
 if(documentCursor<lines.length-1)addButton('次の文',()=>{documentCursor++;report({type:'document-page',index:documentCursor});showDocument(content);});
 else addButton('読み終えた',()=>{runner.documentDone();documentCursor=0;documentLanguage='en';if(lastSceneAsset)setBackdrop(lastSceneAsset);void next();});
 addButton('冒険に戻る',()=>paint(runner.returnToAdventure()));
}
function checkpoint(event){
 if(!runner||!store||!['line','accepted','complete','document-complete','question-left'].includes(event.type))return;
 const snapshot=runner.snapshot();
 if(snapshot.status!=='READY')return;
 try{store.write(snapshot);}catch(e){report({warning:'CHECKPOINT_FAILED',reason:String(e?.message||e)});}
}
function paint(event){
 report(event);if(event.type==='stale')return;checkpoint(event);
 const state=runner.state();
 showStatus('Scene: '+state.scene+' / '+state.status+' / マイク: '+(recognizer.isSupported()?'対応':'非対応')+' / 音楽・Voice: OFF');
 if(event.type==='line'){paintDialogueLine(event);return;}
 if(state.status==='QUESTION'){paintQuestion(state.question);return;}
 view.dialogue.className='twoRow';clearButtons();
 if(state.status==='BATTLE'&&['battle','accepted','rejected','no-speech'].includes(event.type)){setText(event.view?.prompt||state.battle?.prompt||'単語を言おう',event.view?.feedback||'');addButton('英単語を話す',()=>void speech());addButton('冒険に戻る',()=>paint(runner.returnToAdventure()));}
 else if(event.type==='document'){documentCursor=0;documentLanguage='en';if(event.content.card)setBackdrop(event.content.card);showDocument(event.content);}
 // Accepted Communication goes straight to the next authored dialogue.
 // No extra success screen or extra Next tap. A vocabulary Battle's intermediate
 // accepted word is handled above while status is still BATTLE; only completion advances.
 else if(event.type==='accepted'||event.type==='complete'||event.type==='document-complete'||event.type==='question-left'){
  void next();
 }
 else if(event.type==='end'){setText('このStoryをクリアしました。',JSON.stringify(event.flags));}
 else if(event.type==='return'){setText('冒険に戻りました。','再開するStoryを選択できます。保存地点がある場合は、そこから再開します。');addButton('冒険を再開',()=>void reset(true));addButton('最初からやり直す',()=>void reset(false));}
 else {setText('処理状態：'+event.type);if(state.status==='READY')addButton('次へ',()=>void next());}
}
async function next(){const epoch=sessionEpoch,current=runner;if(!current||advanceBusy)return;advanceBusy=true;clearButtons();try{const event=await current.advance();if(epoch===sessionEpoch&&current===runner)paint(event);}catch(e){if(epoch===sessionEpoch&&current===runner)error(e);}finally{if(epoch===sessionEpoch&&current===runner)advanceBusy=false;}}
function interruptSpeech(){
 // A support/return tap must be usable even if browser recognition never fires onend.
 const current=runner;
 if(!current||current.state().status!=='QUESTION')return;
 ++speechRequest;
 current.stopSpeech();
}
async function speech(){
 const epoch=sessionEpoch,current=runner;
 if(!current||current.state().question?.state==='LISTENING'||current.state().battle?.status==='LISTENING')return;
 const request=++speechRequest;
 try{
  const pending=current.talk();
  const question=current.state().question;
  if(question)paintQuestion(question);
  else{clearButtons();setText('聞き取り中…');}
  const event=await pending;
  if(epoch===sessionEpoch&&current===runner&&request===speechRequest)paint(event);
 }catch(e){
  if(epoch===sessionEpoch&&current===runner&&request===speechRequest)error(e);
 }
}
async function reset(resume){
 const epoch=++sessionEpoch;
 ++speechRequest;
 advanceBusy=false;
 const previousRecognizer=recognizer;
 // A Story change invalidates old controls before the new pack finishes loading.
 runner=null;store=null;recognizer=null;
 view.log.textContent='';
 clearButtons();setText('Storyを読み込み中…');
 showStatus('Story: LOADING / 音楽・Voice: OFF');
 view.dialogue.className='';
 view.backdrop.style.backgroundImage='';
 view.backdrop.removeAttribute('aria-label');
 lastSceneAsset=null;documentCursor=0;documentLanguage='en';
 try{
  await previousRecognizer?.cancel();
  const entry=catalog.find(x=>x.id===view.select.value);if(!entry)throw Error('STORY_NOT_REGISTERED');
  const data=await readLockedJSON('./stories/'+entry.path.replace(/^\.\//,''));
  if(epoch!==sessionEpoch)return;
  if(data.id!==entry.id)throw Error('CATALOG_ID_MISMATCH');
  const storage=(()=>{try{return window.localStorage;}catch{return null;}})();
  store=api.createSaveStore({storage,key:'quest.v2.test.'+entry.id});
  // Common V2 is audio-free until S015. Speech recognition is not Audio/Voice playback.
   recognizer=api.createBrowserSpeech({env:window});
  let savedSnapshot=resume?(store.read()||undefined):undefined;
  if(resume&&!savedSnapshot&&storage&&entry.legacySave!==false){
   const raw=storage.getItem(api.LEGACY_KEY);
   if(raw&&JSON.parse(raw).progress?.currentStoryId===entry.id){
    const mapping=await readLockedJSON('./stories/'+entry.path.replace(/story\.json$/,'legacy-cursors.json').replace(/^\.\//,''));
    if(epoch!==sessionEpoch)return;
    savedSnapshot=api.legacySnapshot(storage,data,mapping);
   }
  }
  runner=api.createRunner(data,{recognize:options=>recognizer.recognize({...options,settleOnTerminalEvent:runner.state().status==='QUESTION'}),cancelSpeech:recognizer.cancel,storage:store,onEvent:(event)=>{if(epoch!==sessionEpoch)return;if(event.type==='scene'&&event.asset){lastSceneAsset=event.asset;setBackdrop(event.asset);}},initialSnapshot:savedSnapshot});
  if(!resume)store.clear();
  view.backdrop.style.backgroundImage='';lastSceneAsset=null;documentCursor=0;documentLanguage='en';
  const restored=lastBackdropBeforeCursor(data,savedSnapshot);
  if(restored){lastSceneAsset=restored;setBackdrop(restored);}
  await next();
 }catch(e){if(epoch===sessionEpoch)error(e);}
}
async function start(){
 try{
  const data=await readLockedJSON('./stories/catalog.json');catalog=data.stories||[];
  view.select.replaceChildren();
  for(const entry of catalog){const option=document.createElement('option');option.value=entry.id;option.textContent=entry.id+' — '+entry.status;view.select.append(option);}
  const requested=new URLSearchParams(location.search).get('story');
  if(requested&&!catalog.some(x=>x.id===requested))throw Error('STORY_NOT_REGISTERED:'+requested);
  if(requested)view.select.value=requested;
  view.select.addEventListener('change',()=>void reset(true));
  document.getElementById('restart').onclick=()=>void reset(false);
  document.getElementById('resume').onclick=()=>void reset(true);
  await reset(true);
 }catch(e){error(e);}
}
void start();
})();
