'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const {legacySnapshot,LEGACY_KEY}=require('./legacy-save.cjs');
const {createRunner}=require('./runner.cjs');const {createSaveStore}=require('./save.cjs');
function legacy(storage){const c={window:null,localStorage:storage,GameConfig:{initialStoryId:'S005',autoSaveStepInterval:0},addEventListener(){}};c.window=c;vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../../engine/managers/save-manager.js'),'utf8'),c);return c.SaveManager;}
(async()=>{
const rows=[],assets=[];let battleSteps=0;
for(const id of ['S005','S006','S007']){
 const pack=require('./stories/'+id+'/story.json'),map=require('./stories/'+id+'/legacy-cursors.json');
 battleSteps+=Object.values(pack.scenes).flatMap(s=>s.steps).filter(s=>s.type==='battle').length;
 for(const [position,cursor]of map.cursors.entries()){
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const manager=legacy(storage);manager.setPlayerName('RC fixture');manager.addItem('retained',2);manager.setProgress(id,position);const original=storage.getItem(LEGACY_KEY);
  const snap=legacySnapshot(storage,pack,map);assert.equal(snap.scene,cursor.scene);assert.equal(snap.index,cursor.index);
  const store=createSaveStore({storage,key:'quest.v2.test.'+id});const runner=createRunner(pack,{initialSnapshot:snap,storage:store});
  const event=await runner.advance();assert(['line','challenge','document','end','battle'].includes(event.type));
  // Preserve safe READY checkpoint, reload it, switch stories, then read old bytes for rollback.
  store.write(snap);assert.deepEqual(createRunner(pack,{initialSnapshot:store.read()}).snapshot(),snap);
  const other=require('./stories/'+(id==='S005'?'S006':'S005')+'/story.json');assert.equal(legacySnapshot(storage,other,null),null);
  assert.equal(storage.getItem(LEGACY_KEY),original);assert.equal(legacy(storage).load().progress.currentStepIndex,position);assert.equal(legacy(storage).getItemCount('retained'),2);
  rows.push({id,position,...cursor,next:event.type,status:'PASS'});
 }
 for(const [scene,part]of Object.entries(pack.scenes))for(const [index,step]of part.steps.entries())if(step.type==='scene'||step.type==='document'&&pack.documents[step.id]?.card){
  const asset=step.asset||pack.documents[step.id].card,file=path.resolve(__dirname,'../..',asset.split('?')[0]);assert(fs.existsSync(file),asset);
  const bytes=fs.readFileSync(file);assert.equal(bytes.subarray(1,4).toString(),'PNG');const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
  assets.push({id,scene,index,asset,width,height,status:width===1560&&height===720?'PASS':'REVIEW_REQUIRED'});
 }
}
const result={baseline:'a870dd1ddf49c4513cf5b438f73b879befa67a0f',cursors:rows,assets,battleStepsInMigratedStories:battleSteps,limits:['Cursor conversion/reload/rollback verified; not all gameplay suffixes from every cursor','Safe Area subject placement requires independent visual review','No new Judge expectations invented']};
fs.writeFileSync(process.argv[2]||'/tmp/v2-rc-coverage.json',JSON.stringify(result,null,2));console.log('ALL_CURSOR_PASS',rows.length,'GRAPHIC_REFERENCES',assets.length);
})().catch(e=>{console.error(e);process.exitCode=1;});
