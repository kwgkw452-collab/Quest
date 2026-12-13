'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Pico=require('../pico-support/index.js');
const {createBattle}=require('./index.js');
const {createBridge}=require('./pico-bridge.js');
const {WEATHER_HINTS}=require('./weather-hints.js');
const make=()=>{
 const battle=createBattle({words:['sunny','rainy','cloudy','snowy']});
 const bridge=createBridge({battle,session:'demo',goalJa:'天気の単語を3つ言おう',hints:WEATHER_HINTS});
 return {battle,bridge};
};
test('Director weather clues are Japanese-first and reveal English only in stage 3',()=>{
 const {bridge}=make();bridge.sync();
 assert.deepEqual(WEATHER_HINTS,[
  '天気に関する単語を言ってみよう。晴れとか？',
  '雨とか、雪とかもあるね。',
  'rain などの単語を言ってみよう。'
 ]);
 for(const [n,fragment] of [[1,'晴れ'],[2,'雪'],[3,'rain'],[3,'rain']]){
  const screen=bridge.screen();
  assert.equal(bridge.act('OPEN_SUPPORT',screen.revision),'OPEN_SUPPORT');
  const next=bridge.screen();
  assert.equal(next.supportStage,n);
  assert.ok(next.secondary.includes(fragment));
  if(n<3)assert.doesNotMatch(next.secondary,/\\b(?:sunny|rainy|cloudy|snowy|rain)\\b/i);
 }
});
test('one exact Pico V1 instance projects Battle with two question buttons and separate rescue',()=>{
 const {bridge}=make();const view=bridge.sync();
 assert.equal(view.version,Pico.VERSION);
 assert.deepEqual(view.buttons.map(x=>x.id),['REQUEST_SPEECH','OPEN_SUPPORT']);
 assert.equal(view.rescue.id,'SKIP_QUESTION');assert.equal(view.dialogueHeight,108);
 assert.equal(bridge.createView,Pico.createView);
});
test('support progresses 1 2 3 3 and is delegated solely to Pico',()=>{
 const {bridge}=make();bridge.sync();
 for(const n of [1,2,3,3]){
  const v=bridge.screen();assert.equal(bridge.act('OPEN_SUPPORT',v.revision),'OPEN_SUPPORT');
  assert.equal(bridge.screen().supportStage,n);
  assert.equal(bridge.screen().buttons.length,2);
 }
});
test('actual recognized wrong word propagates to Pico presentation',()=>{
 const {battle,bridge}=make();
 battle.observe({status:'final',text:'apple'});const screen=bridge.sync();
 assert.equal(screen.kind,'question');assert.match(screen.secondary,/apple と聞こえたよ/);
 assert.equal(screen.dialogueHeight,140);assert.equal(battle.state().count,0);
});
test('three different words; repeated word not counted; Pico support resets after success',()=>{
 const {battle,bridge}=make();bridge.sync();
 bridge.act('OPEN_SUPPORT',bridge.screen().revision);
 battle.observe({status:'final',text:'sunny'});assert.equal(battle.state().count,1);
 assert.equal(bridge.sync().supportStage,0);
 battle.observe({status:'final',text:'sunny'});assert.equal(battle.state().count,1);
 battle.observe({status:'final',text:'rainy'});bridge.sync();assert.equal(battle.state().count,2);
 battle.observe({status:'final',text:'cloudy'});assert.equal(battle.state().completed,true);
 assert.equal(bridge.sync(),null);
});
test('rescue is actionable without claiming accepted vocabulary',()=>{
 const {battle,bridge}=make();bridge.sync();
 assert.equal(bridge.act('SKIP_QUESTION',bridge.screen().revision),'SKIP_QUESTION');
 battle.skip();assert.equal(battle.state().count,0);assert.equal(battle.state().skipped,true);
});
test('Pico Story uses the same isolated API without Monster dependence',()=>{
 const pico=Pico.createPicoSupport();
 const screen=pico.update({apiVersion:1,key:'story/1',mode:'story',english:'Pico: Hello',japanese:'こんにちは'});
 assert.equal(screen.kind,'story');
 assert.equal(screen.buttons.length,2);
});
test('Monster Engine and Pico bridge contain no save, Story runner or DOM button implementation',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const src=['index.js','pico-bridge.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8'));
 assert.doesNotMatch(src[0],/localStorage|sessionStorage|document\.createElement|createRunner|createSaveStore|PicoSupport/);
 assert.doesNotMatch(src[1],/localStorage|sessionStorage|document\.createElement|createRunner|createSaveStore/);
});
