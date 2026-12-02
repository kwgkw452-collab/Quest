'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {createHash} = require('node:crypto');
const {validate} = require('../../schema.cjs');
const {judge} = require('../../judge.cjs');
const {createRunner} = require('../../runner.cjs');
const {createSaveStore} = require('../../save.cjs');
const pack = require('./story.json');
const corpus = require('./qa-corpus.json');
const catalog = require('../catalog.json');

test('S008 catalog, V2 schema and original graphic bytes', () => {
  assert.deepEqual(validate(pack), []);
  const entry = catalog.stories.find(s => s.id === pack.id);
  assert.equal(entry.path, './S008/story.json');
  assert.equal(entry.legacySave, false);
  assert.equal(Object.keys(corpus.graphics).length, 19);
  for (const [name, sha] of Object.entries(corpus.graphics)) {
    const bytes = readFileSync(resolve(__dirname, '../../../../images/008', name));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha, name);
    assert.equal(bytes.readUInt32BE(16), 1560);
    assert.equal(bytes.readUInt32BE(20), 720);
  }
});

test('S008 approved goals and 104 Studio candidate verdicts', () => {
  let count = 0;
  for (const q of corpus.questions) {
    const current = pack.challenges[q.id];
    for (const key of ['goalJa', 'modelEn', 'hints', 'rule']) assert.deepEqual(current[key], q[key], q.id + ' ' + key);
    for (const [key, decision] of [['acceptCandidates','ACCEPT'],['rejectCandidates','REJECT'],['unknownCandidates','UNKNOWN']]) {
      for (const input of q[key]) {
        assert.equal(judge(current.rule, input).decision, decision, q.id + ' ' + input);
        count++;
      }
    }
  }
  assert.equal(corpus.questions.length, 10);
  assert.equal(count, 104);
});

test('S008 follows all 16 scenes, recall/restoration, Pico and completion', async () => {
  const visited = [], graphics = [];
  let response = '', questionCount = 0, lineCount = 0;
  const runner = createRunner(pack, {
    recognize: async () => ({status:'final', text:response}),
    onEvent(event) { if (event.type === 'scene') graphics.push(event.asset); }
  });
  for (let i = 0; i < 150; i++) {
    const event = await runner.advance();
    const scene = runner.state().scene;
    if (visited.at(-1) !== scene) visited.push(scene);
    if (event.type === 'line') lineCount++;
    if (event.type === 'challenge') {
      questionCount++;
      assert.equal(runner.state().question.supportStage, 0);
      assert.deepEqual(Array.from({length:4}, () => runner.support().view.supportStage), [1,2,3,3]);
      response = pack.challenges[event.id].modelEn;
      assert.equal((await runner.talk()).type, 'accepted');
    }
    if (event.type === 'end') break;
  }
  assert.deepEqual(visited, pack.sceneOrder);
  assert.equal(lineCount, 92);
  assert.equal(questionCount, 10);
  assert.deepEqual(graphics.map(name => name.match(/g(\d+)\.png$/)[1]), '01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 07 08 15 16 09 10 16 17 18 19'.split(' '));
  assert.equal(runner.state().status, 'ENDED');
  assert.equal(runner.state().flags.s008Completed, true);
});

test('S008 restores midway using its own store without modifying existing or legacy saves', async () => {
  const data = new Map([['quest.v2.test.S007','existing'],['eigo-de-quest:save:v2','legacy']]);
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const store = createSaveStore({storage, key:'quest.v2.test.S008'});
  const runner = createRunner(pack);
  await runner.advance();
  store.write(runner.snapshot());
  const restored = createRunner(pack, {initialSnapshot:createSaveStore({storage,key:'quest.v2.test.S008'}).read()});
  assert.equal((await restored.advance()).text, pack.scenes.scene01.steps[2].text);
  assert.equal(data.get('quest.v2.test.S007'),'existing');
  assert.equal(data.get('eigo-de-quest:save:v2'),'legacy');
});
