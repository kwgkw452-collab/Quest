'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const {WORDS,GRAPHICS,stageForCorrect,pack,isProgress}=require('./stage.cjs');
const {validate}=require('../schema.cjs');
test('34 accepted words are available in each of three slots', () => {
 assert.equal(WORDS.length, 34);
 assert.equal(new Set(WORDS).size, 34);
 assert.equal(GRAPHICS.length, 4);
 assert.deepEqual([0, 1, 2, 3].map(stageForCorrect), [0, 1, 2, 3]);
 assert.throws(() => stageForCorrect(4));
 const model = pack();
 assert.deepEqual(validate(model), []);
 const slots = model.battles.mistfang.words;
 assert.equal(slots.length, 3);
 for (const slot of slots) assert.deepEqual(slot.answers, WORDS);
 assert.equal(pack(2).battles.mistfang.words.length, 1);
 assert.ok(isProgress(['chilly', 'sunny', 'foggy']));
 assert.ok(!isProgress(['rain', 'rain']));
 assert.ok(!isProgress(['banana']));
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
