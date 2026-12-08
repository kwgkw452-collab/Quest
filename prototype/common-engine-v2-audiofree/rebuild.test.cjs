'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {projectScreen,SCREEN_COMMANDS}=require('./screen-model.cjs');
const {createPlayerController}=require('./player-controller.cjs');
const {createRunner}=require('./runner.cjs');
const {createSaveStore}=require('./save.cjs');
const {createBrowserSpeech}=require('./speech-browser.cjs');
const fixture=require('./fixture.json');
const fresh=()=>JSON.parse(JSON.stringify(fixture));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
const {createPicoSupport}=require('../pico-support/index.js');
function projectPico({state,line,opened,language}){const p=createPicoSupport();if(line){p.update({apiVersion:1,key:'line',mode:'story',english:line.text,japanese:line.supportText});if(opened)p.act('OPEN_SUPPORT');if(language==='ja')p.act('SHOW_JAPANESE');}else{const q=state.question;p.update({apiVersion:1,key:'q',mode:'question',goalJa:q.goalJa,hints:['original','original','original'],speech:{state:'ready'}});for(let i=0;i<q.supportStage;i++)p.act('OPEN_SUPPORT');p.update({apiVersion:1,key:'q',mode:'question',goalJa:q.goalJa,hints:['original','original','original'],speech:{state:q.state==='LISTENING'?'listening':'ready',feedbackJa:q.feedbackJa}});}return p.screen();}
const words=m=>m.buttons.map(b=>b.label);
test('ordinary policy has exactly two/four controls; replay freeze and missing translation remain disabled',()=>{
 const line={text:'Hello',supportText:'こんにちは'};
 assert.deepEqual(words(projectPico({state:{status:'READY'},line})),['次へ','ピコサポート']);
 const m=projectPico({state:{status:'READY'},line,opened:true});assert.deepEqual(words(m),['次へ','英文を見る','日本語を見る','もう一度聞く']);assert.equal(m.buttons[3].disabled,true);
 assert.equal(projectPico({state:{status:'READY'},line:{text:'Hi'},opened:true}).buttons[2].disabled,true);
 assert.equal(projectPico({state:{status:'READY'},line,opened:true,language:'ja'}).text,'こんにちは');
});
for(const listening of [false,true])for(const stage of [0,1,2,3])for(const feedback of [false,true])test(`screen policy listening=${listening} stage=${stage} feedback=${feedback} ignores obsolete domain actions`,()=>{
 const q={state:listening?'LISTENING':'READY',supportStage:stage,goalJa:'目標',displayText:'original',feedbackJa:feedback?'feedback':null,actions:['stop','restart','invented']};
 const m=projectPico({state:{status:'QUESTION',question:q}});assert.deepEqual(words(m),['話す','ピコサポート']);assert.equal(m.buttons[0].disabled,listening);assert.equal(m.rescue.label,'冒険に戻る');assert.equal(m.threeRow,!!(stage||feedback));assert.equal(m.text,'目標');assert.equal(m.secondary,feedback?'feedback':[(stage?'ピコ：original':''),listening?'聞き取り中…':''].filter(Boolean).join('　'));assert(!Object.hasOwn(SCREEN_COMMANDS,'stop'));
});
for(const id of ['S005','S006','S007','S008']){
 const p=require('./stories/'+id+'/story.json');
 for(const scene of p.sceneOrder)for(const [index,step]of p.scenes[scene].steps.entries())if(step.type==='challenge'){
  const name=id+'/'+step.id;
  test(name+' skip durably saves the next authored cursor, never ACCEPT, and resumes without replay',async()=>{
   const writes=[];const snap={schemaVersion:1,storyId:id,scene,index,status:'READY',flags:{}};const r=createRunner(p,{initialSnapshot:snap,storage:{write:s=>writes.push(JSON.parse(JSON.stringify(s)))}});
   await r.advance();r.support();r.support();r.support();const e=await r.skipQuestion();assert.equal(e.type,'question-skipped');assert.equal(writes.length,1);assert.equal(writes[0].index,index+1);assert.deepEqual(writes[0].flags,{});assert.equal(writes[0].status,'READY');assert(!r.state().events.some(e=>e.type==='accepted'));
   const restored=createRunner(p,{initialSnapshot:writes[0]});const expected=await r.advance(),actual=await restored.advance();assert.deepEqual(actual,expected);if(actual.type==='challenge')assert.equal(actual.view.supportStage,0);
  });
  test(name+' skip while listening invalidates late ACCEPT and old controls',async()=>{
   const late=deferred();let cancels=0;const r=createRunner(p,{initialSnapshot:{schemaVersion:1,storyId:id,scene,index,status:'READY',flags:{}},recognize:()=>late.promise,cancelSpeech:()=>cancels++});await r.advance();const speech=r.talk();await r.skipQuestion();const before=r.snapshot();late.resolve({status:'final',text:p.challenges[step.id].modelEn});assert.equal((await speech).type,'stale');assert.deepEqual(r.snapshot(),before);assert(cancels>=1);assert.equal((await r.skipQuestion()).type,'stale');
  });
 }
}
test('skip Save failure retains question/support; duplicate skip cannot race the durable write',async()=>{
 const p=fresh(),save=deferred();let fail=true;const r=createRunner(p,{storage:{write:()=>{if(fail)throw Error('quota');return save.promise;}}});await r.advance();await r.advance();r.support();r.support();r.support();await assert.rejects(r.skipQuestion(),/quota/);assert.equal(r.state().status,'QUESTION');assert.equal(r.state().question.supportStage,3);fail=false;const first=r.skipQuestion();assert.equal((await r.skipQuestion()).type,'stale');await assert.rejects(r.talk(),/LEAVE_IN_PROGRESS/);save.resolve();assert.equal((await first).type,'question-skipped');assert.equal(r.state().events.filter(e=>e.type==='question-skipped').length,1);
});
function harness({pack=fresh(),recognize=async()=>({status:'final',text:'hello'}),store,loadPack}={}){
 let dispatch,model;const events=[],screens=[],graphics=[];const storage=new Map();const saved=store||createSaveStore({storage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
 const player=createPlayerController({loadPack:loadPack||(async()=>pack),createStore:p=>p.id===pack.id?saved:createSaveStore(),createSpeech:()=>({recognize,cancel:()=>{}}),onScreen:(m,d)=>{model=m;dispatch=d;screens.push(m);},onEvent:e=>events.push(e),onGraphic:a=>graphics.push(a)});
 return {player,events,screens,graphics,store:saved,model:()=>model,send:id=>dispatch(model.pico?({next:'NEXT',pico:'OPEN_SUPPORT',english:'SHOW_ENGLISH',japanese:'SHOW_JAPANESE',talk:'REQUEST_SPEECH',rescue:'SKIP_QUESTION'}[id]||id):id),lease:()=>dispatch};
}
test('controller completes original synthetic Communication → Vocabulary Battle → document → Save → end without mixing Judges',async()=>{
 const answers=['hello','sunny'];const h=harness({recognize:async()=>({status:'final',text:answers.shift()})});await h.player.load(fixture.id);assert.equal(h.model().kind,'story');const old=h.lease();await h.send('pico');assert.equal(h.model().kind,'story-support');await old('next');assert.equal(h.model().kind,'story-support');await h.send('next');assert.equal(h.model().kind,'question');assert.equal((await h.send('stop'))?.type,'ignored');await h.send('talk');assert.equal(h.model().kind,'battle');assert.equal(h.model().buttons[0].label,'英単語を話す');await h.send('talk');assert.equal(h.model().kind,'document');await h.send('document-done');assert.equal(h.model().kind,'story');await h.send('next');assert.equal(h.model().kind,'end');assert.equal(h.player.state().flags.found,true);assert(h.screens.every(m=>!words(m).includes('聞き取りをやめる')));
});
test('controller rescue is common, old ASR/render leases cannot alter the next screen, skip is not acceptance',async()=>{
 const late=deferred(),h=harness({recognize:()=>late.promise});await h.player.load(fixture.id);await h.send('next');const old=h.lease();const speaking=h.send('talk');assert.equal(h.model().buttons[0].disabled,true);await h.send('rescue');assert.equal(h.model().kind,'battle');late.resolve({status:'final',text:'hello'});await speaking;await old('rescue');assert.equal(h.model().kind,'battle');assert.equal(h.events.filter(e=>e.type==='question-skipped').length,1);assert.equal(h.events.filter(e=>e.type==='accepted').length,0);assert.equal(h.store.read().index,2);
});
test('Story switch retires in-flight loading, speech and callbacks before a replacement session',async()=>{
 const one=fresh(),two=fresh(),late=deferred();two.id='S098';const h=harness({loadPack:async id=>id===one.id?one:two,recognize:()=>late.promise});await h.player.load(one.id);await h.send('next');const old=h.lease(),pending=h.send('talk');await h.player.load(two.id);const before=h.player.state();late.resolve({status:'final',text:'hello'});await pending;await old('rescue');assert.equal(h.player.state().storyId,two.id);assert.equal(h.player.state().index,before.index);
});
for(const code of ['not-allowed','network','no-speech'])test('terminal speech error '+code+' settles without onend while legacy mode remains available',async()=>{
 let fake;class S{constructor(){fake=this;}start(){}abort(){}}
 const speech=createBrowserSpeech({env:{SpeechRecognition:S},settleOnTerminalEvent:true});const pending=speech.recognize();fake.onerror({error:code});assert.equal((await pending).status,code==='not-allowed'?'permission-denied':code==='no-speech'?'no-speech':'error');
});
test('terminal speech ignores interim, settles once and ignores old callbacks',async()=>{
 let fake;class S{constructor(){fake=this;}start(){}abort(){}}
 const speech=createBrowserSpeech({env:{SpeechRecognition:S},settleOnTerminalEvent:true});let finished=false;const pending=speech.recognize().then(x=>{finished=true;return x;});const interim=Object.assign([{transcript:'wrong'}],{isFinal:false});fake.onresult({results:[interim],resultIndex:0});await Promise.resolve();assert(!finished);const old=fake.onresult;fake.onresult({results:[[{transcript:'hello'}]],resultIndex:0});assert.equal((await pending).text,'hello');old({results:[[{transcript:'late'}]],resultIndex:0});
});
test('frozen Story/Judge/Save/Audio and current S008 19 Graphics are byte-identical to the chosen source',()=>{
 const cp=require('node:child_process');const base='27b7857676434347a48be4008e1a150e20b99fd9';const paths=[...Array.from({length:8},(_,i)=>'images/'+String(i+1).padStart(3,'0')),...['S005','S006','S007','S008'].map(id=>'prototype/common-engine-v2-audiofree/stories/'+id+'/story.json'),'prototype/common-engine-v2-audiofree/stories/S008/qa-corpus.json',...['S005','S006','S007'].map(id=>'prototype/common-engine-v2-audiofree/stories/'+id+'/legacy-cursors.json'),'prototype/common-engine-v2-audiofree/judge.cjs','prototype/common-engine-v2-audiofree/save.cjs','prototype/common-engine-v2-audiofree/legacy-save.cjs','prototype/common-engine-v2-audiofree/vocabulary-battle.cjs','audio','data'];assert.equal(cp.execFileSync('git',['diff',base,'--',...paths],{cwd:path.resolve(__dirname,'../..'),encoding:'utf8',maxBuffer:1024*1024}).trim(),'');
 for(let i=1;i<=19;i++){const bytes=fs.readFileSync(path.resolve(__dirname,'../../images/008/s008_g'+String(i).padStart(2,'0')+'.png'));assert.equal(bytes.readUInt32BE(16),1560);assert.equal(bytes.readUInt32BE(20),720);}
});
test('controller Save failure during rescue keeps Goal and stage, then retries the same skip safely',async()=>{
 let fail=false,value;const store={read:()=>value,clear:()=>{value=null;},write:x=>{if(fail)throw Error('quota');value=JSON.parse(JSON.stringify(x));}};
 const h=harness({store});await h.player.load(fixture.id);await h.send('next');await h.send('pico');fail=true;await h.send('rescue');assert.equal(h.model().kind,'question');assert.equal(h.model().text,fixture.challenges.hello.goalJa);assert.equal(h.model().supportStage,1);assert.equal(h.player.state().question.supportStage,0);assert.equal(h.player.state().index,1);fail=false;await h.send('rescue');assert.equal(h.model().kind,'battle');assert.equal(value.index,2);assert.equal(h.events.filter(e=>e.type==='accepted').length,0);
});
test('load failure preserves the previous checkpoint and retry restores it',async()=>{
 let broken=false;const h=harness({loadPack:async()=>{if(broken)throw Error('network');return fresh();}});await h.player.load(fixture.id);const saved=h.store.read();broken=true;await h.player.load(fixture.id);assert.equal(h.model().kind,'error');assert.deepEqual(h.store.read(),saved);broken=false;await h.send('retry');assert.equal(h.model().kind,'question');
});
test('question notice belongs to one command and cannot shadow later recognition feedback',async()=>{
 let fail=false,value;const store={read:()=>value,clear:()=>{},write:x=>{if(fail)throw Error('quota');value=x;}};const h=harness({store,recognize:async()=>({status:'final',text:'purple bananas'})});await h.player.load(fixture.id);await h.send('next');fail=true;await h.send('rescue');assert.match(h.model().secondary,/保存/);fail=false;await h.send('talk');assert.equal(h.model().secondary,h.player.state().question.feedbackJa);
});
test('intermediate Vocabulary ACCEPT stays in Battle and never advances Story early',async()=>{
 const p=fresh();p.battles.vocab.words.push({prompt:'second word',answers:['rainy']});const words=['hello','sunny','rainy'];const h=harness({pack:p,recognize:async()=>({status:'final',text:words.shift()})});await h.player.load(p.id);await h.send('next');await h.send('talk');assert.equal(h.model().kind,'battle');await h.send('talk');assert.equal(h.model().kind,'battle');assert.equal(h.player.state().battle.index,1);await h.send('talk');assert.equal(h.model().kind,'document');
});
