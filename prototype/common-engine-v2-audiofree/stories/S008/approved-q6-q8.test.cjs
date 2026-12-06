'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const contract=require('./approved-q6-q8.json'),pack=require('./story.json');
const {judge}=require('../../judge.cjs');
const root=path.resolve(__dirname,'../../../..');
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:24*1024*1024});
const fromBase=file=>git('show',contract.baseline+':'+file);
// CI uses a shallow checkout. Fetch only the fixed comparison snapshot, not all history.
try{git('cat-file','-e',contract.baseline+'^{commit}');}
catch{git('fetch','--depth=1','origin',contract.baseline);}
for(const [id,expected] of Object.entries(contract.questions)){
 test(id+' matches the independently recorded Director approval, not the old corpus',()=>{
  const q=pack.challenges[id];assert.equal(q.goalJa,expected.goalJa);assert.equal(q.modelEn,expected.modelEn);
  assert.equal(q.hints.length,3);assert(q.hints[2].includes(expected.modelEn));
  for(const input of expected.accept)assert.equal(judge(q.rule,input).decision,'ACCEPT',input);
  for(const input of expected.reject)assert.equal(judge(q.rule,input).decision,'REJECT',input);
  for(const input of expected.notAccept)assert.notEqual(judge(q.rule,input).decision,'ACCEPT',input);
 });
}
test('3-question edit preserves all scenes, other questions, approved runtime/UI and Graphic bytes',()=>{
 const base=JSON.parse(fromBase(contract.storyPath));
 const before=structuredClone(base),after=structuredClone(pack);
 for(const id of Object.keys(contract.questions)){delete before.challenges[id];delete after.challenges[id];}
 assert.deepEqual(after,before,'Only the three approved challenge definitions may change');
 const scene=pack.scenes.scene14.steps,index=scene.findIndex(s=>s.id==='S008_Q08');
 assert.equal(scene[index-1].speaker,'Dream Monster');assert.equal(scene[index-1].text,"I'm very happy.");
 const lock=JSON.parse(fromBase('.github/engine-lock/certified.json'));
 const dataExceptions=new Set([contract.storyPath,'prototype/common-engine-v2-audiofree/stories/S008/qa-corpus.json','prototype/common-engine-v2-audiofree/stories/S008/story.test.cjs']);
 const previousCatalog=JSON.parse(fromBase(lock.catalog));
 const catalog=JSON.parse(fs.readFileSync(path.join(root,lock.catalog),'utf8'));
 const additions=catalog.stories.slice(previousCatalog.stories.length);
 assert.deepEqual(catalog,{...previousCatalog,stories:[...previousCatalog.stories,...additions]},'Existing Story registrations must not change');
 for(const entry of additions){
  assert(/^S\d{3}$/.test(entry.id)&&Number(entry.id.slice(1))>=9);
  assert.deepEqual(entry,{id:entry.id,path:'./'+entry.id+'/story.json',status:'QA_CANDIDATE',legacySave:false});
 }
 const htmlPath='prototype/common-engine-v2-audiofree/unified.html';
 const changed=git('diff','--name-only',contract.baseline,'--',...lock.files.map(x=>x.path)).toString().trim().split('\n').filter(Boolean);
 assert(changed.every(file=>dataExceptions.has(file)||file===htmlPath||file===lock.catalog),'Unexpected protected changes: '+changed.join(', '));
 for(const entry of lock.files.filter(x=>x.path===htmlPath)){
  if(entry.path==='prototype/common-engine-v2-audiofree/unified.html'){
   const old=fromBase(entry.path).toString(),current=fs.readFileSync(path.join(root,entry.path),'utf8');
   const re=/<script id="runtime-lock" type="application\/json">(.*?)<\/script>/s;
   const a=JSON.parse(old.match(re)[1]),b=JSON.parse(current.match(re)[1]);
   delete a.files['./stories/S008/story.json'];delete b.files['./stories/S008/story.json'];
   delete a.files['./stories/catalog.json'];delete b.files['./stories/catalog.json'];
   for(const entry of additions){
    delete b.files['./stories/'+entry.id+'/story.json'];
    delete b.files['./stories/'+entry.id+'/legacy-cursors.json'];
   }
   assert.deepEqual(b,a,'Only approved Story release metadata may change; executable bindings are fixed');
   assert.equal(current.replace(re,''),old.replace(re,''),'UI markup/script/style bindings must not change');
  }
 }
});
