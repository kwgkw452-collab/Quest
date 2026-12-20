/* S009 story opening only. Draft script; not a content approval or release. */
(function(root){
 'use strict';
 const line=(speaker,text,supportText)=>({type:'line',speaker,text,supportText});
 root.S009Opening={
  schemaVersion:1,id:'S009',title:'The Big Harvest — opening draft',
  entry:'G01',sceneOrder:['G01','G02'],saveKeys:{},
  scenes:{
   G01:{steps:[
    {type:'scene',asset:'G01'},
    line('Kong','Wow!','わあ！'),
    line('Bernie','They’re working hard.','みんな、一生懸命働いているね。'),
    {type:'goto',to:'G02'}
   ]},
   G02:{steps:[
    {type:'scene',asset:'G02'},
    {type:'challenge',id:'Q01'},
    line('Farm Monster','We’re harvesting.','収穫をしているんだ。'),
    {type:'challenge',id:'Q02'},
    line('Farm Monster','Yes, please!','うん、お願い！'),
    {type:'end',result:'opening-only'}
   ]}
  },
  challenges:{
   Q01:{
    goalJa:'「何をしているの？」と聞こう。',
    modelEn:'What are you doing?',
    hints:['相手が今していることを聞いてみよう。','What are you …? で始めてみよう。','What are you doing?'],
    rule:{accept:['What are you doing?','What are you doing now?'],excludeExact:['What do you do?']}
   },
   Q02:{
    goalJa:'「手伝おうか？」と申し出よう。',
    modelEn:'Can I help?',
    hints:['自分が手伝えるか、相手に聞いてみよう。','Can I …?、Could I …?、Shall we …? などに help を続けてみよう。','Can I help?'],
    rule:{accept:['Can I help?','Can I help you?','Can we help?','Can we help you?','Could I help?','Could I help you?','Could we help?','Could we help you?','Shall I help?','Shall I help you?','Shall we help?','Shall we help you?','Shall we help with this?','Shall we help you with this?','Shall we help with the harvest?','Shall we help you with the harvest?','Shall we give you a hand?'],excludeExact:['Can you help me?','Can you help us?','Could you help me?','Could you help us?','I cannot help.','I can’t help.']}
   }
  }
 };
})(globalThis);
