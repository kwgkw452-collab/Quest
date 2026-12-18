const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const pilot = "verification/s004-s008-integration/";

function harness(queue, usePico = true) {
  const calls = { graphics: [], audio: [], feedback: [], saves: [], questions: [], rescue: 0, supportChecks: 0 };
  const context = { console, setTimeout, clearTimeout };
  context.window = context;
  context.GameConfig = {};
  context.EffectManager = { play: async () => {}, wait: async () => {}, setBattleDamage: () => {}, setBackground: () => {} };
  context.AudioManager = { playSe: (key) => calls.audio.push(key) };
  context.AudioDatabase = { se: { battleHit: 'hit.mp3', battlePurify: 'purify.mp3' }, assets: {} };
  context.SaveManager = {
    recordMonsterEncounter: id => calls.saves.push(['encounter', id]),
    recordMonsterDefeat: id => calls.saves.push(['defeat', id])
  };
  context.MonsterBattlePresenter = { showMonster: (_, state) => calls.graphics.push(state) };
  context.DialogManager = {
    show: (_, text) => calls.feedback.push(text),
    showRecognized: () => {}, next: async () => {}, choice: async () => 'adventure_return'
  };
  context.FiniteRescue = {
    consume: () => null,
    isImmediateTechnicalFailure: () => false,
    choose: async () => { calls.rescue++; return 'retry'; }
  };
  if (usePico) context.PicoSupportController = {
    present: async options => {
      calls.feedback.push(options.supportText);
      const before = JSON.stringify(context.MonsterBattleManager.getContext());
      const graphicsBefore = JSON.stringify(calls.graphics);
      // A support view is presentation only; it resolves without submitting an answer.
      assert(options.text.includes('dog') && options.text.includes('cat') && options.text.includes('lion'));
      assert.equal(options.initialView, 'japanese');
      await Promise.resolve();
      assert.equal(JSON.stringify(context.MonsterBattleManager.getContext()), before);
      assert.equal(JSON.stringify(calls.graphics), graphicsBefore);
      calls.supportChecks++;
    },
    dismiss: () => {}
  };
  context.GameCore = { speechMission: async config => {
    calls.questions.push(config);
    const item = queue.shift();
    assert(item, 'unexpected extra recognition / battle failed to finish');
    if (item.check) item.check(context, calls);
    if (item.error) throw new Error(item.error);
    return { answer: item.answer, matched: item.matched !== false };
  } };
  context.CampDatabase = { get: id => id === "CAMP_AFTER_ST004" };
  context.MorningDatabase = { get: id => id === "MORNING_M004" };
  context.MonsterBattleManager = { start: id => ({ delegated: id }), cancel: () => "base", getContext: () => null };
  vm.createContext(context);
  const load = file => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
  ['data/word-dictionaries.js', 'data/questions.js', 'data/monsters.js', 'engine/core/story-registry.js',
    'engine/commands/story-commands.js', 'engine/managers/question-manager.js',
    ...['chimera-vocabulary.js','chimera-data.js','chimera-battle-data.js','chimera-battle-manager.js','route-006.js'].map(n => pilot+n)
  ].forEach(load);
  context.StoryRegistry.register({ id: 'S005', steps: [] });
  context.StoryRegistry.register({ id: 'S006', steps: [] });
  context.QuestIntegration006.install();
  context.QuestIntegration006.install();
  return { context, calls };
}

(async () => {
  const h = harness([]);
  const reg = h.context.StoryRegistry;
  const bridge = reg.get(reg.get('S005').nextStoryId);
  assert.deepEqual(Array.from(bridge.steps, step => step.type), ['camp','morning','monsterBattle']);
  assert.equal(bridge.steps[2].monsterId, 'm005');
  assert.equal(bridge.nextStoryId, 'S006');
  assert.equal(reg.get('S006').nextStoryId, undefined);
  assert.equal(h.context.MonsterBattleManager.start('m004').delegated, 'm004');
  const monster = h.context.MonsterDatabase.get('m005');
  const judge = text => h.context.QuestChimeraBattleData.classifyAnswer(monster, text);
  for (const entry of h.context.WordDictionaryDatabase.get(monster.battle.dictionaryId).entries) {
    for (const alias of entry.aliases) {
      for (const input of [alias, alias.toUpperCase(), `A ${alias}.`, `It's a ${alias}.`, `It’s a ${alias}!`]) {
        assert.equal(judge(input).verdict, 'ACCEPT', input);
        assert.equal(judge(input).canonical, entry.canonical, input);
      }
    }
  }
  for (const entry of h.context.WordDictionaryDatabase.get('animals.category-out.v1').entries) {
    for (const alias of entry.aliases) assert.equal(judge(`It's a ${alias}.`).verdict, 'CATEGORY_OUT', alias);
  }
  for (const input of ['xyzzy', '', 'mammal', 'reptile', 'hot dog', 'dogfish', 'catfish', 'not a dog', 'dog cat snake']) {
    assert.equal(judge(input).verdict, 'UNKNOWN', input);
  }
  assert.equal(h.context.QuestChimeraBattleData.classifyAnswer(h.context.MonsterDatabase.get('m001'), 'dog'), null);
  // Optional configuration is copied so consumers cannot mutate the registry.
  monster.battle.hitGraphics[1] = 'bad';
  monster.battle.answerClassification.feedback.UNKNOWN = 'bad';
  monster.battle.picoSupport.text = 'bad';
  assert.equal(h.context.MonsterDatabase.get('m005').battle.hitGraphics[1], 'calm');
  assert.equal(h.context.MonsterDatabase.get('m005').battle.answerClassification.feedback.UNKNOWN, 'ごめんね、ピコの辞書にはないみたい。');
  assert(h.context.MonsterDatabase.get('m005').battle.picoSupport.text.includes('dog'));

  const unchanged = (hits, graphics) => (ctx, calls) => {
    const state = ctx.MonsterBattleManager.getContext();
    assert.equal(state.hitCount, hits);
    assert.equal(state.failureCount, 0);
    assert.equal(state.hintLevel, 0);
    assert.equal(state.cleared, false);
    assert.equal(calls.graphics.length, graphics);
  };
  for (const usePico of [true, false]) {
    const queue = [
      { answer: 'bird', matched: false }, { answer: 'eagle', check: unchanged(0, 1) },
      { answer: 'owl', check: unchanged(0, 1) }, { answer: 'fish', check: unchanged(0, 1) },
      { answer: 'shark', check: unchanged(0, 1) }, { answer: 'tuna', check: unchanged(0, 1) },
      { answer: 'xyzzy', check: unchanged(0, 1) }, { answer: 'dog', check: unchanged(0, 1) },
      { answer: 'salmon', check: unchanged(1, 2) }, { answer: 'gibberish', check: unchanged(1, 2) },
      { answer: "It's a cat.", matched: false, check: unchanged(1, 2) },
      { answer: 'snake', check: unchanged(2, 3) }
    ];
    const {context: ctx, calls} = harness(queue, usePico);
    const result = await ctx.MonsterBattleManager.start('m005');
    assert.equal(result.phase, 'COMPLETE');
    assert.equal(result.hitCount, 3);
    assert.equal(result.requiredHits, 3);
    assert.deepEqual(Array.from(result.acceptedAnswers), ['dog', 'cat', 'snake']);
    assert.deepEqual(calls.graphics, ['normal', 'calm', 'peaceful', 'defeated']);
    assert.equal(result.failureCount, 0);
    assert.equal(result.hintLevel, 0);
    assert.equal(calls.rescue, 0);
    assert.equal(calls.feedback.filter(t => t === 'ほ乳類か、は虫類のなかまを言ってね！').length, 7);
    assert.equal(calls.feedback.filter(t => t === 'ごめんね、ピコの辞書にはないみたい。').length, 2);
    assert.deepEqual(calls.saves, [['encounter', 'm005'], ['defeat', 'm005']]);
    assert.equal(queue.length, 0);
    assert.equal(calls.audio.filter(k => k === 'm005HitPurify').length, 2);
    assert.equal(calls.audio.filter(k => k === 'battlePurify').length, 1);
    assert(calls.questions.every(q => q.retryOnMismatch === false));
    if (usePico) assert.equal(calls.supportChecks, 9, "support remains available for feedback, but not the intro");
  }

  for (const aliases of [['dog', 'dogs', 'Dog!'], ['hippo', 'hippopotamus', 'hippos'], ['rhino', 'rhinoceros', 'rhinos']]) {
    const queue = aliases.map(answer => ({answer})).concat([
      {answer:'cat', check: (ctx, calls) => {
        assert.equal(ctx.MonsterBattleManager.getContext().hitCount, 1);
        assert.equal(calls.graphics.length, 2);
      }}, {answer:'snake'}
    ]);
    const {context: ctx, calls} = harness(queue);
    const result = await ctx.MonsterBattleManager.start('m005');
    assert.equal(result.hitCount, 3);
    assert.equal(result.failureCount, 2, 'duplicate handling remains the existing shared policy');
    assert.deepEqual(calls.graphics, ['normal', 'calm', 'peaceful', 'defeated']);
  }

  // Technical speech failure uses the original rescue path and never changes vocabulary support stage.
  const technical = harness([{error:'no-speech'}, {answer:'dog'}, {answer:'cat'}, {answer:'snake'}]);
  const result = await technical.context.MonsterBattleManager.start('m005');
  assert.equal(result.hitCount, 3);
  assert.equal(result.failureCount, 0);
  assert.equal(technical.calls.rescue, 1);

  const paths = Object.values(h.context.MonsterDatabase.get('m005').image);
  assert.equal(paths.length, 4);
  assert.equal(new Set(paths).size, 4, "the four supplied stages must be distinct assets");
  paths.forEach(file => assert(fs.existsSync(path.join(root, file)), file));
  console.log('m005 shared Battle integration: PASS (classification, retry, 3 unique answers, 4 graphic states, support, speech rescue, reusable configuration).');
})().catch(error => { console.error(error); process.exitCode = 1; });
