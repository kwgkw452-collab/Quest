/* The standalone test surface uses ONLY PicoSupport (no Story or Battle engine). */
(function(){'use strict';
const $=id=>document.getElementById(id);
const pico=PicoSupport.createPicoSupport();
const view=PicoSupport.createView({document,root:$('dialogue'),rescueRoot:$('stage')});
let mode='story',serial=0,wrong=false;
const events=[];
function project(){
 const input=mode==='story'?
 {apiVersion:1,key:'story/'+serial,mode:'story',english:'Pico: Let’s go to Long River Village.',japanese:'ロングリバー村へ行こう。'}:
 {apiVersion:1,key:'battle/'+serial,mode:'question',inlineRescue:true,goalJa:'天気の英単語を3つ言ってね。',
 hints:['天気を表す言葉を考えてね。','雨や雪などがヒントだよ。','rain などを言ってね。'],
 speech:{state:'ready',recognizedText:wrong?'apple':null,feedbackJa:wrong?'apple と聞こえたよ。もう一度話してね。':''}};
 const screen=pico.update(input);
 view.render(screen,act);
 $('meta').textContent=mode+' / ボタン '+screen.buttons.length+'個 / ヒント '+screen.supportStage+' / 高さ '+screen.dialogueHeight+'px';
 $('story').setAttribute('aria-pressed',String(mode==='story'));
 $('battle').setAttribute('aria-pressed',String(mode==='battle'));
 return screen;
}
function act(type,revision){
 const e=pico.act(type,revision);if(!e)return;
 events.push(e.type);$('log').textContent=events.join(' → ');
 if(type==='NEXT'||type==='SKIP_QUESTION'){serial++;wrong=false;}
 if(type==='REQUEST_SPEECH'){wrong=true;}
 project();
}
$('story').onclick=()=>{mode='story';serial++;wrong=false;project();};
$('battle').onclick=()=>{mode='battle';serial++;wrong=false;project();};
$('wrong').onclick=()=>{mode='battle';wrong=true;project();};
$('next').onclick=()=>{serial++;wrong=false;project();};
window.PicoStandalone=Object.freeze({snapshot:()=>({mode,screen:pico.screen(),events:events.slice()}),next:()=>{serial++;wrong=false;project();}});
project();
})();