(function () {
  'use strict';
  const WORDS = Object.freeze(['sun','sunny','rain','rainy','cloud','cloudy','snow','snowy','wind','windy','fog','foggy','mist','misty','storm','stormy','thunder','lightning','rainbow','shower','ice','frost','hot','cold','warm','cool','fine','clear','wet','dry','humid','weather','frosty','chilly']);
  const GOAL = '天候に関する英単語を3つ言おう';
  const TARGET = 3;
  const GRAPHICS = Object.freeze([0, 1, 2, 3].map(stage => './assets/mistfang_stage_' + stage + '.png'));

  function stageForCorrect(count) {
    if (!Number.isInteger(count) || count < 0 || count > TARGET) throw Error('INVALID_MISTFANG_PROGRESS');
    return count;
  }

  function isProgress(words) {
    return Array.isArray(words) && words.length <= TARGET &&
      new Set(words).size === words.length && words.every(word => WORDS.includes(word));
  }

  function pack(count = 0) {
    return {
      schemaVersion: 1, id: 'S889', title: 'Mistfang',
      entry: 'battle', sceneOrder: ['battle', 'ending'], saveKeys: {}, challenges: {},
      battles: {mistfang: {words: Array.from({length: TARGET - count}, () => ({prompt: GOAL, answers: WORDS}))}},
      scenes: {
        battle: {steps: [{type: 'battle', id: 'mistfang'}, {type: 'goto', to: 'ending'}]},
        ending: {steps: [{type: 'line', text: 'The mist is gone!'}, {type: 'end'}]}
      }
    };
  }

  const rules = {WORDS, GOAL, TARGET, GRAPHICS, stageForCorrect, isProgress, pack};
  if (typeof module === 'object' && module.exports) module.exports = rules;
  else window.MistfangRules = rules;
})();
