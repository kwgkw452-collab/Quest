(function(){'use strict';
const pico=PicoSupport.createPicoSupport({onEvent:e=>{document.getElementById('events').textContent+=JSON.stringify(e)+'\n';}}),view=PicoSupport.createView({document,root:document.getElementById('dialogue'),rescueRoot:document.getElementById('stage')});
const question={apiVersion:1,key:'demo-question-1',mode:'question',goalJa:'モンスターはどこにいますか？',hints:['“Where” を使うピコ。','Where is ～? を使うピコ。','Where is the monster? と言うピコ。'],speech:{state:'ready'}};
const scenarios={Story:{apiVersion:1,key:'demo-line',mode:'story',english:'Pico: Let’s begin!',japanese:'ピコ：冒険を始めよう！'},Question:question,Listening:{...question,speech:{state:'listening'}},REJECT:{...question,speech:{state:'ready',recognizedText:'Where is the hotel?',decision:'REJECT',feedbackJa:'Where is the hotel? と聞こえたよ。もう一度話してみよう。'}},UNKNOWN:{...question,speech:{state:'ready',decision:'UNKNOWN',feedbackJa:'もう一度話してみよう。'}},NextQuestion:{...question,key:'demo-question-2',goalJa:'これはあなたの箱です。',hints:['“box” を使うピコ。','This is ～ を使うピコ。','This is your box! と言うピコ。']}};
function paint(){view.render(pico.screen(),(type,revision)=>{pico.act(type,revision);paint();});}
for(const [label,data]of Object.entries(scenarios)){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{pico.update(data);paint();};document.getElementById('scenarios').append(b);}
pico.update(scenarios.Story);paint();
})();
