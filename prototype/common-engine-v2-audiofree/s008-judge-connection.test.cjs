'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {judge}=require('./judge.cjs'),{judgeMinimal}=require('./minimal-judge.cjs'),{judgeForStory}=require('./story-judge.cjs'),{createRunner}=require('./runner.cjs');
const pack=require('./stories/S008/story.json');
const formal=require('../../docs/implementation/common-judge-v3/MINIMAL_JUDGE_ACCEPTANCE_V2.json');
for(const c of formal.cases)test('fixed minimal V2 '+c.id,()=>{
 const d=judgeForStory('S008')({accept:[c.registeredAccept]},c.utterance).decision;
 if(c.expected==='NOT_ACCEPT')assert.notEqual(d,'ACCEPT');else assert.equal(d,c.expected);
});
test('only S008 selects the unchanged PR74 entry; all other IDs retain legacy',()=>{
 assert.equal(judgeForStory('S008'),judgeMinimal);
 for(const id of ['S005','S006','S007','S001','future','S008-other',null])assert.equal(judgeForStory(id),judge);
 const q=require('./stories/S007/story.json').challenges['s007.communication.4'];
 assert.equal(judgeForStory('S007')(q.rule,'Look at birds!').decision,'UNKNOWN');
});
test('all 10 S008 rules retain every registered ACCEPT / explicit REJECT / UNKNOWN',()=>{
 for(const [id,q] of Object.entries(pack.challenges)){
  for(const text of q.rule.accept)assert.equal(judgeForStory(pack.id)(q.rule,text).decision,'ACCEPT',id+' '+text);
  for(const text of q.rule.excludeExact)assert.equal(judgeForStory(pack.id)(q.rule,text).decision,'REJECT',id+' '+text);
  assert.equal(judgeForStory(pack.id)(q.rule,'purple elephant xyz').decision,'UNKNOWN');
 }
});
test('compiled browser exposes the same per-Story selector and both bootstraps inject it',()=>{
 const c={};vm.runInNewContext(fs.readFileSync(__dirname+'/quest-v2.browser.js','utf8'),c);
 assert.equal(c.QuestV2.judgeForStory('S008'),c.QuestV2.judgeMinimal);
 for(const id of ['S005','S006','S007'])assert.equal(c.QuestV2.judgeForStory(id),c.QuestV2.judge);
 for(const file of ['unified.js','../../verification/s008-formal-pico/host.js']){
  const code=fs.readFileSync(path.resolve(__dirname,file),'utf8');
  assert.match(code,/createRunner:\(pack,options\)=>api.createRunner\(pack,\{\.\.\.options,judge:api.judgeForStory\(pack.id\)\}\)/);
 }
});
test('S008 real runner: 16 scenes / 10 tri-state questions / original order / ending',async()=>{
 let answer='';const scenes=new Set(),lines=[],qs=[];
 const runner=createRunner(pack,{judge:judgeForStory(pack.id),recognize:async()=>({status:'final',text:answer})});
 for(let n=0;n<600&&runner.state().status!=='ENDED';n++){
  const state=runner.state();scenes.add(state.scene);
  if(state.status==='QUESTION'){
   const id=pack.scenes[state.scene].steps[state.index].id,q=pack.challenges[id];
   answer=q.rule.excludeExact[0];assert.equal((await runner.talk()).type,'rejected');
   answer='purple elephant xyz';assert.equal((await runner.talk()).type,'unknown');
   answer=q.modelEn;assert.equal((await runner.talk()).type,'accepted');qs.push(id);
  }else if(state.status==='DOCUMENT')runner.documentDone();else{
   const e=await runner.advance();if(e.type==='line')lines.push(e.text);
  }
 }
 assert.equal(runner.state().status,'ENDED');assert.deepEqual([...scenes],pack.sceneOrder);assert.equal(qs.length,10);
 assert.deepEqual(lines,pack.sceneOrder.flatMap(s=>pack.scenes[s].steps.filter(x=>x.type==='line').map(x=>x.text)));
});
test('Judge source is the exact fixed PR74 file, not a redeveloped variant',()=>{
 const crypto=require('node:crypto'),bytes=fs.readFileSync(__dirname+'/minimal-judge.cjs');
 const blob=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(blob,'d602765bf2305336ece40465658834dd66d014d9');
});
