import {createMonsterBattle} from '../monster-battle-v5/battle.mjs';
import {createCertifiedPicoRenderer,createCommunication} from '../monster-battle-v5/certified-pico.mjs';

const api = window.QuestV2;
const view = Object.fromEntries(['backdrop','dialogue','text','support','actions','status']
  .map(id => [id,document.getElementById(id)]));
const morning = '../../../images/backgrounds/bg_forest_morning.png';
const hints = [
  'rain のように、天気を表す英単語を言ってみよう。',
  '「晴れ」「風」「雪」など、知っている天気を思い出そう。',
  'sunny、windy、snow から、まだ言っていない単語を選ぼう。',
];

async function load(name) {
  const response = await fetch(new URL(name,import.meta.url));
  if (!response.ok) throw Error('データを読み込めませんでした。');
  return response.json();
}

async function start() {
  const [story,vocabulary] = await Promise.all([load('./story.json'),load('./vocabulary.json')]);
  const speech = api.createBrowserSpeech({env:window});
  let runner, battle, scene, count, busy;

  const ui = createCertifiedPicoRenderer(view,{
    next, talk:() => void talk(), stop, support, rescue, error,
  });

  function picture(label,path) {
    view.backdrop.style.backgroundImage = 'url("' + new URL(path,import.meta.url).href + '")';
    view.backdrop.setAttribute('aria-label',label);
  }

  function stage() {
    picture('Mistfang '+(count+1),'./assets/mistfang_stage_'+count+'.png');
    view.status.textContent = count+'/3';
  }

  function error(problem) {
    view.status.textContent = String(problem.message ?? problem);
  }

  function playScene(id) {
    scene=id;
    runner=api.createRunner(story,{
      initialSnapshot:{schemaVersion:1,storyId:story.id,scene:id,index:0,status:'READY',flags:{}},
    });
    return next();
  }

  function restart() {
    speech.cancel();
    battle=null;
    count=0;
    picture('Morning Garden',morning);
    view.status.textContent='Morning Garden';
    void playScene('intro');
  }

  async function next() {
    if (busy) return;
    busy=true;
    ui.clearButtons();
    try {
      const event=await runner.advance();
      if (event.type==='line') {
        if(scene==='intro' && runner.snapshot().index>1) {
          picture('Mistfang 1','./assets/mistfang_stage_0.png');
          view.status.textContent='霧の谷';
        }
        ui.paintDialogueLine(event);
      } else if (scene==='intro') {
        battle=createMonsterBattle({
          vocabulary:vocabulary.filter(word=>word!=='weather'),target:3,
          goal:'天気を表す英単語を3つ言おう。',hints,
          api:{...api,createCommunication},recognize:speech.recognize,cancelSpeech:speech.cancel,
        });
        paintBattle();
      } else {
        view.dialogue.className='twoRow';
        ui.setText(scene==='clear'?'Mistfangクリア':'冒険に戻りました。');
        ui.addButton('最初から',restart);
      }
    } catch (problem) {
      error(problem);
    } finally {
      busy=false;
    }
  }

  function paintBattle() {
    count=battle.view().count;
    stage();
    ui.paintQuestion(battle.view());
  }

  function stop() {
    battle.stop();
    paintBattle();
  }

  function support() {
    battle.support();
    paintBattle();
  }

  function rescue() {
    battle.rescue();
    battle=null;
    void playScene('rescue');
  }

  async function talk() {
    const active=battle;
    const result=active.speak();
    paintBattle();
    try {
      const event=await result;
      if (battle!==active || event.type==='stale') return;
      count=active.view().count;
      if (active.view().outcome==='cleared') {
        battle=null;
        stage();
        await playScene('clear');
      } else paintBattle();
    } catch(problem) {
      if (battle===active) {
        paintBattle();
        error(problem);
      }
    }
  }

  restart();
}

void start().catch(problem => {
  view.status.textContent = problem.message;
});
