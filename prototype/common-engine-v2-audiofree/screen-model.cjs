'use strict';
// The only product control policy. Legacy Communication.actions is not an input.
const LABELS=Object.freeze({next:'次へ',pico:'ピコサポート',english:'英文を見る',japanese:'日本語を見る',replay:'もう一度聞く',talk:'話す',rescue:'冒険に戻る',back:'冒険に戻る',resume:'冒険を再開',restart:'最初からやり直す',retry:'保存地点から再試行','document-next':'次の文','document-done':'読み終えた','document-language':'日本語'});
function button(id,disabled=false,label=LABELS[id]){if(!Object.hasOwn(LABELS,id))throw Error('UNKNOWN_SCREEN_COMMAND');return Object.freeze({id,label,disabled,title:id==='replay'?'音響凍結中':''});}
function projectScreen({phase='ready',state,event,line,opened=false,language='en',documentCursor=0,documentLanguage='en',notice='',error=''}={}){
 let result;
 if(phase==='loading')result={kind:'loading',text:'Storyを読み込み中…',secondary:'',buttons:[]};
 else if(phase==='error')result={kind:'error',text:'エラー：'+error,secondary:'',buttons:[button('retry')]};
 else if(state?.status==='QUESTION'){
  const q=state.question,listening=q.state==='LISTENING';
  result={kind:'question',text:q.goalJa,secondary:notice||q.displayText||'',threeRow:!!(q.supportStage||q.feedbackJa||notice),buttons:[button('talk',listening),button('pico')],rescue:button('rescue')};
 }else if(state?.status==='BATTLE'){
  const b=state.battle;result={kind:'battle',text:b.prompt||'単語を言おう',secondary:b.status==='LISTENING'?'聞き取り中…':b.feedback||'',buttons:[button('talk',b.status==='LISTENING','英単語を話す'),button('back')]};
 }else if(state?.status==='DOCUMENT'){
  const content=state.feature.content,lines=content.lines||[],item=lines[documentCursor];
  result={kind:'document',text:(content.title||'文書')+(lines.length?' ('+(documentCursor+1)+' / '+lines.length+')':''),secondary:item?(documentLanguage==='ja'?item.japanese:item.english)||'':(content.body||[]).join('\n'),buttons:lines.length?[button('document-language',false,documentLanguage==='en'?'日本語':'English'),button(documentCursor<lines.length-1?'document-next':'document-done'),button('back')]:[button('document-done')]};
 }else if(state?.status==='RETURNED')result={kind:'returned',text:'冒険に戻りました。',secondary:'再開するStoryを選択できます。保存地点がある場合は、そこから再開します。',buttons:[button('resume'),button('restart')]};
 else if(state?.status==='ENDED')result={kind:'end',text:'このStoryをクリアしました。',secondary:JSON.stringify(state.flags),buttons:[]};
 else if(line){
  const english=(line.speaker?line.speaker+'：':'')+line.text;
  result={kind:opened?'story-support':'story',text:language==='ja'&&line.supportText?line.supportText:english,secondary:'',buttons:opened?[button('next'),button('english'),button('japanese',!line.supportText),button('replay',true)]:[button('next'),button('pico')]};
 }else result={kind:'ready',text:'処理状態：'+(event?.type||'ready'),secondary:'',buttons:state?.status==='READY'?[button('next')]:[]};
 return Object.freeze({...result,threeRow:!!result.threeRow,buttons:Object.freeze(result.buttons),scene:state?.scene||'',status:state?.status||phase});
}
function allows(screen,id){return [...screen.buttons,...(screen.rescue?[screen.rescue]:[])].some(b=>b.id===id&&!b.disabled);}
module.exports={projectScreen,allows,SCREEN_COMMANDS:LABELS,PLAYER_UI_VERSION:1};
