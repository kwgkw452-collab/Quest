/* Director-approved Vocabulary Battle weather hints.
   Vocabulary recalls Japanese concepts before an English example appears.
   These are DATA passed to the shared Pico Support API, not a new Pico engine. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.MonsterWeatherHints=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const WEATHER_HINTS=Object.freeze([
 '天気に関する単語を言ってみよう。晴れとか？',
 '雨とか、雪とかもあるね。',
 'rain などの単語を言ってみよう。'
]);
return Object.freeze({WEATHER_HINTS});
});
