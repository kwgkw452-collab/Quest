'use strict';
const {createRunner}=require('./runner.cjs');
const {createSaveStore}=require('./save.cjs');
const {projectScreen,allows}=require('./screen-model.cjs');
const {createPicoAdapter}=require('./pico-adapter.cjs');
const {backdropBeforeCursor}=require('./graphic-view.cjs');
function createPlayerController({loadPack,loadLegacy=async()=>null,createRunner:runnerFactory=createRunner,createStore=pack=>createSaveStore({key:'quest.v2.test.'+pack.id}),createSpeech,onScreen=()=>{},onEvent=()=>{},onGraphic=()=>{}}){
 let active=null,epoch=0,revision=0,phase='loading',fault='',screen=projectScreen({phase});
 const current=c=>active===c&&c.epoch===epoch;
 function publish(){
  const c=active;const pico=c?.pico.sync({state:c.runner.state(),line:c.line,event:c.event,notice:c.notice});screen=projectScreen({phase,pico,state:c?.runner.state(),event:c?.event,line:c?.line,documentCursor:c?.documentCursor,documentLanguage:c?.documentLanguage,notice:c?.notice,error:fault});
  const lease=++revision;onScreen(screen,id=>dispatch(id,lease));
 }
 function failed(c,e){if(c&&!current(c))return;fault=String(e?.message||e);onEvent({type:'error',error:fault});if(c?.runner.state().status==='QUESTION'){c.notice='保存または処理を完了できませんでした。もう一度操作してください。';phase='ready';}else phase='error';publish();}
 async function accept(c,event){
  if(!current(c)||event.type==='stale')return;
  c.event=event;
  if(event.type==='line'){c.line=event;}
  if(event.type==='document'){c.documentCursor=0;c.documentLanguage='en';if(event.content.card)onGraphic(event.content.card);}
  if(['line','accepted','complete','document-complete'].includes(event.type)&&c.runner.state().status==='READY'){
   c.pendingCheckpoint=event;await c.store.write(c.runner.snapshot());if(!current(c))return;c.pendingCheckpoint=null;
  }
  if(c.runner.state().status==='READY'&&['accepted','complete','document-complete','question-skipped'].includes(event.type)){await advance(c);return;}
  phase='ready';publish();
 }
 async function advance(c){if(!current(c))return;const e=await c.runner.advance();if(current(c))await accept(c,e);}
 async function load(id,{resume=true}={}){
  const version=++epoch,old=active;active=null;++revision;phase='loading';fault='';onGraphic(null);publish();
  try{
   old?.runner.returnToAdventure();await old?.speech.cancel();
   const pack=await loadPack(id);if(version!==epoch)return;
   if(pack.id!==id)throw Error('CATALOG_ID_MISMATCH');
   const store=createStore(pack),speech=createSpeech();let saved=resume?store.read():null;
   if(resume&&!saved)saved=await loadLegacy(pack);
   if(version!==epoch){speech.cancel();return;}
   const c={epoch:version,id,pack,store,speech,request:0,work:false,line:null,event:null,documentCursor:0,documentLanguage:'en',notice:'',backdrop:null,pendingCheckpoint:null};
   c.pico=createPicoAdapter({pack,session:String(version)});
   c.runner=runnerFactory(pack,{recognize:speech.recognize,cancelSpeech:speech.cancel,storage:store,initialSnapshot:saved||undefined,onEvent:e=>{
    if(!current(c))return;onEvent(e);if(e.type==='scene'&&e.asset){c.backdrop=e.asset;onGraphic(e.asset);}
   }});
   if(!resume)store.clear();active=c;
   c.backdrop=backdropBeforeCursor(pack,saved);onGraphic(c.backdrop);await advance(c);
  }catch(e){if(version===epoch)failed(active,e);}
 }
 async function dispatch(id,lease=revision){
  const c=active;if(lease!==revision||!allows(screen,id)||c?.work)return {type:'ignored'};
  if(c)c.notice='';
  if(id==='resume'||id==='restart')return load(c.id,{resume:id==='resume'});
  if(id==='retry'){
   if(c?.pendingCheckpoint){try{phase='ready';await accept(c,c.pendingCheckpoint);}catch(e){failed(c,e);}return;}
   return load(c?.id||lastRequested,{resume:true});
  }
  if(!c)return {type:'ignored'};
  if(screen.pico){
   const intent=c.pico.act(id);if(!intent)return {type:'ignored'};
   onEvent({type:'pico-action',event:intent});
   if(['OPEN_SUPPORT','SHOW_ENGLISH','SHOW_JAPANESE'].includes(intent.type)){
    if(screen.kind==='question'){++c.request;c.runner.stopSpeech();}
    publish();return;
   }
   id={NEXT:'next',REQUEST_SPEECH:'talk',SKIP_QUESTION:'rescue'}[intent.type];
  }
  if(id==='talk'){
   const request=++c.request;
   try{const pending=c.runner.talk();publish();const e=await pending;if(current(c)&&request===c.request){++revision;await accept(c,e);}}
   catch(e){if(current(c)&&request===c.request)failed(c,e);}return;
  }
  c.work=true;++revision;
  try{
   if(id==='next')await advance(c);
   else if(id==='rescue'){++c.request;await accept(c,await c.runner.skipQuestion());}
   else if(id==='back'){++c.request;await accept(c,c.runner.returnToAdventure());}
   else if(id==='document-language'){c.documentLanguage=c.documentLanguage==='en'?'ja':'en';onEvent({type:'document-language',language:c.documentLanguage,index:c.documentCursor});publish();}
   else if(id==='document-next'){c.documentCursor++;onEvent({type:'document-page',index:c.documentCursor});publish();}
   else if(id==='document-done'){const e=c.runner.documentDone();onGraphic(c.backdrop);await accept(c,e);}
  }catch(e){failed(c,e);}finally{c.work=false;}
 }
 let lastRequested=null;
 const open=(id,options)=>{lastRequested=id;return load(id,options);};
 return {load:open,dispatch,screen:()=>screen,state:()=>active?.runner.state()||null,dispose:()=>{++epoch;++revision;active?.runner.returnToAdventure();active?.speech.cancel();active=null;}};
}
module.exports={createPlayerController};
