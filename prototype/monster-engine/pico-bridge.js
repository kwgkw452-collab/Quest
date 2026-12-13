/* The single Pico Support API owns state, support stages, buttons and DOM.
   This adapter translates a Monster Battle observation into the Pico QUESTION API. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('../pico-support/index.js'));
 else root.MonsterPicoBridge=factory(root.PicoSupport);
})(typeof globalThis!=='undefined'?globalThis:this,function(Pico){
'use strict';
if(!Pico||Pico.API_VERSION!==1)throw Error('PICO_API_VERSION_MISMATCH');
function createBridge({battle,goalJa,hints,session='monster',inlineRescue=false}={}){
 if(!battle||typeof battle.state!=='function'||!Array.isArray(hints)||hints.length!==3)throw Error('INVALID_BATTLE_BRIDGE');
 if(hints.some(h=>typeof h!=='string')||hints.slice(0,2).some(h=>/[a-z]/i.test(h)))throw Error('MONSTER_HINTS_JAPANESE_FIRST');
 const examples=hints[2].match(/[a-z]+(?:[-'][a-z]+)*/gi)||[];
 if(!examples.length||examples.some(w=>!battle.isVocabulary(w)))throw Error('MONSTER_HINT_EXAMPLE_NOT_IN_VOCABULARY');
 const pico=Pico.createPicoSupport();
 function sync(){
   const s=battle.state();
   if(s.completed||s.skipped)return null;
   return pico.update({apiVersion:1,key:session+'/'+s.key,mode:'question',goalJa,hints,inlineRescue,
     speech:{state:s.phase==='listening'?'listening':'ready',recognizedText:s.recognizedText,feedbackJa:s.feedbackJa}});
 }
 function act(type,revision){
   const event=pico.act(type,revision);
   return event?event.type:null;
 }
 return Object.freeze({sync,act,screen:pico.screen,reset:pico.reset,
   /* ALWAYS use this view. A caller must never manually create Pico buttons. */
   createView:Pico.createView});
}
return Object.freeze({createBridge});
});
