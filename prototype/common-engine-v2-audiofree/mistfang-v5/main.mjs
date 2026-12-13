import {createMonsterBattle} from '../monster-battle/monster-battle.mjs';
const api=window.QuestV2,by=id=>document.getElementById(id);
const text=by('text'),support=by('support'),actions=by('actions'),dialogue=by('dialogue'),status=by('status'),rescue=by('rescue'),backdrop=by('backdrop');
const morning='../../../images/backgrounds/bg_forest_morning.png';
const art=n=>'https://rawcdn.githack.com/kwgkw452-collab/Quest/a04c4e7768e62d633bc813bab12535b74d896ced/prototype/common-engine-v2-audiofree/mistfang/assets/mistfang_stage_'+n+'.png';
const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;actions.append(b);return b};
let epoch=0,recognizer,story,battle,phase='intro',runner;
function graphic(path){backdrop.style.bottom='6.9230769cqw';backdrop.style.backgroundImage='url("'+new URL(path,location.href).href+'")';}
function render(main,secondary='',mode='twoRow'){dialogue.className=mode;text.textContent=main;support.textContent=secondary;actions.replaceChildren();rescue.replaceChildren();rescue.hidden=true;}
function runnerAt(scene){return api.createRunner(story,{initialSnapshot:{schemaVersion:1,storyId:story.id,scene,index:0,status:'READY',flags:{}}});}
async function stepStory(token){
  if(token!==epoch)return;
  const ev=await runner.advance();if(token!==epoch)return;
  if(ev.type==='line'){
    const initial=(phase==='intro'&&runner.state().index===1);
    graphic(phase==='ending'?art(3):initial?morning:art(0));
    render((ev.speaker?ev.speaker+'：':'')+ev.text);
    button('次へ',()=>stepStory(token));
    button('ピコサポート',()=>{render((ev.speaker?ev.speaker+'：':'')+ev.text,'英文を見て、次へ進もう。');button('次へ',()=>stepStory(token));});
  }else if(ev.type==='end'){
    if(phase==='intro'){phase='battle';showBattle(token);}
    else{phase='finished';graphic(art(3));render('Mistfangをクリアしました。','');button('最初から',restart);status.textContent=battle.state().skipped?'ピコの助けで通過':'天気の単語 3/3';}
  }else{render('進行エラー：'+ev.type);button('最初から',restart);}
}
function showBattle(token){
  if(token!==epoch)return;
  const s=battle.state();
  if(s.completed||s.skipped){
    phase='ending';runner=runnerAt('ending');status.textContent=s.skipped?'ピコの助けで先へ進みます（正解 '+s.count+'/3）':'天気の単語 3/3';graphic(art(3));void stepStory(token);return;
  }
  graphic(art(s.count));render('天気を表す英単語を3つ言おう。',s.feedback,s.layout);
  backdrop.style.bottom=s.layout==='threeRow'?'8.9743589cqw':'6.9230769cqw';
  status.textContent='天気の単語 '+s.count+'/3';
  const talk=button('話す',async()=>{const current=epoch;await battle.speak(()=>recognizer.recognize());if(current===epoch)showBattle(current);});talk.disabled=s.listening;
  button('ピコサポート',()=>{battle.help();showBattle(token);});
  // Keep all three actions in S005's certified action row.
  button('冒険に戻る',()=>{recognizer.cancel();battle.skip();showBattle(token);});
}
async function restart(){
  const token=++epoch;recognizer?.cancel?.();phase='intro';runner=runnerAt('intro');
  battle=createMonsterBattle({vocabulary:window.__mistfangVocabulary,goal:3});
  status.textContent='Morning Garden';await stepStory(token);
}
async function start(){
  const [s,v]=await Promise.all(['story.json','vocabulary.json'].map(async path=>{const response=await fetch(new URL(path,import.meta.url),{cache:'no-store'});if(!response.ok)throw Error('DATA_FETCH_FAILED');return response.json()}));
  story=s;window.__mistfangVocabulary=v;recognizer=api.createBrowserSpeech({env:window});await restart();
}
start().catch(error=>{render('開始できませんでした：'+error.message);button('最初から',()=>location.reload());});
