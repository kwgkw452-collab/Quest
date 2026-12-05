(function () {
  'use strict';

  const legacySaveKey = 'quest.v2.mistfang.progress.v1';
  const saveKey = 'quest.v2.mistfang.progress.v2';
  const locks = window.navigator.locks;
  const lockName = saveKey;
  const sessionOnly = 'この環境では進行を保存できません。';
  const words = ['sun','sunny','rain','rainy','cloud','cloudy','snow','snowy','wind','windy','fog','foggy','mist','misty','storm','stormy','thunder','lightning','rainbow','shower','ice','frost','hot','cold','warm','cool','fine','clear','wet','dry','humid','weather','frosty','chilly'];
  const stageAt = count => count === words.length ? 3 : count >= 22 ? 2 : count >= 11 ? 1 : 0;
  const assets = [0, 1, 2, 3].map(index => './assets/mistfang_stage_' + index + '.png');
  const message = document.getElementById('message');
  const graphic = document.getElementById('graphic');
  const stage = document.getElementById('stage');
  const debug = document.getElementById('debug');
  const speak = document.getElementById('speak');
  const nextStory = document.getElementById('continue-s008');
  let runner, speech, resumeCount, sharedGeneration, completed, persistent;
  let generation = 0;

  function progressAt(count, token) {
    return {
      version: 2,
      generation: token,
      correctWords: words.slice(0, count),
      stage: stageAt(count),
      purified: count === words.length
    };
  }

  function decode(raw, version) {
    try {
      const saved = JSON.parse(raw);
      if (!saved || saved.version !== version || !Array.isArray(saved.correctWords)) return null;
      if (version === 2 && (typeof saved.generation !== 'string' || !saved.generation)) return null;
      const count = saved.correctWords.length;
      if (count > words.length || saved.correctWords.some((word, index) => word !== words[index])) return null;
      const expected = progressAt(count, saved.generation);
      return saved.stage === expected.stage && saved.purified === expected.purified ? expected : null;
    } catch {
      return null;
    }
  }

  function readProgress() {
    return decode(window.localStorage.getItem(saveKey), 2) ?? progressAt(0, null);
  }

  function writeProgress(count, token = window.crypto.randomUUID()) {
    const progress = progressAt(count, token);
    window.localStorage.setItem(saveKey, JSON.stringify(progress));
    return progress;
  }

  function openProgress(restart) {
    if (restart) return writeProgress(0);
    if (window.localStorage.getItem(saveKey) !== null) return readProgress();

    // Initialize under the same lock used by answers and resets. Older builds
    // may still write the legacy key, so it is consulted only on first migration.
    const legacy = decode(window.localStorage.getItem(legacySaveKey), 1);
    return writeProgress(legacy?.correctWords.length ?? 0);
  }

  function readWithoutLock() {
    try {
      if (window.localStorage.getItem(saveKey) === null) {
        return decode(window.localStorage.getItem(legacySaveKey), 1) ?? progressAt(0, null);
      }
      return readProgress();
    } catch {
      return progressAt(0, null);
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
    const detail = { type, index, stage: stageAt(index), ending };
    debug.textContent = JSON.stringify(detail, null, 2);
    queueMicrotask(() => window.dispatchEvent(new CustomEvent('mistfang-progress', {detail})));
  }

  function showCompletion(type) {
    completed = true;
    report(type, words.length, 'end');
    nextStory.hidden = false;
    message.textContent = 'Mistfangの霧が晴れました。';
    speak.disabled = true;
  }

  async function start(restart = false, snapshot) {
    const serial = ++generation;
    speak.disabled = true;
    if (interrupt) interrupt.disabled = true;
    nextStory.hidden = true;
    speech?.cancel();
    runner = null;
    persistent = Boolean(locks?.request);
    let progress = snapshot;
    if (!progress) {
      try {
        progress = persistent
          ? await locks.request(lockName, () => serial === generation && openProgress(restart))
          : restart ? progressAt(0, null) : readWithoutLock();
      } catch {
        persistent = false;
        progress = readWithoutLock();
      }
    }
    if (serial !== generation) return;
    resumeCount = progress.correctWords.length;
    sharedGeneration = progress.generation;
    completed = false;
    draw(resumeCount);
    if (resumeCount === words.length) {
      showCompletion('restored');
      if (!persistent) message.textContent += ' ' + sessionOnly;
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
    if (!persistent) message.textContent += ' ' + sessionOnly;
  }

  async function talk() {
    if (!runner || completed || speak.disabled) return;
    const serial = generation;
    const activeRunner = runner;
    speak.disabled = true;
    if (interrupt) interrupt.disabled = false;
    try {
      const event = await activeRunner.talk();
      if (serial !== generation) return;
      const index = resumeCount + event.view.index;
      let saved = persistent;
      if (event.type === 'accepted' || event.type === 'complete') {
        if (persistent) {
          try {
            const result = await locks.request(lockName, () => {
              if (serial !== generation) return null;
              const current = readProgress();
              if (current.generation !== sharedGeneration || current.correctWords.length !== index - 1) {
                return { conflict: true, progress: current };
              }
              return { conflict: false, progress: writeProgress(index, current.generation ?? undefined) };
            });
            if (serial !== generation) return;
            if (result.conflict) {
              await start(false, result.progress);
              return;
            }
            sharedGeneration = result.progress.generation;
          } catch {
            if (serial !== generation) return;
            saved = false;
          }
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
      if (!saved) message.textContent += ' ' + sessionOnly;
    } catch (error) {
      if (serial === generation) message.textContent = String(error);
    } finally {
      if (serial === generation && !completed) speak.disabled = false;
      if (interrupt && serial === generation) interrupt.disabled = true;
    }
  }

  const interrupt = document.getElementById('interrupt');
  interrupt?.addEventListener('click', () => speech?.cancel());
  speak.addEventListener('click', talk);
  document.getElementById('restart').addEventListener('click', () => void start(true));
  void start();
})();
