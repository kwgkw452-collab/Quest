(function(){'use strict';
const by=id=>document.getElementById(id),root=by('dialogue'),status=by('status');
const pico=PicoSupport.createPicoSupport();
const view=PicoSupport.createView({document,root,rescueRoot:by('stage')});
let battle=null,bridge=null,phase='story',spoken=0;
const script=['apple','sunny','sunny','rainy','cloudy'];
const hints=['sunnyのような天気を表す単語を言ってね','rainyやcloudyも使えるよ','sunny / rainy / cloudy と言ってね'];
function log(event){by('events').textContent+=event+'\n';}
function showStory(){
 phase='story';view.render(pico.update({apiVersion:1,key:'story/intro',mode:'story',english:'Pico: Welcome to the valley!',japanese:'谷へようこそ！'}),onAction);
 status.textContent='Story Engine → 共通Pico Support';
}
function showBattle(){
 phase='battle';const s=battle.state();
 status.textContent='Monster Battle Engine: '+s.count+'/3'+(s.skipped?' (救済)':'');
 if(s.completed||s.skipped){phase='end';view.render(pico.update({apiVersion:1,key:'story/ending',mode:'story',english:'Mistfang: Good luck!',japanese:'元気でね！'}),onAction);return;}
 const screen=bridge.sync();view.render(screen,onAction);log('draw count='+s.count+' hint='+screen.supportStage);
}
function onAction(type,revision){
 if(phase==='story'){const e=pico.act(type,revision);if(!e)return;if(type==='NEXT'){battle=MonsterBattle.createBattle({words:['sunny','rainy','cloudy','snowy']});bridge=MonsterPicoBridge.createBridge({battle,session:'test',goalJa:'違う天気の単語を3つ言おう',hints});showBattle();}else showStory();return;}
 if(phase==='end'){const e=pico.act(type,revision);if(e&&type==='NEXT')showStory();else showBattle();return;}
 const accepted=bridge.act(type,revision);if(!accepted)return;
 if(type==='OPEN_SUPPORT')return showBattle();
 if(type==='SKIP_QUESTION'){battle.skip();log('SKIP_QUESTION');return showBattle();}
 if(type==='REQUEST_SPEECH'){const word=script[Math.min(spoken++,script.length-1)];battle.observe({status:'final',text:word});log('heard '+word);return showBattle();}
}
window.__test={get:()=>({phase,state:battle?.state(),screen:bridge?.screen(),spoken}),simulate:text=>{battle.observe({status:'final',text});showBattle();}};
showStory();
})();