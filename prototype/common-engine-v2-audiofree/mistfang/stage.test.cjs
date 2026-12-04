'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const {WORDS,MILESTONES,GRAPHICS,stageForCorrect,pack}=require('./stage.cjs');
const {validate}=require('../schema.cjs');
const {createRunner}=require('../runner.cjs');
test('Mistfang is 34 English vocabulary items and 4 graphics milestones',()=>{
 assert.deepEqual(WORDS,['sun','sunny','rain','rainy','cloud','cloudy','snow','snowy','wind','windy','fog','foggy','mist','misty','storm','stormy','thunder','lightning','rainbow','shower','ice','frost','hot','cold','warm','cool','fine','clear','wet','dry','humid','weather','frosty','chilly']);
 assert.deepEqual(MILESTONES,[0,11,22,34]);assert.equal(GRAPHICS.length,4);
 assert.deepEqual(Array.from({length:35},(_,i)=>stageForCorrect(i)),Array.from({length:35},(_,i)=>i===34?3:i>=22?2:i>=11?1:0));
 assert.throws(()=>stageForCorrect(-1));assert.throws(()=>stageForCorrect(35));
});
test('existing V2 vocabulary engine advances all 34 prompts, ends and rejects wrong word',async()=>{
 const p=pack();assert.deepEqual(validate(p),[]);
 let wordIndex=0;let wrong=true;
 const recognize=async()=>({status:'final',text:wrong?'banana':WORDS[wordIndex++]});
 const runner=createRunner(p,{recognize,cancelSpeech(){}});
 let e=await runner.advance();assert.equal(e.type,'battle');
 e=await runner.talk();assert.equal(e.type,'rejected');assert.equal(runner.state().battle.index,0);wrong=false;
 for(let i=0;i<WORDS.length;i++){
  e=await runner.talk();assert.equal(e.type,i===WORDS.length-1?'complete':'accepted');assert.equal(e.view.index,i+1);
 }
 assert.equal(runner.state().status,'READY');
 e=await runner.advance();assert.equal(e.type,'line');
 e=await runner.advance();assert.equal(e.type,'end');
});

test('all four checked-in PNG assets are exactly 1560 by 720',()=>{
 const fs=require('node:fs'),p=require('node:path');
 for(let i=0;i<4;i++){
  const file=p.join(__dirname,'assets','mistfang_stage_'+i+'.png');
  assert.ok(fs.existsSync(file),'MISSING_GRAPHIC_STAGE_'+i);
  const header=fs.readFileSync(file);
  assert.equal(header.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(header.toString('ascii',12,16),'IHDR');
  assert.equal(header.readUInt32BE(16),1560);
  assert.equal(header.readUInt32BE(20),720);
  if(i===3)assert.equal(require('node:crypto').createHash('sha256').update(header).digest('hex'),'e517870f5607de34c3a892f72fd7aa079f16b55b1d7be482134e3abf933abf6c');
 }
});
