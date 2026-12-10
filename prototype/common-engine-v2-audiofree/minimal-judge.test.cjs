'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {judgeMinimal:judge}=require('./judge.cjs');
const contract=require('../../docs/implementation/common-judge-v3/MINIMAL_JUDGE_ACCEPTANCE_V2.json');
assert.equal(contract.cases.length,30);
for(const c of contract.cases)test('Formal V2 '+c.id,()=>{
 const result=judge({accept:[c.registeredAccept]},c.utterance).decision;
 if(c.expected==='NOT_ACCEPT')assert.ok(['REJECT','UNKNOWN'].includes(result),JSON.stringify({c,result}));
 else assert.equal(result,c.expected,JSON.stringify(c));
});

const {judge:legacyJudge,normalizeGrammar}=require('./judge.cjs');
const {createCommunication}=require('./communication.cjs');
const s008=require('./judge-fixtures/S008.json');
for(const [id,q] of Object.entries(s008.challenges)){
 test(id+' frozen ACCEPT / explicit REJECT / UNKNOWN',()=>{
  assert.equal(judge(q.rule,q.modelEn).decision,'ACCEPT');
  for(const utterance of q.rule.accept)assert.equal(judge(q.rule,utterance).decision,'ACCEPT',utterance);
  for(const utterance of q.rule.excludeExact)assert.equal(judge(q.rule,utterance).decision,'REJECT',utterance);
  assert.equal(judge(q.rule,'purple elephant xyz').decision,'UNKNOWN');
 });
}
test('Q3 Shall candidate is accepted only after caller registers it; frozen source is unchanged',()=>{
 const q=s008.challenges.S008_Q03;
 assert.equal(judge(q.rule,'Shall we help you?').decision,'UNKNOWN');
 const candidate={...q.rule,accept:[...q.rule.accept,'Shall we help you?']};
 assert.equal(judge(candidate,'Shall we help you?').decision,'ACCEPT');
 assert.notEqual(judge(candidate,'Shall you help us?').decision,'ACCEPT');
 assert.ok(!q.rule.accept.includes('Shall we help you?'));
});
test('Q6 article variants and registered negative model',()=>{
 assert.equal(judge(s008.challenges.S008_Q06.rule,'Are you a dream monster?').decision,'ACCEPT');
 assert.equal(judge({accept:["I don't like it."]},'I do not like it.').decision,'ACCEPT');
 assert.equal(judge({accept:["I don't like it."]},'I like it.').decision,'UNKNOWN');
});
test('generic role/order and copula/past boundaries; no suffix stripping',()=>{
 for(const [model,utterance] of [
  ['We help you','You help us'],['This is good','Thi is good'],['Help us','Help u'],
  ['It is good','It i good'],['The class is good','The clas is good'],
  ['I am happy','I are happy'],['He likes apples','He liked apples'],
  ['I learned a few words','I learned few words'],['I want a little food','I want little food']
 ])assert.notEqual(judge({accept:[model]},utterance).decision,'ACCEPT',utterance);
 assert.equal(normalizeGrammar('This is us in the class.'),'this is us in class');
 assert.notEqual(judge({accept:['Look at the']},'Look at').decision,'ACCEPT');
});
test('explicit exclusions and declared conflicts win over normalized ACCEPT',()=>{
 for(const rule of [
  {accept:['The monster comes'],excludeExact:['A monster come']},
  {accept:['The monster comes'],exclude:['monster']},
  {accept:['The monster comes'],rejectPatterns:['(?:monster come)']}
 ])assert.equal(judge(rule,'monster come').decision,'REJECT');
});
test('ordinary dictionary inflections are symmetric, not a special phrase matcher',()=>{
 for(const [a,b] of [['The classes watch TV','A class watches TV'],['She studies English','She study English'],['Dream come true','Dreams comes true']]){
  assert.equal(judge({accept:[a]},b).decision,'ACCEPT');assert.equal(judge({accept:[b]},a).decision,'ACCEPT');
 }
 assert.equal(judge({accept:['Dream come true']},'Can our dreams come true?').decision,'UNKNOWN');
});
test('legacy schema-1 entry retains the certified article boundary',()=>{
 const q=require('./stories/S007/story.json').challenges['s007.communication.4'];
 assert.equal(legacyJudge(q.rule,'Look at birds!').decision,'UNKNOWN');
 assert.equal(judge(q.rule,'Look at birds!').decision,'ACCEPT');
});
test('existing Communication injection executes the minimal judge without changing Story or Save',async()=>{
 for(const [accept,text,want] of [
  ['Are you the dream monster?','Are you a dream monsters?','accepted'],
  ["I don't like it.",'I do not like it.','accepted'],
  ["I don't like it.",'I like it.','unknown'],
  ['We can help you','You can help us','unknown']
 ]){
  const q={goalJa:'fixture',hints:['1','2','3'],rule:{accept:[accept]}};
  const communication=createCommunication(q,{judge,recognize:async()=>({status:'final',text})});
  assert.equal((await communication.speak()).type,want);
 }
});
test('browser bundle exposes both decision entries with equivalent results',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),ctx={};
 vm.runInNewContext(fs.readFileSync(__dirname+'/quest-v2.browser.js','utf8'),ctx);
 for(const c of contract.cases){
  const rule={accept:[c.registeredAccept]};
  assert.equal(ctx.QuestV2.judgeMinimal(rule,c.utterance).decision,judge(rule,c.utterance).decision,c.id);
  assert.equal(ctx.QuestV2.judge(rule,c.utterance).decision,legacyJudge(rule,c.utterance).decision,c.id);
 }
});

test('polarity guard covers declared positive fallbacks as well as grammar matching',()=>{
 for(const [model,text,pattern] of [["I don't like it",'I like it','(?:i like it)'],['We can help you',"We can't help you","(?:we can't help you)"]]){
  for(const extra of [{fullPatterns:[pattern]},{requireAll:['like','it']},{requireAll:['help','you']}]){
   assert.notEqual(judge({accept:[model],...extra},text).decision,'ACCEPT');
  }
 }
 assert.equal(judge({accept:["I don't like it",'I like it']},'I like it').decision,'ACCEPT');
 assert.equal(judge({accept:["I don't like it",'I like it']},"I don't like it").decision,'ACCEPT');
});
