/* Integration host: certified Story Runner + Monster domain + ONE shared Pico view.
   Generic verification data only. No Mistfang narrative, artwork or S008 link. */
(function(){'use strict';
const by=id=>document.getElementById(id),events=[],hints=MonsterWeatherHints.WEATHER_HINTS;
const pico=PicoSupport.createPicoSupport(),view=PicoSupport.createView({document,root:by('dialogue'),rescueRoot:by('stage')});
const speech=QuestV2.createBrowserSpeech({env:window,timeoutMs:12000});
let battle=null,bridge=null,session=null,phase='story',runner=null,current=null,busy=false,serial=0;
const pack=(ending=false)=>({schemaVersion:1,id:'S999',title:'Monster contract fixture',entry:'demo',sceneOrder:['demo'],scenes:{demo:{steps:[{type:'line',speaker:'Pico',text:ending?'The battle is over. Let’s continue.':'Let’s try a weather word battle.',supportText:ending?'バトルが終わったよ。冒険を続けよう。':'天気の単語バトルを試してみよう。'},{type:'end'}]}},challenges:{},saveKeys:{}});
function log(type,detail={}){events.push({type,...detail});by('events').textContent=events.map(e=>JSON.stringify(e)).join('\n');}
function graphic(){const s=battle?.state(),n=s?.graphicStage||0;by('art').dataset.stage=String(n);by('art').textContent='Graphic Stage '+n;by('status').textContent=phase==='battle'?'異なる正解 '+s.count+' / '+s.goal:phase==='end'?'Battle終了：'+(s.skipped?'救済（正解加算なし）':'3語クリア'):phase==='complete'?'検証Story終了':'Story Engine → 共通Pico Support';}
function draw(){graphic();if(phase==='battle')view.render(bridge.sync(),onAction);else if(current)view.render(pico.update({apiVersion:1,key:phase+'/'+serial,mode:'story',english:current.speaker+': '+current.text,japanese:current.supportText}),onAction);}
async function nextStory(){if(busy)return;busy=true;try{const event=await runner.advance();log('story',event);if(event.type==='line'){current=event;serial++;draw();}else if(event.type==='end'&&phase==='story')startBattle();else if(event.type==='end'){phase='complete';current=null;view.hide();graphic();}}finally{busy=false;}}
function finish(){if(phase!=='battle')return;session.dispose();phase='end';runner=QuestV2.createRunner(pack(true));nextStory();}
function changed(){const state=battle.state();log('battle',{state});if(state.completed||state.skipped)finish();else draw();}
function startBattle(){
 battle=MonsterBattle.createBattle({words:['sunny','rain','rainy','cloudy','snowy']});
 bridge=MonsterPicoBridge.createBridge({battle,session:'fixture',inlineRescue:true,goalJa:'違う天気の単語を3つ言おう',hints});
 session=MonsterSpeechSession.createSpeechSession({battle,recognize:speech.recognize,cancelSpeech:speech.cancel,onChange:changed});phase='battle';draw();log('battle-start',{state:battle.state()});
}
function onAction(type,revision){
 if(phase==='story'||phase==='end'){const event=pico.act(type,revision);if(!event)return;if(type==='NEXT')nextStory();else draw();return;}
 if(phase!=='battle'||!bridge.act(type,revision))return;
 if(type==='OPEN_SUPPORT'){draw();log('support',{stage:bridge.screen().supportStage});}
 if(type==='SKIP_QUESTION'){log('SKIP_QUESTION');session.skip();}
 if(type==='REQUEST_SPEECH')session.speak();
}
window.addEventListener('pagehide',()=>session?.dispose());
// Read-only evidence API. No cursor, word or outcome injection.
window.MonsterDemo=Object.freeze({snapshot:()=>({phase,state:battle?.state(),screen:phase==='battle'?bridge.screen():pico.screen()}),events:()=>events.slice(),picoView:PicoSupport.createView});
runner=QuestV2.createRunner(pack());nextStory();
})();
