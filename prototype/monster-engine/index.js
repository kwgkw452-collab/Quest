/* Reusable Monster Battle domain. No DOM, Pico, Story, Judge, storage or audio dependencies.
   The host supplies recognition results. The ONLY UI owner is Pico Support. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.MonsterBattle=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const normalize=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9'\s-]/g,' ').trim().replace(/\s+/g,' ');
function createBattle({words,goal=3}={}){
 if(!Array.isArray(words)||words.length<goal||!Number.isInteger(goal)||goal<1)throw Error('MONSTER_WORDS_INVALID');
 if(words.some(w=>typeof w!=='string'||!normalize(w)||normalize(w).includes(' ')))throw Error('MONSTER_SINGLE_WORD_REQUIRED');
 const valid=new Set(words.map(normalize));if(valid.size<goal)throw Error('MONSTER_UNIQUE_WORDS_INSUFFICIENT');
 const accepted=new Set();let revision=0,feedbackJa='',recognizedText=null,phase='ready',skipped=false;
 const state=()=>Object.freeze({count:accepted.size,goal,accepted:Object.freeze([...accepted]),feedbackJa,recognizedText,
   phase,graphicStage:Math.min(3,Math.floor(accepted.size*3/goal)),completed:accepted.size===goal,skipped,key:'monster/battle/'+revision});
 function observe(result){
   if(phase==='done')return state();
   if(result?.status!=='final'||!String(result.text||'').trim()){
     recognizedText=null;
     feedbackJa=(result?.status==='cancelled'||result?.reason==='aborted')?'聞き取りを中断したよ。もう一度話せるよ。':
       result?.status==='timeout'?'聞き取りが時間切れになったよ。もう一度話してみよう。':
       result?.status==='permission-denied'?'マイクの許可を確認してください。':
       result?.status==='unsupported'?'このブラウザは音声認識に対応していません。':'うまく聞き取れなかったピコ。';
     phase='ready';return state();
   }
   recognizedText=String(result.text).trim();const word=normalize(recognizedText);
   if(!valid.has(word)){feedbackJa=recognizedText+' と聞こえたよ。もう一度話してみよう。';phase='ready';return state();}
   if(accepted.has(word)){feedbackJa=recognizedText+' と聞こえたよ。同じ単語は数えないよ。';phase='ready';return state();}
   accepted.add(word);feedbackJa='';recognizedText=null;phase=accepted.size===goal?'done':'ready';revision++;return state();
 }
 function skip(){if(phase!=='done'){skipped=true;phase='done';feedbackJa='';recognizedText=null;}return state();}
 function listening(){if(phase==='ready'){phase='listening';feedbackJa='';recognizedText=null;}return state();}
 function cancel(){if(phase==='listening')phase='ready';return state();}
 return Object.freeze({state,observe,skip,listening,cancel,isVocabulary:value=>valid.has(normalize(value))});
}
return Object.freeze({createBattle,normalize});
});
