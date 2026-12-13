import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createMonsterBattle} from '../monster-battle/monster-battle.mjs';
const require=createRequire(import.meta.url);
const {createRunner}=require('../runner.cjs');
const vocabulary=JSON.parse(readFileSync(new URL('./vocabulary.json',import.meta.url),'utf8'));
const story=JSON.parse(readFileSync(new URL('./story.json',import.meta.url),'utf8'));
test('full 34-word LOCK, first lines, no S008 or persistent save',()=>{
 assert.equal(vocabulary.length,34);
 assert.equal(story.scenes.intro.steps[1].text,"The fog is thick. We can't go any more.");
 assert.equal(story.scenes.ending.steps[1].text,'Thank you, Mistfang!');
 const content=readFileSync(new URL('./main.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(content,/localStorage|sessionStorage|indexedDB|S008/);
 assert.match(content,/createRunner/);assert.match(content,/createBrowserSpeech/);
});
test('S005 certified runner drives Mistfang intro, not an invented Story runner',async()=>{
 const r=createRunner(story);let count=0;while(true){
  const e=await r.advance();if(e.type==='line'){count++;continue;}
  assert.equal(e.type,'end');break;
 } assert.equal(count,12);
});
test('mistake prints actual recognized text; hints 1 2 3 3; no automatic advance',async()=>{
 const b=createMonsterBattle({vocabulary});
 await b.speak(async()=>({status:'final',text:'apple'}));
 assert.match(b.state().feedback,/apple と聞こえたよ/);
 assert.equal(b.state().count,0);
 for(let n of [1,2,3,3]){b.help();assert.equal(b.state().support,n);}
 await b.speak(async()=>({status:'no-speech'}));
 assert.equal(b.state().count,0);
 assert.match(b.state().feedback,/聞き取れなかった/);
});
test('three distinct weather words change four images; repeats never advance',async()=>{
 const b=createMonsterBattle({vocabulary});
 assert.equal(b.state().count,0);
 for(let [word,expected] of [['sunny',1],['sunny',1],['rainy',2],['cloudy',3]]){
  await b.speak(async()=>({status:'final',text:word}));assert.equal(b.state().count,expected);
 } assert.equal(b.state().completed,true);
});
test('rescue never records fake correct words and a fresh run begins at zero',async()=>{
 const b=createMonsterBattle({vocabulary});
 await b.speak(async()=>({status:'final',text:'sunny'}));
 b.skip();assert.equal(b.state().skipped,true);assert.equal(b.state().count,1);
 const restart=createMonsterBattle({vocabulary});
 assert.equal(restart.state().count,0);
});
test('cancelled microphone result cannot alter progress',async()=>{
 const b=createMonsterBattle({vocabulary});let complete;
 const p=b.speak(()=>new Promise(r=>{complete=r}));
 b.cancel();complete({status:'final',text:'sunny'});await p;
 assert.equal(b.state().count,0);
});
