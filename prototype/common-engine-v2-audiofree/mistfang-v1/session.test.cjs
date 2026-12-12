'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const {createStore,createSession}=require('./session.cjs');
const story=require('./story.json'),vocab=require('./vocabulary.json'),manifest=require('./MANIFEST.json');
const introLength=story.scenes.intro.steps.filter(s=>s.type==='line').length,endingLength=2;
class Memory{constructor(){this.data=new Map()}get length(){return this.data.size}key(i){return [...this.data.keys()][i]??null}getItem(k){return this.data.get(k)??null}setItem(k,v){if(this.fail)throw Error('QUOTA');this.data.set(k,v)}}
function locks(){let tail=Promise.resolve();return{request:(name,fn)=>{const job=tail.then(fn);tail=job.catch(()=>{});return job}}}
function setup(){const storage=new Memory(),lock=locks();return{storage,lock,store:createStore({storage,locks:lock,words:vocab.words,introLength,endingLength})}}
async function toBattle(s){for(let i=0;i<introLength;i++)await s.next('intro',i);assert.equal(s.read().phase,'battle')}
test('certified package validation, exact Story, no Communication tasks or forbidden vocabulary',()=>{
 assert.deepEqual(require('../schema.cjs').validate(story),[]);assert.deepEqual(story.challenges,{});assert.deepEqual(story.battles,{});
 const text=story.sceneOrder.flatMap(k=>story.scenes[k].steps.filter(s=>s.type==='line').map(s=>s.text));
 for(const line of ['Stop! Who are you?','We are travelers.','The villagers are afraid of other people.','I protect the village.','We are looking for the Dream Monster.','The Dream Monster?','Yes! We heard about the Dream Monster on our travels.','Then go to Long River Village.','But first, tell me three weather words.','Then the fog will go away.','Very good! You may pass. Good luck!','Thank you, Mistfang!'])assert.ok(text.includes(line),line);
 assert(!/\b(journey|during|strangers)\b/i.test(text.join(' ')));
});
test('all34 source words retained as weather candidates; PNGs unchanged with four precise milestones',()=>{
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(__dirname+'/vocabulary.json')).digest('hex'),manifest.vocabularySHA256);assert.equal(vocab.words.length,34);assert.equal(new Set(vocab.words).size,34);assert.deepEqual(manifest.assets.map(a=>a.correctWords),[0,1,2,3]);
 for(const a of manifest.assets){const b=fs.readFileSync(path.join(__dirname,a.path));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[1560,720])}
});
test('only3 distinct weather words clear; repeat/case/punctuation/wrong input cannot advance',async()=>{
 const {store}=setup();await toBattle(store);assert.equal(store.read().graphic,0);
 assert.equal((await store.accept('apple')).type,'wrong');assert.equal(store.read().score,0);
 for(const [word,score]of [['sunny',1],['rainy',2],['cloudy',3]]){assert.equal((await store.accept(word)).type,'accepted');assert.equal(store.read().score,score);assert.equal(store.read().graphic,score);if(score<3){assert.equal((await store.accept(word.toUpperCase()+'!')).type,'duplicate');assert.equal(store.read().score,score)}}
 assert.equal(store.read().phase,'ending');assert.equal((await store.accept('snowy')).type,'stale');assert.equal(store.read().accepted.length,3);
});
test('every original weather word is an admissible candidate, not a34-word completion requirement',async()=>{
 for(const word of vocab.words){const {store}=setup();await toBattle(store);assert.equal((await store.accept(word)).type,'accepted',word);assert.equal(store.read().score,1)}
});
test('resume reproduces current line, accepted set, stage and Ending, with unrelated/old Saves untouched',async()=>{
 const {storage,lock,store}=setup();storage.setItem('quest.v2.test.S008','unchanged');storage.setItem('old-mistfang-save','not imported');
 await store.next('intro',0);let restored=createStore({storage,locks:lock,words:vocab.words,introLength,endingLength});assert.equal(restored.read().intro,1);
 for(let i=1;i<introLength;i++)await restored.next('intro',i);await restored.accept('rain');await restored.accept('snow');
 restored=createStore({storage,locks:lock,words:vocab.words,introLength,endingLength});assert.equal(restored.read().score,2);assert.deepEqual(restored.read().accepted,['rain','snow']);assert.equal((await restored.accept('rain')).type,'duplicate');
 await restored.accept('sun');await restored.next('ending',0);assert.equal(restored.read().ending,1);await restored.next('ending',1);assert.equal(restored.read().phase,'complete');await restored.handoff();assert.equal(restored.read().handoff,true);
 assert.equal(storage.getItem('quest.v2.test.S008'),'unchanged');assert.equal(storage.getItem('old-mistfang-save'),'not imported');
});
test('multi-tab transactions never double-advance, lose another answer or exceed3',async()=>{
 const {storage,lock,store:a}=setup(),b=createStore({storage,locks:lock,words:vocab.words,introLength,endingLength});
 await Promise.all([a.next('intro',0),b.next('intro',0)]);assert.equal(a.read().intro,1);
 for(let i=1;i<introLength;i++)await a.next('intro',i);
 await Promise.all([a.accept('sunny'),b.accept('SUNNY!')]);assert.equal(a.read().score,1);
 await Promise.all([a.accept('rainy'),b.accept('cloudy'),a.accept('snowy')]);assert.equal(a.read().score,3);assert.equal(b.read().score,3);assert.equal(a.read().accepted.length,3);
 assert.equal((await b.next('intro',2)).type,'stale');assert.equal(b.read().phase,'ending');
});
test('quota failure does not publish uncommitted progress; corrupt data never advances',async()=>{
 const {storage,store}=setup();storage.fail=true;await assert.rejects(store.next('intro',0),/QUOTA/);assert.equal(store.read().intro,0);storage.fail=false;
 storage.setItem(store.prefix+'word.sun','bad json');storage.setItem(store.prefix+'intro.99',JSON.stringify({schemaVersion:1,kind:'intro',value:99}));assert.equal(store.read().phase,'intro');assert.equal(store.read().score,0);assert.equal(store.read().corrupt,2);
});
test('real certified Runner presents each new Story line and the full Ending',async()=>{
 const {store}=setup(),speech={recognize:async()=>({status:'final',text:'sunny'}),cancel(){}};const session=createSession({story,store,speech});
 await session.refresh();for(let i=0;i<introLength;i++){assert.equal(session.view().line.text,story.scenes.intro.steps.filter(s=>s.type==='line')[i].text);await session.next('intro',i)}
 assert.equal(session.view().phase,'battle');for(const word of ['sunny','rainy','cloudy'])await store.accept(word);await session.refresh();
 assert.equal(session.view().line.text,'Very good! You may pass. Good luck!');await session.next('ending',0);assert.equal(session.view().line.text,'Thank you, Mistfang!');await session.next('ending',1);assert.equal(session.view().phase,'complete');assert.equal(await session.handoff(),true);
});
test('a delayed recognition result cannot revive a cleared battle in another tab',async()=>{
 const {store}=setup();await toBattle(store);await store.accept('sunny');await store.accept('rainy');let finish;const speech={recognize:()=>new Promise(r=>finish=r),cancel:()=>finish?.({status:'cancelled'})};
 const session=createSession({story,store,speech});await session.refresh();const pending=session.speak();await new Promise(r=>setImmediate(r));assert(session.view().listening);
 await store.accept('cloudy');await session.refresh();assert.equal(session.view().phase,'ending');finish({status:'final',text:'snowy'});await pending;assert.equal(session.view().phase,'ending');assert.equal(session.view().score,3);
});
test('recognition error/permission denial never advances',async()=>{
 const {store}=setup();await toBattle(store);const session=createSession({story,store,speech:{recognize:async()=>({status:'permission-denied'}),cancel(){}}});await session.refresh();await session.speak();assert.equal(session.view().score,0);assert.match(session.view().feedback,/許可/);
});
test('all pre-existing tracked code/data/Graphic/Audio from certified PR61 are byte unchanged',()=>{
 const root=path.resolve(__dirname,'../../..');const existing=cp.execFileSync('git',['ls-tree','-r','--name-only',manifest.engineSHA],{cwd:root,encoding:'utf8'}).trim().split('\n');
 const diff=cp.execFileSync('git',['diff',manifest.engineSHA,'--',...existing],{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024});assert.equal(diff,'');
});
