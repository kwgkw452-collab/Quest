(function(){'use strict';
const api=window.QuestV2,select=document.getElementById('story-select'),log=document.getElementById('log');
if(api?.PLAYER_UI_VERSION!==2){document.getElementById('text').textContent='エラー：PLAYER_UI_VERSION_MISMATCH';return;}
const view=api.createPlayerView({document,window}),graphic=api.createGraphicView({element:document.getElementById('backdrop'),baseURL:location.href});
let catalog=[],player;
const storage=(()=>{try{return window.localStorage;}catch{return null;}})();
async function readJSON(relative){const response=await fetch(new URL(relative,location.href),{cache:'no-store'});if(!response.ok)throw Error('DATA_FETCH_FAILED:'+response.status);return response.json();}
const entry=id=>{const result=catalog.find(x=>x.id===id);if(!result)throw Error('STORY_NOT_REGISTERED');return result;};
player=api.createPlayerController({
 loadPack:id=>readJSON('./stories/'+entry(id).path.replace(/^\.\//,'')),
 createRunner:(pack,options)=>api.createRunner(pack,{...options,judge:api.judgeForStory(pack.id)}),
 createStore:pack=>api.createSaveStore({storage,key:'quest.v2.test.'+pack.id}),
 createSpeech:()=>api.createBrowserSpeech({env:window,settleOnTerminalEvent:true}),
 loadLegacy:async pack=>{
  const raw=storage?.getItem(api.LEGACY_KEY);if(!raw)return null;
  const old=JSON.parse(raw);if(old.progress?.currentStoryId!==pack.id)return null;
  if(entry(pack.id).legacySave===false)throw Error('LEGACY_CURSOR_MAP_UNAVAILABLE');
  const mapping=await readJSON('./stories/'+entry(pack.id).path.replace(/story\.json$/,'legacy-cursors.json').replace(/^\.\//,''));
  return api.legacySnapshot(storage,pack,mapping);
 },
 onScreen:view.render,onGraphic:graphic.set,onEvent:event=>{log.textContent+=JSON.stringify(event)+'\n';log.scrollTop=log.scrollHeight;}
});
async function open(resume){log.textContent='';await player.load(select.value,{resume});}
async function start(){
 try{
  catalog=(await readJSON('./stories/catalog.json')).stories||[];select.replaceChildren();
  for(const item of catalog){const option=document.createElement('option');option.value=item.id;option.textContent=item.id+' — '+item.status;select.append(option);}
  const requested=new URLSearchParams(location.search).get('story');if(requested){entry(requested);select.value=requested;}
  select.onchange=()=>void open(true);document.getElementById('restart').onclick=()=>void open(false);document.getElementById('resume').onclick=()=>void open(true);await open(true);
 }catch(e){view.render(api.projectScreen({phase:'error',error:String(e?.message||e)}),()=>start());}
}
void start();
})();
