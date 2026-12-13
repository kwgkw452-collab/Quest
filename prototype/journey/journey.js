/* One entry for S005→S006→S007→S008. No engine implementations live here.
   Protected V2 Story/Judge/Speech/Save/UI/Pico are consumed as-is. */
(function(){'use strict';
const api=window.QuestV2,order=Object.freeze(['S005','S006','S007','S008']);
const $=id=>document.getElementById(id),log=$('log'),status=$('journey-status');
if(!api?.createPlayerController||api.PLAYER_UI_VERSION!==2){$('text').textContent='エンジンの読み込みに失敗しました。';return;}
const view=api.createPlayerView({document,window});
const base=new URL('../common-engine-v2-audiofree/unified.html',location.href);
const graphic=api.createGraphicView({element:$('backdrop'),baseURL:base.href});
let storage=null;try{storage=window.localStorage;}catch{}
const currentKey='quest.journey.s005-s008.current.v1';
let activeId=null,transitioning=false,finished=false;
function readCurrent(){try{const s=storage?.getItem(currentKey);return order.includes(s)?s:'S005';}catch{return 'S005';}}
function markCurrent(id){try{storage?.setItem(currentKey,id);}catch{}}
function readJSON(path){return fetch(new URL(path,base),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('STORY_LOAD_FAILED:'+r.status);return r.json();});}
function onScreen(model,dispatch){
 view.render(model,dispatch);
 if(model.kind==='end'&&!transitioning&&!finished){
  transitioning=true;
  const idx=order.indexOf(activeId);
  if(idx>=0&&idx<order.length-1){
   const next=order[idx+1];
   // Persist this transition before starting the next Story. Stale end screens
   // cannot trigger a second transition while the Promise is running.
   markCurrent(next);
   status.textContent=activeId+' クリア → '+next+' を開始します。';
   Promise.resolve().then(()=>load(next,true));
  }else{
   finished=true;status.textContent='S005〜S008のStoryをすべてクリアしました。';
  }
 }
}
const player=api.createPlayerController({
 loadPack:id=>{if(!order.includes(id))throw Error('STORY_ID_NOT_ALLOWED');return readJSON('./stories/'+id+'/story.json');},
 createRunner:api.createRunner,
 createStore:pack=>api.createSaveStore({storage,key:'quest.v2.test.'+pack.id}),
 createSpeech:()=>api.createBrowserSpeech({env:window,settleOnTerminalEvent:true}),
 loadLegacy:async pack=>{
  const raw=storage?.getItem(api.LEGACY_KEY);if(!raw)return null;
  const old=JSON.parse(raw);if(old.progress?.currentStoryId!==pack.id)return null;
  if(pack.id==='S008')throw Error('LEGACY_CURSOR_MAP_UNAVAILABLE');
  const mapping=await readJSON('./stories/'+pack.id+'/legacy-cursors.json');
  return api.legacySnapshot(storage,pack,mapping);
 },
 onScreen,
 onGraphic:graphic.set,
 onEvent:event=>{log.textContent+=JSON.stringify({story:activeId,...event})+'\n';log.scrollTop=log.scrollHeight;}
});
async function load(id,resume){
 if(!order.includes(id))throw Error('UNKNOWN_STORY');
 activeId=id;finished=false;status.textContent=id+' — Eigo DE Quest 連続プレイ';
 try{await player.load(id,{resume});}finally{transitioning=false;}
}
$('restart').onclick=()=>{if(activeId)void load(activeId,false);};
$('resume').onclick=()=>{if(activeId)void load(activeId,true);};
window.QuestJourney=Object.freeze({state:()=>({story:activeId,finished,transitioning,runner:player.state(),screen:player.screen()}),order:order.slice(),open:()=>readCurrent()});
void load(readCurrent(),true);
})();