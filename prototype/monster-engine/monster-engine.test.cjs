'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Pico=require('../pico-support/index.js');
const {createBattle}=require('./index.js');
const {createBridge}=require('./pico-bridge.js');
const {WEATHER_HINTS}=require('./weather-hints.js');
const make=()=>{
 const battle=createBattle({words:['sunny','rain','rainy','cloudy','snowy']});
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
  if(n<3)assert.doesNotMatch(next.secondary,/(?:sunny|rainy|cloudy|snowy|rain)/i);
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
const {createSpeechSession}=require('./speech-session.js');
test('Graphic stages 0/1/2/3, completion is terminal and skip never manufactures correct words',()=>{
 const {battle}=make();assert.equal(battle.state().graphicStage,0);
 for(const [word,n] of [['rain',1],['sunny',2],['cloudy',3]]){battle.observe({status:'final',text:word});assert.equal(battle.state().graphicStage,n);}
 const done=battle.state();battle.observe({status:'final',text:'snowy'});battle.skip();assert.deepEqual(battle.state(),done);
 const b=make().battle;b.observe({status:'final',text:'rain'});b.skip();b.observe({status:'final',text:'sunny'});assert.equal(b.state().count,1);assert.equal(b.state().skipped,true);assert.equal(b.state().completed,false);
});
test('strict whole-word normalization rejects sentences, bad configuration and false substring matches',()=>{
 for(const words of [['rain','rain','rain'],['rain','','snow'],['rain',null,'snow'],['rain','sun shine','snow']])assert.throws(()=>createBattle({words}));
 const {battle}=make();battle.observe({status:'final',text:' ＲＡＩＮ！ '});assert.equal(battle.state().count,1);
 for(const text of ['rain','rain!','I like rain','rainbow','sunny rainy'])battle.observe({status:'final',text});
 assert.equal(battle.state().count,1);assert.ok(Object.isFrozen(battle.state().accepted));
});
test('hint examples belong to each supplied vocabulary and other themes reuse the bridge',()=>{
 const battle=createBattle({words:['red','blue','green']});
 const bridge=createBridge({battle,goalJa:'色を3つ',hints:['色を考えてみよう。','赤とか青とか。','red などを言ってみよう。']});
 bridge.sync();for(let i=0;i<4;i++)bridge.act('OPEN_SUPPORT',bridge.screen().revision);assert.equal(bridge.screen().supportStage,3);
 assert.throws(()=>createBridge({battle,goalJa:'色',hints:WEATHER_HINTS}),/VOCABULARY/);
 assert.throws(()=>createBridge({battle,goalJa:'色',hints:['red','日本語','red']}),/JAPANESE/);
});
test('recognition lock, cancellation and late final after rescue cannot revive a finished battle',async()=>{
 const {battle}=make();let resolve,cancelled=0,calls=0;
 const session=createSpeechSession({battle,recognize:()=>{calls++;return new Promise(r=>resolve=r);},cancelSpeech:()=>cancelled++});
 const first=session.speak();await Promise.resolve();assert.equal(battle.state().phase,'listening');
 assert.equal((await session.speak()).type,'ignored');assert.equal(calls,1);
 session.skip();assert.equal((await first).type,'stale');resolve({status:'final',text:'rain'});await Promise.resolve();
 assert.equal(battle.state().skipped,true);assert.equal(battle.state().count,0);assert.ok(cancelled);
});
test('failure/cancel/timeout are distinct and retries remain possible even when recognizer never resolves',async()=>{
 const {battle}=make();let result={status:'permission-denied'};
 const session=createSpeechSession({battle,recognize:()=>result,timeoutMs:10});
 await session.speak();assert.match(battle.state().feedbackJa,/許可/);
 result={status:'error',reason:'aborted'};await session.speak();assert.match(battle.state().feedbackJa,/中断/);
 result={status:'no-speech'};await session.speak();assert.match(battle.state().feedbackJa,/聞き取れ/);
 result=Promise.reject(Error('recognizer failed'));await session.speak();assert.equal(battle.state().phase,'ready');
 result=new Promise(()=>{});const pending=session.speak();session.cancel();await pending;assert.match(battle.state().feedbackJa,/中断/);
 await session.speak();assert.match(battle.state().feedbackJa,/時間切れ/);
 result={status:'final',text:'rain'};await session.speak();assert.equal(battle.state().count,1);assert.equal(battle.state().phase,'ready');session.dispose();
});
test('non-Pico common programs and Story assets remain frozen; bundled core stays certified',()=>{
 const {execFileSync}=require('node:child_process');
 const diff=execFileSync('git',['diff','ff580124bb5998b2cce257eb907dbc4d4b7dd05d','--','prototype/common-engine-v2-audiofree','prototype/pico-support/index.js','prototype/pico-support/pico.css','engine','data','assets','audio',':(exclude)prototype/common-engine-v2-audiofree/quest-v2.browser.js',':(exclude)prototype/common-engine-v2-audiofree/unified.html',':(exclude)prototype/pico-support/index.js'],{encoding:'utf8'});
 assert.equal(diff,'');
 const fs=require('node:fs'),path=require('node:path');
 const bundle=fs.readFileSync(path.join(__dirname,'../common-engine-v2-audiofree/quest-v2.browser.js'),'utf8');
 for(const name of ['judge.cjs','communication.cjs','schema.cjs','speech-browser.cjs','vocabulary-battle.cjs','save.cjs','legacy-save.cjs','runner.cjs']){
  const frozen=execFileSync('git',['show','ff580124bb5998b2cce257eb907dbc4d4b7dd05d:prototype/common-engine-v2-audiofree/'+name],{encoding:'utf8'});
  assert(bundle.includes(JSON.stringify(name)+':function(module,exports,require){\n'+frozen+'\n}'),name+' must remain the exact frozen factory');
 }
 const src=['index.js','pico-bridge.js','speech-session.js','browser-demo.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
 assert.doesNotMatch(src,/localStorage|sessionStorage|navigator\.locks|WebSocket/);
});
test('rescue before the scheduled recognizer starts never opens a late microphone',async()=>{
 const {battle}=make();let calls=0;
 const session=createSpeechSession({battle,recognize:()=>{calls++;return {status:'final',text:'rain'};}});
 const pending=session.speak();session.skip();await pending;await Promise.resolve();
 assert.equal(calls,0);assert.equal(battle.state().count,0);assert.equal(battle.state().skipped,true);
});
