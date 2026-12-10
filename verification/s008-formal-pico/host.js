/* Acceptance-only presentation adapter. All gameplay/Pico state remains in fixed PR73. */
(async function(){'use strict';
const BASE=new URL('../../',location.href).href;
const api=window.QuestV2,dm=window.DialogManager,by=id=>document.getElementById(id),box=by('dialogue-box');
const telemetry={sourceSHA:'1b3b4b0dca193a60fc3a78abf4cf708182d8f065',storySourceSHA:'31d5a6e89abf97d5ef9401fb54f3a3f1a421c3a4',judgeSourceSHA:'d2c416eed157180e90ab922fae8bfd7cb96579f3',events:[],screen:null};window.S008Acceptance=telemetry;
by('opening-layer').classList.add('hidden');
await StoryEvents.emit('story:enter',{story:{id:'S008'}});
dm.init({dialogueBox:box,speaker:by('speaker'),message:by('message'),recognizedText:by('recognized-text'),controls:by('controls')});
let revision=0;
function render(screen,dispatch){
 const lease=++revision;telemetry.screen=screen;
 const expanded=screen.kind==='question'&&(screen.threeRow||screen.supportStage>0||screen.displayMode==='listening');
 if(screen.kind==='question'){
  // Once Pico Support was opened for this question, retain the 140px
  // layout through listening and feedback until the next question.
  const support=screen.supportStage>0;
  dm.showCommunication('',screen.secondary||'',screen.text,{feedback:screen.displayMode==='feedback',support});
  box.classList.toggle('communication-has-explanation',expanded);
 }else dm.show('',[screen.text,screen.secondary].filter(Boolean).join('\n'));
 box.dataset.screen=screen.kind;box.dataset.dialogueHeight=String(expanded?140:108);
 for(const control of [...screen.buttons,...(screen.rescue?[screen.rescue]:[])]){
  const button=dm.addControl(control.label,()=>{if(lease===revision&&!button.disabled)void dispatch(control.id);},{disabled:control.disabled});
  button.dataset.command=control.id;button.title=control.title||'';
  if(control.id==='SKIP_QUESTION')button.id='question-return';
 }
}
let storage;try{storage=window.localStorage;}catch{storage=null;}
const player=api.createPlayerController({
 loadPack:async id=>{if(id!=='S008')throw Error('S008_ONLY');const response=await fetch(BASE+'prototype/common-engine-v2-audiofree/stories/S008/story.json');if(!response.ok)throw Error('STORY_FETCH_'+response.status);return response.json();},
 createRunner:(pack,options)=>api.createRunner(pack,{...options,judge:api.judgeForStory(pack.id)}),
 createStore:pack=>api.createSaveStore({storage,key:'quest.acceptance.formal.'+pack.id}),
 createSpeech:()=>api.createBrowserSpeech({env:window,settleOnTerminalEvent:true}),
 onScreen:render,
 onGraphic:asset=>{by('background').style.backgroundImage=asset?'url("'+new URL(asset,BASE).href+'")':'';},
 onEvent:event=>{telemetry.events.push(event);}
});
// Fresh URL starts at the authored beginning. Existing saves are never erased or rewritten by this adapter.
await player.load('S008',{resume:new URLSearchParams(location.search).get('resume')==='1'});
})().catch(error=>{document.getElementById('dialogue-box').hidden=false;document.getElementById('message').textContent='検収画面を開始できません：'+error.message;console.error(error);});
