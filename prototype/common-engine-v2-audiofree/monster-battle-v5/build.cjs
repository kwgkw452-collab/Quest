'use strict';
const {readFileSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const certified=name=>readFileSync(join(__dirname,'..',name),'utf8');
function section(text,start,end) {
  const a=text.indexOf(start), b=text.indexOf(end,a);
  if(a<0||b<=a) throw Error('Certified source boundary changed: '+start);
  return text.slice(a,b);
}
const player=certified('unified.js');
const controller=certified('communication.cjs');
const adapter=`// Generated from certified PR #61 sources by build.cjs.
export function createCertifiedPicoRenderer(view, hooks) {
const {next,error}=hooks;
const {talk,stop,support,rescue}=hooks;
${section(player,'const setText=','const report=')}
const questionActions={
 talk:['話す',talk], stop:['聞き取りをやめる',stop],
 support:['ピコサポート',support], return:['冒険に戻る',rescue],
};
${section(player,'function paintQuestion','function showDocument')}
return {paintQuestion,paintDialogueLine,setText,clearButtons,addButton};
}
const localJudge=window.QuestV2.judge;
export ${section(controller,'function createCommunication','module.exports=').trimEnd()}
`;
const stage=section(certified('unified.html'),'<section class="game"','<div id="status"');
const app=join(__dirname,'../mistfang-v5');
const html=`<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Eigo DE Quest — Mistfang</title><link rel="stylesheet" href="../unified.css"><link rel="stylesheet" href="../monster-battle-v5/framing.css"></head>
<body><main><header><h1>Eigo DE Quest — Mistfang</h1></header>
${stage}<div id="status" class="status" role="status"></div>
</main><script src="../quest-v2.browser.js"></script><script type="module" src="./play.mjs"></script></body></html>
`;
for(const [file,data] of [[join(__dirname,'certified-pico.mjs'),adapter],[join(app,'index.html'),html]]) {
 if(process.argv.includes('--check')) {
  if(readFileSync(file,'utf8')!==data)throw Error('Generated file is stale: '+file);
 }else writeFileSync(file,data);
}
