'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Pico=require('./index.js');

function input(key='battle/0',changes={}){
 return {apiVersion:1,key,mode:'question',goalJa:'違う天気の単語を3つ言おう',
   hints:['sunny のような天気の単語を言ってね','sunny、rainy、cloudyを考えてね','sunny / rainy / cloudy'],
   speech:{state:'ready',recognizedText:null,feedbackJa:null},...changes};
}
test('Pico remains one independent API, not a Story-specific controller',()=>{
 assert.equal(Pico.API_VERSION,1);
 assert.equal(typeof Pico.createPicoSupport,'function');
 assert.equal(typeof Pico.createView,'function');
});
test('same Pico projects both Story and vocabulary question using public API',()=>{
 const pico=Pico.createPicoSupport();
 const story=pico.update({apiVersion:1,key:'story/1',mode:'story',english:'Pico：Hello!',japanese:'こんにちは'});
 assert.equal(story.kind,'story');
 assert.equal(story.buttons.length,2);
 const battle=pico.update(input());
 assert.equal(battle.kind,'question');
 assert.deepEqual(battle.buttons.map(x=>x.id),['REQUEST_SPEECH','OPEN_SUPPORT']);
 assert.equal(battle.rescue.id,'SKIP_QUESTION');
 assert.equal(battle.dialogueHeight,108);
});
test('support exactly 1→2→3→3; question key resets state',()=>{
 const pico=Pico.createPicoSupport();pico.update(input());
 for(const stage of [1,2,3,3]){
   const act=pico.act('OPEN_SUPPORT');assert.equal(act.type,'OPEN_SUPPORT');
   const screen=pico.screen();assert.equal(screen.supportStage,stage);
   assert.match(screen.secondary,/ピコ：/);
   assert.equal(screen.buttons.length,2);
   assert.equal(screen.rescue.id,'SKIP_QUESTION');
 }
 const next=pico.update(input('battle/1'));assert.equal(next.supportStage,0);
});
test('recognized wrong speech and no-speech feedback use one Pico view',()=>{
 const pico=Pico.createPicoSupport();
 const wrong=pico.update(input('battle/0',{speech:{state:'ready',recognizedText:'apple',feedbackJa:'apple と聞こえたよ。もう一度話してみよう。'}}));
 assert.match(wrong.secondary,/apple と聞こえたよ/);
 assert.equal(wrong.dialogueHeight,140);
 assert.equal(wrong.rescue.id,'SKIP_QUESTION');
 const noSpeech=pico.update(input('battle/0',{speech:{state:'ready',recognizedText:null,feedbackJa:'うまく聞き取れなかったピコ。'}}));
 assert.match(noSpeech.secondary,/聞き取れなかった/);
});
test('rescue is declared by Pico and not duplicated in question buttons',()=>{
 const pico=Pico.createPicoSupport();
 pico.update(input());
 const first=pico.screen();
 assert.equal(first.buttons.some(b=>b.id==='SKIP_QUESTION'),false);
 assert.equal(first.rescue.label,'冒険に戻る');
 const action=pico.act('SKIP_QUESTION');
 assert.equal(action.type,'SKIP_QUESTION');
});
test('Director-approved four-button Story support layout remains unchanged',()=>{
 const pico=Pico.createPicoSupport();
 pico.update({apiVersion:1,key:'story/1',mode:'story',english:'Hello!',japanese:'こんにちは'});
 pico.act('OPEN_SUPPORT');
 const screen=pico.screen();
 assert.equal(screen.kind,'story-support');
 assert.equal(screen.buttons.length,4);
});

test('Battle inline rescue fixes three adjacent actions without changing Story 2→4',()=>{
 const pico=Pico.createPicoSupport();
 const s=pico.update({apiVersion:1,key:'story',mode:'story',english:'Hello',japanese:'こんにちは',inlineRescue:true});
 assert.deepEqual(s.buttons.map(x=>x.id),['NEXT','OPEN_SUPPORT']);
 pico.act('OPEN_SUPPORT');assert.deepEqual(pico.screen().buttons.map(x=>x.id),['NEXT','SHOW_ENGLISH','SHOW_JAPANESE','REPLAY']);
 for(const state of ['ready','listening']){
  pico.update(input('battle/inline',{inlineRescue:true,speech:{state}}));
  assert.deepEqual(pico.screen().buttons.map(x=>x.id),['REQUEST_SPEECH','OPEN_SUPPORT','SKIP_QUESTION']);assert.equal(pico.screen().rescue,null);
  assert.equal(pico.screen().buttons[0].disabled,state==='listening');
  const old=pico.screen().revision;pico.update(input('battle/next',{inlineRescue:true}));assert.equal(pico.act('SKIP_QUESTION',old),null);
 }
});
