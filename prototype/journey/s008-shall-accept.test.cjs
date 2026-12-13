'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const pack=require(path.join(__dirname,'../common-engine-v2-audiofree/stories/S008/story.json'));
const {judge}=require('../common-engine-v2-audiofree/judge.cjs');
const rule=pack.challenges.S008_Q03.rule;
test('S008 Q03 accepts both SHALL offers using the fixed Judge',()=>{
 for(const spoken of ['Shall we help you?','Shall I help you?','shall we help you','Shall I help you.']){
  assert.equal(judge(rule,spoken).decision,'ACCEPT',spoken);
 }
});
test('S008 Q03 retains existing approved alternatives and excludes reverse direction',()=>{
 for(const spoken of ['Can we help you?','Can I help you?','May I help you?','Could we help you?']){
  assert.equal(judge(rule,spoken).decision,'ACCEPT',spoken);
 }
 for(const spoken of ['Can you help us?','We cannot help you.']){
  assert.equal(judge(rule,spoken).decision,'REJECT',spoken);
 }
});
