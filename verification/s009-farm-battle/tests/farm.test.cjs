const assert=require('node:assert/strict');
const test=require('node:test');
const {createFarmBattle,fruitHelp,hints,goalJa}=require('../farm-rules.js');
const {createBridge}=require('../vendor/monster-engine/pico-bridge.js');
const say=(b,text)=>b.observe({status:'final',text});
test('穀類・野菜の異なる3語でクリアし、完了後は数えない',()=>{
 const b=createFarmBattle();
 assert.equal(say(b,'Carrots!').graphicStage,1);
 assert.equal(say(b,'rice').graphicStage,2);
 assert.equal(say(b,'wheat').graphicStage,3);
 assert.deepEqual(b.state().accepted,['carrot','rice','wheat']);
 assert.equal(b.state().completed,true);
 assert.equal(say(b,'barley').count,3);
});
test('同一作物の単複・別名は重複。繰り返しても進まない',()=>{
 const b=createFarmBattle();
 say(b,'maize');assert.equal(say(b,'corn').count,1);
 say(b,'potato');assert.equal(say(b,'potatoes').count,2);
 assert.match(b.state().feedbackJa,/同じ単語/);
 assert.equal(say(b,'corn rice wheat').count,2);
});
test('果物は専用案内を返して無得点。未知語や認識失敗も進めない',()=>{
 const b=createFarmBattle();
 assert.equal(say(b,'apples').feedbackJa,fruitHelp);
 assert.equal(b.state().count,0);
 assert.doesNotMatch(say(b,'table').feedbackJa,/フルーツ/);
 assert.equal(b.observe({status:'permission-denied'}).count,0);
 assert.match(b.state().feedbackJa,/マイク/);
 assert.equal(say(b,'daikon').count,1);
});
test('共通Picoの段階は1→2→3→3、次の正解でリセット',()=>{
 const b=createFarmBattle();
 const p=createBridge({battle:b,goalJa,hints,inlineRescue:true});
 assert.equal(p.sync().supportStage,0);
 for(const n of [1,2,3,3]){
  assert.ok(p.act('OPEN_SUPPORT',p.screen().revision));
  assert.equal(p.sync().supportStage,n);
 }
 say(b,'wheat');assert.equal(p.sync().supportStage,0);
});
test('発話せず進んでもクリアせず、遅い結果を無視する',()=>{
 const b=createFarmBattle();
 say(b,'rice');b.skip();
 assert.equal(b.state().skipped,true);assert.equal(b.state().completed,false);
 assert.equal(say(b,'wheat').count,1);
});

test('キャベツ・大根・ピーマン・ナスと別名を認識し、同じ野菜を重複計上しない',()=>{
 for(const variants of [
  ['cabbage','cabbage','cabbages'],
  ['radish','radish','radishes','daikon','daikons','daikon radish','white radish','Japanese radish'],
  ['bell-pepper','green pepper','green bell pepper','bell peppers'],
  ['eggplant','eggplant','eggplants','aubergine','aubergines']
 ]){
  const [expected,...terms]=variants;
  const b=createFarmBattle();
  for(const term of terms){
   assert.equal(b.isVocabulary(term),true,term);
   const state=say(b,term);
   assert.deepEqual(state.accepted,[expected],term);
  }
 }
});

test('身近な野菜8種を許可し、単複を重複計上しない',()=>{
 for(const [expected,...terms] of [
  ['cucumber','cucumber','cucumbers'],['lettuce','lettuce','lettuces'],
  ['spinach','spinach'],['broccoli','broccoli'],['tomato','tomato','tomatoes'],
  ['sweet-potato','sweet potato','sweet potatoes'],['turnip','turnip','turnips'],
  ['cauliflower','cauliflower','cauliflowers']
 ]){
  const b=createFarmBattle();
  for(const term of terms){
   assert.equal(b.isVocabulary(term),true,term);
   assert.deepEqual(say(b,term).accepted,[expected],term);
  }
 }
 const b=createFarmBattle();
 say(b,'potato');say(b,'sweet potato');
 assert.deepEqual(b.state().accepted,['potato','sweet-potato']);
});
