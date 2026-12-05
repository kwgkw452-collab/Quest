'use strict';

const intro = [
  ['Pico', 'I can’t see the road.', '道が見えないよ。'],
  ['Meg', 'Look! There is a monster in the mist.', '見て！ 霧の中にモンスターがいるよ。'],
  ['Mistfang', 'Can you help me?', '助けてくれる？'],
  ['Pico', 'Say a weather word in English.', '画面に出る天気の言葉を英語で言おう。']
];
const ending = [
  ['Pico', 'The mist is gone!', '霧が晴れたよ！'],
  ['Mistfang', 'Thank you, my friends.', 'みんな、ありがとう。'],
  ['Meg', 'Look at the sign. There is Long River Village!', '道標を見て。あそこがロングリバー村ね！']
];
const prompts = [
  '太陽', '晴れた', '雨', '雨の', '雲', '曇った', '雪', '雪の', '風', '風の強い',
  '濃い霧', '濃い霧の', 'もや・薄い霧', 'もやのかかった', '嵐', '嵐の', '雷鳴', '稲妻',
  '虹', 'にわか雨', '氷', '霜', '暑い', '寒い', '暖かい', '涼しい', '晴天の',
  '雲のない', 'ぬれた', '乾いた', '湿気の多い', '天気', '霜の降りた', '肌寒い'
];
const byId = id => document.getElementById(id);
const next = byId('scene-next'), speak = byId('speak'), interrupt = byId('interrupt');
const continueStory = byId('continue-s008'), graphic = byId('graphic');
let phase = 'intro', cursor = 0, count = 0;

function line() {
  const lines = phase === 'intro' ? intro : ending;
  const [speaker, text, japanese] = lines[cursor];
  byId('text').textContent = speaker + '：' + text;
  byId('support').textContent = japanese;
  next.hidden = phase === 'ending' && cursor === lines.length - 1;
  next.textContent = phase === 'intro' && cursor === lines.length - 1 ? '挑戦する' : '次へ';
  continueStory.hidden = !next.hidden;
  speak.hidden = interrupt.hidden = true;
}

function question(feedback) {
  next.hidden = continueStory.hidden = true;
  speak.hidden = interrupt.hidden = false;
  byId('text').textContent = (count + 1) + ' / ' + prompts.length + '　' + prompts[count];
  byId('support').textContent = feedback || '天気の言葉を英語で言おう。';
}

next.addEventListener('click', () => {
  cursor++;
  if (phase === 'intro' && cursor === intro.length) {
    phase = 'battle';
    question(byId('message').textContent);
  } else {
    line();
  }
});
speak.addEventListener('click', () => question('聞き取り中…'));
continueStory.addEventListener('click', () => location.assign('../journey.html?story=S008'));
byId('restart').addEventListener('click', () => {
  phase = 'intro';
  cursor = count = 0;
  graphic.classList.remove('clearing');
  next.disabled = true;
  line();
});
window.addEventListener('mistfang-progress', ({detail}) => {
  count = detail.index;
  if (detail.ending === 'end') {
    phase = 'ending';
    cursor = 0;
    next.disabled = false;
    if (detail.type === 'complete') graphic.classList.add('clearing');
    line();
    return;
  }
  next.disabled = false;
  if (count > 0) phase = 'battle';
  if (phase === 'battle') {
    const feedback = {accepted: '正解！', rejected: 'もう一度言ってみよう。', 'no-speech': '聞き取れませんでした。もう一度どうぞ。'};
    question(feedback[detail.type] || byId('message').textContent);
  } else {
    line();
  }
});
line();
