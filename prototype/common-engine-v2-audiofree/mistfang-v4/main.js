import {display, status} from './ui.js';
import {createSession} from './session.js';

const api = window.QuestV2;
const S008 = 'https://rawcdn.githack.com/kwgkw452-collab/Quest/c264d7e9b49c2e1ac21c300ba4b9f40021502bec/prototype/common-engine-v2-audiofree/unified.html?story=S008';
const morning = '../../../images/backgrounds/bg_forest_morning.png';
const graphic = stage => './assets/mistfang_stage_' + stage + '.png';

async function loadJSON(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error('データの読み込みに失敗しました。');
  return response.json();
}

async function start() {
  const [story, vocabulary] = await Promise.all([loadJSON('./story.json'), loadJSON('./vocabulary.json')]);
  // “weather” names the category. The remaining approved words have weather senses.
  const allowed = new Set(vocabulary.filter(word => word !== 'weather'));
  const introLength = story.scenes.intro.steps.length - 1;
  const endingLength = story.scenes.ending.steps.length - 1;
  const session = createSession({storage: localStorage, locks: navigator.locks, allowed, introLength, endingLength});
  const speech = api.createBrowserSpeech({env: window});
  let renderVersion = 0;
  let busy = false;

  function failure(error) {
    status.textContent = error.message;
  }

  async function perform(action) {
    if (busy) return;
    busy = true;
    document.querySelector('#actions button').disabled = true;
    let feedback = '';
    try {
      feedback = await action();
    } catch (error) {
      feedback = error.message;
    } finally {
      busy = false;
      await render(feedback).catch(failure);
    }
  }

  async function lineAt(scene, index) {
    const runner = api.createRunner(story, {
      initialSnapshot: {schemaVersion: 1, storyId: story.id, scene, index, status: 'READY', flags: {}},
    });
    return runner.advance();
  }

  async function render(feedback = '') {
    const version = ++renderVersion;
    const {intro, words, ending} = session.read();
    const count = words.length;
    if (intro < introLength || count === 3) {
      const isIntro = intro < introLength;
      const line = await lineAt(isIntro ? 'intro' : 'ending', isIntro ? intro : ending);
      if (version !== renderVersion) return;
      const isMorning = isIntro && intro === 0;
      const finalLine = !isIntro && ending === endingLength - 1;
      const action = isIntro
        ? () => perform(() => session.nextIntro(intro))
        : finalLine ? () => location.assign(S008) : () => perform(() => session.nextEnding(ending));
      display(isMorning ? 'Morning Garden' : 'Mistfang ' + (count + 1),
        isMorning ? morning : graphic(count), line.speaker + '：' + line.text,
        finalLine ? 'Long River Villageへ' : '次へ', action);
      if (finalLine) {
        const restartButton = document.createElement('button');
        restartButton.textContent = '最初から';
        restartButton.addEventListener('click', () => perform(() => session.restart()));
        document.getElementById('actions').append(restartButton);
      }
      status.textContent = isMorning ? 'Morning Garden' : isIntro ? '霧の谷' : '3/3';
      return;
    }
    display('Mistfang ' + (count + 1), graphic(count), '天気を表す英単語を3つ言おう。', '英単語を話す',
      () => perform(async () => {
        status.textContent = count + '/3　聞き取り中…';
        const heard = await speech.recognize();
        return session.answer(heard.status === 'final' ? api.normalize(heard.text) : '');
      }));
    status.textContent = count + '/3' + (feedback ? '　' + feedback : '');
  }

  session.watch(() => {
    if (!busy) void render().catch(failure);
  });
  await render();
}

void start().catch(error => {
  status.textContent = error.message;
});
