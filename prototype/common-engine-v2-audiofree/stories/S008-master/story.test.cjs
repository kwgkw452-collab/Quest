'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const pack=require('./story.json'),materials=require('./materials-lock.json');
const common=path.resolve(__dirname,'../..'),repo=path.resolve(common,'../..');
const {validate}=require('../../schema.cjs'),{judge}=require('../../judge.cjs'),{createRunner}=require('../../runner.cjs');
const blob=bytes=>crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
test('new S008 uses the exact approved manuscript and all nineteen original PNGs',()=>{
 assert.equal(blob(fs.readFileSync(path.join(__dirname,'story.json'))),'4b4bc1373dca987f3d2f9ed0de2db26d1b1207dc');
 assert.deepEqual(validate(pack),[]);assert.equal(pack.id,'S008');assert.equal(pack.sceneOrder.length,16);assert.equal(Object.keys(pack.challenges).length,10);
 assert.equal(Object.keys(materials.graphics).length,19);
 for(const [file,sha]of Object.entries(materials.graphics)){
  const raw=fs.readFileSync(path.join(repo,file));assert.equal(blob(raw),sha,file);assert.equal(raw.readUInt32BE(16),1560);assert.equal(raw.readUInt32BE(20),720);
 }
});
test('connection selects the new data package and the frozen shared engine only',()=>{
 const catalog=require('../catalog.json');assert.deepEqual(catalog.stories.find(s=>s.id==='S008'),{id:'S008',path:'./S008-master/story.json',status:'QA_CANDIDATE',legacySave:false});
 for(const [file,sha]of Object.entries(materials.sharedRuntimeGitBlobs))assert.equal(blob(fs.readFileSync(path.join(common,file))),sha,file);
 const html=fs.readFileSync(path.join(common,'unified.html'),'utf8').replace(/<script id="runtime-lock" type="application\/json">.*?<\/script>/s,'');
 assert.equal(crypto.createHash('sha256').update(html).digest('hex'),materials.sharedMarkupWithoutRegistrationSha256);
 assert(!fs.readdirSync(__dirname).some(f=>/\.js$/.test(f)),'No Story-owned runtime JS');
});
test('all ten models and approved Q6-Q8 alternatives use the unchanged common Judge',()=>{
 for(const q of Object.values(pack.challenges))assert.equal(judge(q.rule,q.modelEn).decision,'ACCEPT',q.modelEn);
 for(const [id,examples]of Object.entries({S008_Q06:['Are you dream monster?','Are you a dream monster?'],S008_Q07:['Can our dreams come true?','Dreams come true.','Our dream comes true.'],S008_Q08:['We are very happy, too.','I am glad.','Me too','We are also happy.']}))for(const text of examples)assert.equal(judge(pack.challenges[id].rule,text).decision,'ACCEPT',text);
 for(const [id,text]of [['S008_Q06','Are you not the dream monster?'],['S008_Q07','Our dreams cannot come true.'],['S008_Q08','We are not happy.']])assert.equal(judge(pack.challenges[id].rule,text).decision,'REJECT',text);
});
test('shared runner completes the new registration with Pico progression, resets and compatible snapshots',async()=>{
 let answer='',count=0,lines=0,snapshot;
 const runner=createRunner(pack,{recognize:async()=>({status:'final',text:answer})});
 for(let i=0;i<300;i++){
  const e=await runner.advance();
  if(e.type==='line'){lines++;if(!snapshot)snapshot=runner.snapshot();}
  if(e.type==='challenge'){
   count++;assert.equal(runner.state().question.supportStage,0);assert.deepEqual([1,2,3,4].map(()=>runner.support().view.supportStage),[1,2,3,3]);answer=pack.challenges[e.id].modelEn;assert.equal((await runner.talk()).type,'accepted');
  }
  if(e.type==='end')break;
 }
 assert.equal(count,10);assert.equal(lines,106);assert.equal(runner.state().status,'ENDED');assert.equal(runner.state().flags.s008Completed,true);
 const restored=createRunner(pack,{initialSnapshot:snapshot});assert.equal((await restored.advance()).type,'line');
});
