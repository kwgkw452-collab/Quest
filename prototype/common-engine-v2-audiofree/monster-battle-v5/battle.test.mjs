import test from 'node:test';
import assert from 'node:assert/strict';
import judge from '../judge.cjs';
import communication from '../communication.cjs';
import {createMonsterBattle} from './battle.mjs';

test('reuses certified feedback and support, deduplicates, and clears after three words', async () => {
  let reply = {status:'final', text:'apple'};
  const battle = createMonsterBattle({
    vocabulary:['snow','wind','fog'], target:3, goal:'Weather?', hints:['snow を言おう','冬の天気','rain'],
    api:{...judge,...communication}, recognize:async () => reply,
  });
  assert.equal((await battle.speak()).type,'unknown');
  assert.match(battle.view().displayText,/apple と聞こえたよ/);
  for (const stage of [1,2,3,3]) assert.equal(battle.support().supportStage,stage);
  reply={status:'no-speech'};
  await battle.speak();
  assert.match(battle.view().displayText,/聞き取れなかった/);
  for (const [word,count] of [['Snow!',1],['snow',1],['wind',2],['fog',3]]) {
    reply={status:'final',text:word};
    await battle.speak();
    assert.equal(battle.view().count,count);
    if (word==='Snow!') assert.equal(battle.view().supportStage,0);
  }
  assert.equal(battle.view().outcome,'cleared');
});

test('rescue preserves count and invalidates an in-flight attempt', async () => {
  let finish;
  const battle = createMonsterBattle({
    vocabulary:['rain'], target:1, goal:'Weather?', hints:['rain','天気','rain'],
    api:{...judge,...communication}, recognize:() => new Promise(resolve => {finish=resolve;}),
  });
  const pending=battle.speak();
  battle.rescue();
  finish({status:'final',text:'rain'});
  assert.equal((await pending).type,'stale');
  assert.equal(battle.view().outcome,'rescued');
  assert.equal(battle.view().count,0);
});
