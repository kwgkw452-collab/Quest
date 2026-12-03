(function () {
  'use strict';

  const saveKey = 'quest.v2.mistfang.progress.v1';
  const words = ['sun','sunny','rain','rainy','cloud','cloudy','snow','snowy','wind','windy','fog','foggy','mist','misty','storm','stormy','thunder','lightning','rainbow','shower','ice','frost','hot','cold','warm','cool','fine','clear','wet','dry','humid','weather','frosty','chilly'];
  const stageAt = count => count === words.length ? 3 : count >= 22 ? 2 : count >= 11 ? 1 : 0;
  const assets = [0, 1, 2, 3].map(index => './assets/mistfang_stage_' + index + '.png');
  const message = document.getElementById('message');
  const graphic = document.getElementById('graphic');
  const stage = document.getElementById('stage');
  const debug = document.getElementById('debug');
  const speak = document.getElementById('speak');
  const nextStory = document.getElementById('continue-s008');
  let runner, speech, resumeCount, completed;
  let generation = 0;

  function progressAt(count) {
    return {
      version: 1,
      correctWords: words.slice(0, count),
      stage: stageAt(count),
      purified: count === words.length
    };
  }

  function readProgress() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(saveKey));
      if (!saved || saved.version !== 1 || !Array.isArray(saved.correctWords)) return 0;
      const count = saved.correctWords.length;
      if (count > words.length || saved.correctWords.some((word, index) => word !== words[index])) return 0;
      const expected = progressAt(count);
      return saved.stage === expected.stage && saved.purified === expected.purified ? count : 0;
    } catch {
      return 0;
    }
  }

  function draw(index) {
    const stageNumber = stageAt(index);
    stage.textContent = 'Mistfang / 段階 ' + (stageNumber + 1) + ' / 4';
    if (graphic.getAttribute('src') !== assets[stageNumber]) graphic.src = assets[stageNumber];
    graphic.dataset.stage = String(stageNumber);
    graphic.onerror = () => { message.textContent = 'GRAPHIC_MISSING: ' + assets[stageNumber]; };
  }

  function report(type, index, ending) {
    debug.textContent = JSON.stringify({ type, index, stage: stageAt(index), ending }, null, 2);
  }

  function showCompletion(type) {
    completed = true;
    report(type, words.length, 'end');
    nextStory.hidden = false;
    message.textContent = 'Mistfangの霧が晴れました。';
    speak.disabled = true;
  }

  async function start(restart = false) {
    if (restart) {
      try {
        window.localStorage.removeItem(saveKey);
      } catch {
        message.textContent = 'Mistfangの保存データを消去できませんでした。';
        return;
      }
    }
    const serial = ++generation;
    speak.disabled = true;
    nextStory.hidden = true;
    speech?.cancel();
    runner = null;
    resumeCount = readProgress();
    completed = false;
    draw(resumeCount);
    if (resumeCount === words.length) {
      showCompletion('restored');
      return;
    }

    // The runner starts a fresh battle with the remaining words. Saved answers are never replayed.
    const remaining = words.slice(resumeCount).map((word, i) => ({
      prompt: '天気に関する英単語を言おう (' + (resumeCount + i + 1) + ' / ' + words.length + ')',
      answers: [word]
    }));
    const model = {
      schemaVersion: 1, id: 'S889', title: 'Mistfang QA candidate',
      entry: 'battle', sceneOrder: ['battle', 'ending'], saveKeys: {}, challenges: {},
      battles: { mistfang: { words: remaining } },
      scenes: {
        battle: { steps: [{ type: 'battle', id: 'mistfang' }, { type: 'goto', to: 'ending' }] },
        ending: { steps: [{ type: 'line', text: 'The mist is gone!' }, { type: 'end' }] }
      }
    };
    speech = window.QuestV2.createBrowserSpeech({ env: window });
    runner = window.QuestV2.createRunner(model, {
      recognize: speech.recognize,
      cancelSpeech: speech.cancel
    });
    await runner.advance();
    if (serial !== generation) return;
    report('ready', resumeCount);
    const supported = speech.isSupported();
    speak.disabled = !supported;
    message.textContent = !supported ? 'マイク非対応。PCのChrome/Edgeで検証してください。'
      : resumeCount ? resumeCount + ' / ' + words.length + ' 語の保存地点から再開します。'
      : '34語を順番に発話してください。';
  }

  async function talk() {
    if (!runner || completed || speak.disabled) return;
    const serial = generation;
    const activeRunner = runner;
    speak.disabled = true;
    try {
      const event = await activeRunner.talk();
      if (serial !== generation) return;
      const index = resumeCount + event.view.index;
      let saved = true;
      if (event.type === 'accepted' || event.type === 'complete') {
        try {
          window.localStorage.setItem(saveKey, JSON.stringify(progressAt(index)));
        } catch {
          saved = false;
        }
        draw(index);
      }
      if (event.type === 'complete') {
        await activeRunner.advance();
        const ending = await activeRunner.advance();
        if (serial !== generation) return;
        if (ending.type !== 'end') throw Error('MISTFANG_END_NOT_REACHED');
        showCompletion(event.type);
      } else {
        report(event.type, index);
        message.textContent = event.type === 'accepted' ? '正解！ 次の単語へ。'
          : event.type === 'rejected' ? 'もう一度挑戦しよう。' : '認識できませんでした。もう一度どうぞ。';
      }
      if (!saved) message.textContent += ' この端末に進行を保存できませんでした。';
    } catch (error) {
      if (serial === generation) message.textContent = String(error);
    } finally {
      if (serial === generation && !completed) speak.disabled = false;
    }
  }

  speak.addEventListener('click', talk);
  document.getElementById('restart').addEventListener('click', () => void start(true));
  void start();
})();
