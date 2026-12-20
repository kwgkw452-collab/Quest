/* S009 only. The common Monster Battle engine still owns scoring and progression. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./vendor/monster-engine/index.js'));
 else root.FarmRules=factory(root.MonsterBattle);
})(globalThis,function(MonsterBattle){
 'use strict';
 const {normalize}=MonsterBattle;
 const words=Object.freeze(['rice','wheat','corn','barley','oats','rye','carrot','pumpkin','potato','onion','radish','cabbage','bell-pepper','eggplant','cucumber','lettuce','spinach','broccoli','tomato','sweet-potato','turnip','cauliflower']);
 const aliases=Object.freeze({maize:'corn',oat:'oats',carrots:'carrot',pumpkins:'pumpkin',potatoes:'potato',onions:'onion',radishes:'radish',daikon:'radish',daikons:'radish','daikon radish':'radish','daikon radishes':'radish','white radish':'radish','white radishes':'radish','japanese radish':'radish','japanese radishes':'radish',cabbages:'cabbage','bell pepper':'bell-pepper','bell peppers':'bell-pepper','green pepper':'bell-pepper','green peppers':'bell-pepper','green bell pepper':'bell-pepper','green bell peppers':'bell-pepper',eggplants:'eggplant',aubergine:'eggplant',aubergines:'eggplant',cucumbers:'cucumber',lettuces:'lettuce',tomatoes:'tomato','sweet potato':'sweet-potato','sweet potatoes':'sweet-potato','sweet-potatoes':'sweet-potato',turnips:'turnip',cauliflowers:'cauliflower'});
 const canonical=word=>Object.prototype.hasOwnProperty.call(aliases,word)?aliases[word]:word;
 const fruits=new Set('apple apples banana bananas orange oranges grape grapes strawberry strawberries peach peaches pear pears plum plums cherry cherries pineapple pineapples melon melons watermelon watermelons lemon lemons lime limes mango mangoes mangos blueberry blueberries raspberry raspberries kiwi kiwis persimmon persimmons fig figs tangerine tangerines grapefruit grapefruits'.split(' '));
 const fruitHelp='フルーツは今回はダメだよ。穀類か野菜を言ってね！';
 const goalJa='穀類か野菜を、英語で違うものを3つ言おう。';
 const hints=Object.freeze([fruitHelp,'ごはんになる穀物や、パンの材料になる穀物を思い出してみて。','rice、wheat、corn などが使えるよ。']);
 function createFarmBattle(){
  const engine=MonsterBattle.createBattle({words,goal:3});
  let fruitNotice=false;
  const state=()=>{const s=engine.state();return fruitNotice?Object.freeze({...s,feedbackJa:fruitHelp}):s;};
  function observe(result){
   if(engine.state().phase==='done')return state();
   const word=result?.status==='final'?normalize(result.text):'';
   fruitNotice=fruits.has(word);
   const term=canonical(word);
   engine.observe(term!==word?{...result,text:term}:result);
   return state();
  }
  function clearAnd(action){fruitNotice=false;engine[action]();return state();}
  return Object.freeze({state,observe,listening:()=>clearAnd('listening'),cancel:()=>clearAnd('cancel'),skip:()=>clearAnd('skip'),isVocabulary:value=>engine.isVocabulary(canonical(normalize(value)))});
 }
 return Object.freeze({createFarmBattle,words,hints,goalJa,fruitHelp});
});
