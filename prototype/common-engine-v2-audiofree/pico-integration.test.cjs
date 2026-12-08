'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const {createPicoAdapter}=require('./pico-adapter.cjs'),{createPlayerController}=require('./player-controller.cjs');
const fixture=require('./fixture.json');
test('adapter takes authored Goal/hints, never legacy UI actions or displayText',()=>{
 const pack=JSON.parse(JSON.stringify(fixture)),adapter=createPicoAdapter({pack,session:'session-A'});
 const q={state:'READY',supportStage:3,goalJa:'forged',displayText:'old UI',actions:['stop']};
 const input={state:{status:'QUESTION',scene:pack.entry,index:1,question:q},event:{type:'challenge'},line:null};
 let m=adapter.sync(input);assert.equal(m.text,pack.challenges.hello.goalJa);assert.equal(m.supportStage,0);assert(!m.secondary.includes('old UI'));assert.deepEqual(m.buttons.map(b=>b.id),['REQUEST_SPEECH','OPEN_SUPPORT']);
 adapter.act('OPEN_SUPPORT');m=adapter.sync(input);assert.equal(m.supportStage,1);assert.equal(m.secondary,'ピコ：'+pack.challenges.hello.hints[0]);assert.equal(q.supportStage,3);
 assert.equal(adapter.act('stop'),null);assert.equal(adapter.act('rescue'),null);
});
test('Pico requests never execute host services themselves; adapter event is an intention',()=>{
 const a=createPicoAdapter({pack:fixture,session:'opaque'});a.sync({state:{status:'QUESTION',scene:fixture.entry,index:1,question:{state:'LISTENING'}},event:{type:'challenge'}});
 const e=a.act('SKIP_QUESTION');assert.equal(e.type,'SKIP_QUESTION');assert.equal(a.screen().kind,'question');assert.equal(a.screen().key,'opaque/'+fixture.entry+'/1');
});
test('controller consumes Pico events, never invokes old runner.support, resets local state on reload',async()=>{
 const events=[];let send,model,supportCalls=0;const {createRunner}=require('./runner.cjs');
 const player=createPlayerController({loadPack:async()=>fixture,createStore:()=>({read:()=>null,write:()=>{},clear:()=>{}}),createSpeech:()=>({recognize:async()=>({status:'final',text:'purple bananas'}),cancel:()=>{}}),createRunner:(pack,options)=>{const r=createRunner(pack,options);r.support=()=>{supportCalls++;throw Error('OLD_PICO_REACHED');};return r;},onScreen:(m,d)=>{model=m;send=d;},onEvent:e=>events.push(e)});
 await player.load(fixture.id);assert.equal(model.pico,true);await send('NEXT');const key=model.key;
 for(const expected of [1,2,3,3]){await send('OPEN_SUPPORT');assert.equal(model.supportStage,expected);}
 assert.equal(player.state().question.supportStage,0);assert.equal(supportCalls,0);await send('REQUEST_SPEECH');assert.equal(model.displayMode,'feedback');await send('OPEN_SUPPORT');assert.equal(model.displayMode,'support');assert.equal(model.supportStage,3);
 const old=send;await player.load(fixture.id);await send('NEXT');assert.notEqual(model.key,key);assert.equal(model.supportStage,0);await old('SKIP_QUESTION');assert.equal(model.kind,'question');await send('SKIP_QUESTION');assert.equal(model.kind,'battle');assert.equal(events.filter(e=>e.type==='accepted').length,0);assert.equal(events.filter(e=>e.type==='question-skipped').length,1);assert(events.some(e=>e.type==='pico-action'&&e.event.type==='SKIP_QUESTION'));
});
test('domain runner/Judge/Speech/Save/Vocabulary and all authored data remain unchanged from latest PR72',()=>{
 const paths=['runner.cjs','communication.cjs','judge.cjs','speech-browser.cjs','save.cjs','legacy-save.cjs','vocabulary-battle.cjs'].map(n=>'prototype/common-engine-v2-audiofree/'+n);
 paths.push('data','audio','images',...['S005','S006','S007','S008'].map(s=>'prototype/common-engine-v2-audiofree/stories/'+s));
 assert.equal(cp.execFileSync('git',['diff','27d8b93f31758a7db7094dcc2526f29d64f4cff6','--',...paths],{cwd:require('node:path').resolve(__dirname,'../..'),encoding:'utf8'}).trim(),'');
});
test('single Pico renderer and stylesheet replace host legacy Story/question UI',()=>{
 const host=fs.readFileSync(__dirname+'/screen-model.cjs','utf8'),view=fs.readFileSync(__dirname+'/player-view.cjs','utf8'),controller=fs.readFileSync(__dirname+'/player-controller.cjs','utf8'),html=fs.readFileSync(__dirname+'/unified.html','utf8');
 assert(!host.includes('supportStage'));assert(!host.includes('goalJa'));assert(!host.includes('supportText'));assert(!controller.includes('runner.support('));assert(!controller.includes('c.opened'));assert(!view.includes('rescue.hidden'));assert(!html.includes('id="question-return"'));assert(html.includes('../pico-support/pico.css'));
});
