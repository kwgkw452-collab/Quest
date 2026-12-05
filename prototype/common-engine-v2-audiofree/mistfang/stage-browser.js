(function () {
  'use strict';

  const oldSaveKeys = ['quest.v2.mistfang.progress.v1', 'quest.v2.mistfang.progress.v2'];
  const saveKey = 'quest.v2.mistfang.progress.v3';
  const locks = window.navigator.locks;
  const lockName = saveKey;
  const sessionOnly = 'この環境では進行を保存できません。';
  const {GOAL, TARGET, GRAPHICS: assets, stageForCorrect: stageAt, isProgress, pack} = window.MistfangRules;
  const message = document.getElementById('message');
  const graphic = document.getElementById('graphic');
  const stage = document.getElementById('stage');
  const debug = document.getElementById('debug');
  const speak = document.getElementById('speak');
  const nextStory = document.getElementById('continue-s008');
  let runner, speech, resumeCount, sharedGeneration, completed, persistent;
  let generation = 0;

  let answered = [], attemptWord = '', duplicate = false;

  function progressAt(correctWords, token) {
    return {
      version: 3, generation: token, correctWords,
      stage: stageAt(correctWords.length), purified: correctWords.length === TARGET
    };
  }

  function readProgress() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(saveKey));
      if (saved?.version === 3 && typeof saved.generation === 'string' && saved.generation &&
          isProgress(saved.correctWords)) {
        const expected = progressAt(saved.correctWords, saved.generation);
        if (saved.stage === expected.stage && saved.purified === expected.purified) return expected;
      }
    } catch {
      // An inaccessible or invalid checkpoint does not grant progress.
    }
    return progressAt([], null);
  }

  function writeProgress(correctWords, token = window.crypto.randomUUID()) {
    const progress = progressAt(correctWords, token);
    window.localStorage.setItem(saveKey, JSON.stringify(progress));
    return progress;
  }

  function openProgress(restart) {
    if (restart || window.localStorage.getItem(saveKey) === null) return writeProgress([]);
    return readProgress();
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
    report(type, TARGET, 'end');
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
    let oldSave = false;
    if (!progress) {
      try {
        oldSave = !restart && window.localStorage.getItem(saveKey) === null &&
          oldSaveKeys.some(key => window.localStorage.getItem(key) !== null);
        progress = persistent
          ? await locks.request(lockName, () => serial === generation && openProgress(restart))
          : restart ? progressAt([], null) : readProgress();
      } catch {
        persistent = false;
        progress = readProgress();
      }
    }
    if (serial !== generation) return;
    answered = progress.correctWords;
    resumeCount = answered.length;
    sharedGeneration = progress.generation;
    completed = false;
    draw(resumeCount);
    if (resumeCount === TARGET) {
      showCompletion('restored');
      if (!persistent) message.textContent += ' ' + sessionOnly;
      return;
    }

    const recognizer = window.QuestV2.createBrowserSpeech({ env: window });
    speech = recognizer;
    runner = window.QuestV2.createRunner(pack(resumeCount), {
      async recognize(options) {
        const result = await recognizer.recognize(options);
        if (serial !== generation) return result;
        attemptWord = result?.status === 'final' ? window.QuestV2.normalize(result.text) : '';
        duplicate = answered.includes(attemptWord);
        return duplicate ? {...result, text: ''} : result;
      },
      cancelSpeech: recognizer.cancel
    });
    await runner.advance();
    if (serial !== generation) return;
    report('ready', resumeCount);
    const supported = speech.isSupported();
    speak.disabled = !supported;
    message.textContent = !supported ? 'マイク非対応。PCのChrome/Edgeで検証してください。'
      : resumeCount ? resumeCount + ' / ' + TARGET + ' 語の保存地点から再開します。'
      : GOAL + '。';
    if (oldSave) message.textContent += ' 旧34語方式の保存とは別に、0語から始めます。';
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
        const nextWords = [...answered, attemptWord];
        if (persistent) {
          try {
            const result = await locks.request(lockName, () => {
              if (serial !== generation) return null;
              const current = readProgress();
              if (current.generation !== sharedGeneration || current.correctWords.length !== answered.length ||
                  current.correctWords.some((word, i) => word !== answered[i])) {
                return { conflict: true, progress: current };
              }
              return { conflict: false, progress: writeProgress(nextWords, current.generation ?? undefined) };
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
        answered = nextWords;
        draw(index);
      }
      if (event.type === 'complete') {
        await activeRunner.advance();
        const ending = await activeRunner.advance();
        if (serial !== generation) return;
        if (ending.type !== 'end') throw Error('MISTFANG_END_NOT_REACHED');
        showCompletion(event.type);
      } else {
        report(event.type === 'rejected' && duplicate ? 'duplicate' : event.type, index);
        message.textContent = event.type === 'accepted' ? '正解！ 次の単語へ。'
          : event.type === 'rejected' ? (duplicate ? '別の天候の英単語を言おう。' : 'もう一度挑戦しよう。') : '認識できませんでした。もう一度どうぞ。';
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
