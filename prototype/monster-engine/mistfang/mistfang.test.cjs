'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createBattle}=require('../index.js');
const {createBridge}=require('../pico-bridge.js');
const {WEATHER_HINTS}=require('../weather-hints.js');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const words=JSON.parse(read('vocabulary.json')),story=JSON.parse(read('story.json')),supportJa=JSON.parse(read('support-ja.json'));
test('approved Mistfang vocabulary is exactly the original 34 weather words',()=>{
 assert.equal(words.length,34);
 assert.equal(new Set(words).size,34);
 assert.deepEqual(words.slice(0,6),['sun','sunny','rain','rainy','cloud','cloudy']);
 assert.deepEqual(words.slice(-3),['weather','frosty','chilly']);
});
test('approved Mistfang dialogue is preserved without hardcoded 34-answer mission',()=>{
 const intro=story.scenes.intro.steps.filter(x=>x.type==='line').map(x=>x.text);
 assert.equal(story.id,'S889');
 assert.equal(intro[1],"The fog is thick. We can't go any more.");
 assert.ok(intro.includes('The villagers are afraid of other people.'));
 assert.ok(intro.includes('I protect the village.'));
 assert.ok(intro.includes('We are looking for the Dream Monster.'));
 assert.ok(intro.includes('But first, tell me three weather words.'));
 assert.ok(story.scenes.ending.steps.some(x=>x.text==='Very good! You may pass. Good luck!'));
 assert.equal(intro.some(x=>/strangers|journey|during/i.test(x)),false);
});
test('all approved English lines have Japanese Pico Support without changing source Story',()=>{
 for(const part of ['intro','ending'])for(const step of story.scenes[part].steps){
  if(step.type==='line')assert.ok(supportJa[step.text],step.text);
 }
});
test('three distinct weather words complete and move four artwork stages',()=>{
 const battle=createBattle({words,goal:3});
 const bridge=createBridge({battle,goalJa:'異なる天気の英単語を3つ言おう',hints:WEATHER_HINTS});
 assert.equal(bridge.sync().supportStage,0);
 assert.equal(battle.state().graphicStage,0);
 battle.observe({status:'final',text:'apple'});
 assert.equal(battle.state().count,0);
 battle.observe({status:'final',text:'rain'});
 assert.equal(battle.state().graphicStage,1);
 assert.equal(bridge.sync().supportStage,0);
 battle.observe({status:'final',text:'rain'});
 assert.equal(battle.state().graphicStage,1);
 battle.observe({status:'final',text:'snow'});
 assert.equal(battle.state().graphicStage,2);
 battle.observe({status:'final',text:'wind'});
 assert.equal(battle.state().graphicStage,3);
 assert.equal(battle.state().completed,true);
 assert.equal(bridge.sync(),null);
});
test('rescue does not manufacture vocabulary success',()=>{
 const battle=createBattle({words,goal:3});const bridge=createBridge({battle,goalJa:'天気の英単語',hints:WEATHER_HINTS,inlineRescue:true});
 const screen=bridge.sync();
 assert.deepEqual(screen.buttons.map(x=>x.id),['REQUEST_SPEECH','OPEN_SUPPORT','SKIP_QUESTION']);
 assert.equal(screen.rescue,null);
 assert.equal(bridge.act('SKIP_QUESTION',screen.revision),'SKIP_QUESTION');
 battle.skip();assert.equal(battle.state().count,0);assert.equal(battle.state().completed,false);
});
test('Mistfang host loads fixed artwork unchanged and uses single shared Pico view',()=>{
 const source=read('main.js'),html=read('index.html');
 assert.match(source,/a04c4e7768e62d633bc813bab12535b74d896ced/);
 assert.match(source,/mistfang_stage_/);
 assert.match(source,/PicoSupport\.createPicoSupport\(\)/);
 assert.match(source,/PicoSupport\.createView\(/);
 assert.match(source,/MonsterPicoBridge\.createBridge/);
 assert.match(html,/c8ec26ecdc9a91961b2d9c7077a44928ad701299/);
 assert.doesNotMatch(source,/localStorage|sessionStorage|WebLocks|createSaveStore/);
 assert.doesNotMatch(source,/story=S008|S008\?/);
});
