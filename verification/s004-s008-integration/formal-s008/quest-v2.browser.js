(function(root){
'use strict';
const factories={"judge.cjs":function(module,exports,require){
'use strict';
// Declarative, deterministic local judge. Its acceptance corpus still requires independent approval.
function normalize(x){return String(x??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9'\s]/g,' ').replace(/\s+/g,' ').trim();}
function normalizeContractions(x){
 return String(x??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'")
  .replace(/\b(can't|cant)\b/g,'cannot').replace(/\b(don't|dont)\b/g,'do not')
  .replace(/\b(doesn't|doesnt)\b/g,'does not').replace(/\b(didn't|didnt)\b/g,'did not')
  .replace(/\b(won't|wont)\b/g,'will not').replace(/\b(we've|weve)\b/g,'we have')
  .replace(/\b(i've|ive)\b/g,'i have').replace(/\b(where's|wheres)\b/g,'where is')
  .replace(/\b(it's|its)\b/g,'it is').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}
function judge(rule,utterance){
  if(!rule||typeof rule!=='object')throw new Error('INVALID_RULE');
  const u=normalize(utterance);
  if(!u)return {decision:'UNKNOWN',reason:'EMPTY'};
  const normList=(a)=>Array.isArray(a)?a.map(normalize):[];
  if(normList(rule.excludeExact).includes(u))return {decision:'REJECT',reason:'EXCLUDED_EXACT'};
  if(normList(rule.exclude).some(x=>x&&u.includes(x)))return {decision:'REJECT',reason:'EXCLUDED'};
  // A declared conflict must take precedence over all positive matches.
  if(Array.isArray(rule.rejectPatterns))for(const pattern of rule.rejectPatterns){
   if(typeof pattern!=='string'||pattern.length>1800||!pattern.startsWith('(?:')||!pattern.endsWith(')'))throw Error('INVALID_REJECT_PATTERN');
   if(new RegExp('^'+pattern+String.fromCharCode(36)).test(normalizeContractions(utterance)))return {decision:'REJECT',reason:'DECLARED_CONFLICT'};
  }
  if(normList(rule.accept).includes(u))return {decision:'ACCEPT',reason:'EXACT_VARIANT'};
  if(Array.isArray(rule.fullPatterns)&&rule.fullPatterns.length){
   const normalized=rule.patternNormalization==='contractions'?normalizeContractions(utterance):normalize(utterance);
   const aliases=rule.wordAliases||{};
   const canonical=normalized.split(' ').map(word=>Object.prototype.hasOwnProperty.call(aliases,word)?aliases[word]:word).join(' ');
   const checked=rule.stripPlease===true?canonical.replace(/\bplease\b/g,' ').replace(/\s+/g,' ').trim():canonical;
   for(const pattern of rule.fullPatterns){
    if(typeof pattern!=='string'||pattern.length>1800||!pattern.startsWith('(?:')||!pattern.endsWith(')'))throw Error('INVALID_FULL_PATTERN');
    if(new RegExp('^'+pattern+String.fromCharCode(36)).test(checked))return {decision:'ACCEPT',reason:'FULL_UTTERANCE_PATTERN'};
   }
  }
  if(Array.isArray(rule.requireAll)&&rule.requireAll.length&&rule.requireAll.every(x=>u.split(' ').includes(normalize(x))))return {decision:'ACCEPT',reason:'ALL_TERMS'};
  const tokens=u.split(' ');
  const requiredAny=Array.isArray(rule.requireAnyWords)&&rule.requireAnyWords.length;
  const requiredPhrases=Array.isArray(rule.requirePhrases)&&rule.requirePhrases.length;
  const hasOrdered=Array.isArray(rule.orderedGroups)&&rule.orderedGroups.length;
  const anyWordsOk=!requiredAny||rule.requireAnyWords.every(group=>Array.isArray(group)&&group.length&&group.some(t=>tokens.includes(normalize(t))));
  const phrasesOk=!requiredPhrases||rule.requirePhrases.every(phrase=>{const pieces=normalize(phrase).split(' ');return tokens.some((_,i)=>pieces.every((v,j)=>tokens[i+j]===v));});
  if(anyWordsOk&&phrasesOk&&hasOrdered){
    const words=tokens;let cursor=0,complete=true;
    for(const group of rule.orderedGroups){
      if(!Array.isArray(group)||!group.length||group.some(x=>typeof x!=='string'))throw Error('INVALID_ORDERED_GROUP');
      let next=-1;
      for(const alternative of group){
        const phrase=normalize(alternative).split(' ');
        for(let i=cursor;i<=words.length-phrase.length;i++){
          if(phrase.every((v,j)=>words[i+j]===v)){next=i+phrase.length;break;}
        }
        if(next>=0)break;
      }
      if(next<0){complete=false;break;}
      cursor=next;
    }
    if(complete)return {decision:'ACCEPT',reason:'TYPED_TERMS'};
  }
  if(anyWordsOk&&phrasesOk&&(requiredAny||requiredPhrases)&&!hasOrdered)return {decision:'ACCEPT',reason:'TYPED_TERMS'};
  return {decision:'UNKNOWN',reason:'INSUFFICIENT_EVIDENCE'};
}
module.exports={normalize,normalizeContractions,judge};


},
"minimal-judge.cjs":function(module,exports,require){
'use strict';
// Declarative, deterministic local judge. Its acceptance corpus still requires independent approval.
function normalize(x){return String(x??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9'\s]/g,' ').replace(/\s+/g,' ').trim();}
function normalizeContractions(x){
 return String(x??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'")
  .replace(/\b(can't|cant)\b/g,'cannot').replace(/\b(don't|dont)\b/g,'do not')
  .replace(/\b(doesn't|doesnt)\b/g,'does not').replace(/\b(didn't|didnt)\b/g,'did not')
  .replace(/\b(won't|wont)\b/g,'will not').replace(/\b(we've|weve)\b/g,'we have')
  .replace(/\b(i've|ive)\b/g,'i have').replace(/\b(where's|wheres)\b/g,'where is')
  .replace(/\b(it's|its)\b/g,'it is').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}
// Finite lexical correspondences: unknown words are never suffix-stripped.
// These are number/present-verb forms, not synonyms, role changes or tense changes.
const NOUN_FORMS=Object.freeze({
 monsters:'monster',dreams:'dream',foods:'food',apples:'apple',boxes:'box',books:'book',
 dishes:'dish',meals:'meal',people:'person',children:'child',men:'man',women:'woman',
 mice:'mouse',teeth:'tooth',feet:'foot',classes:'class',buses:'bus',stories:'story',
 villages:'village',ribbons:'ribbon',bags:'bag',carts:'cart',trains:'train',colors:'color',
 fruits:'fruit',numbers:'number',seasons:'season',hands:'hand',friends:'friend',
 birds:'bird',pictures:'picture',beds:'bed',rooms:'room',things:'thing',photos:'photo',worries:'worry'
});
const VERB_FORMS=Object.freeze({
 comes:'come',likes:'like',goes:'go',studies:'study',watches:'watch',helps:'help',
 wants:'want',protects:'protect',keeps:'keep',tastes:'taste',learns:'learn',thanks:'thank',
 looks:'look',sees:'see',finds:'find',waits:'wait',gives:'give',makes:'make',
 cooks:'cook',plays:'play',works:'work',reads:'read',writes:'write',eats:'eat',
 drinks:'drink',speaks:'speak',lives:'live',does:'do',has:'have'
});
const ARTICLE_PHRASES=Object.freeze(['a lot','a few','a little','a bit','a couple','a number','a great deal','a good deal','the same']);
function normalizeGrammar(value){
 // Keep the legacy contraction normalizer unchanged for authored regex rules.
 const text=normalizeContractions(String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'")
  .replace(/\b(isn't|isnt)\b/g,'is not').replace(/\b(aren't|arent)\b/g,'are not')
  .replace(/\b(wasn't|wasnt)\b/g,'was not').replace(/\b(weren't|werent)\b/g,'were not')
  .replace(/\b(couldn't|couldnt)\b/g,'could not').replace(/\b(wouldn't|wouldnt)\b/g,'would not')
  .replace(/\b(shouldn't|shouldnt)\b/g,'should not').replace(/\b(mustn't|mustnt)\b/g,'must not')
  .replace(/\b(hasn't|hasnt)\b/g,'has not').replace(/\b(haven't|havent)\b/g,'have not')
  .replace(/\b(hadn't|hadnt)\b/g,'had not')).replace(/\bcannot\b/g,'can not');
 const tokens=text?text.split(' '):[],result=[];
 for(let i=0;i<tokens.length;i++){
  const word=tokens[i];
  if(['a','an','the'].includes(word)){
   const protectedArticle=i===tokens.length-1||ARTICLE_PHRASES.some(phrase=>phrase.split(' ').every((part,j)=>tokens[i+j]===part));
   if(!protectedArticle)continue;
  }
  result.push(NOUN_FORMS[word]||VERB_FORMS[word]||word);
 }
 return result.join(' ');
}
function evaluate(rule,utterance,minimal){
  if(!rule||typeof rule!=='object')throw new Error('INVALID_RULE');
  const u=normalize(utterance);
  if(!u)return {decision:'UNKNOWN',reason:'EMPTY'};
  const normList=(a)=>Array.isArray(a)?a.map(normalize):[];
  if(normList(rule.excludeExact).includes(u))return {decision:'REJECT',reason:'EXCLUDED_EXACT'};
  if(minimal&&Array.isArray(rule.excludeExact)&&rule.excludeExact.some(x=>normalizeGrammar(x)===normalizeGrammar(utterance)))return {decision:'REJECT',reason:'EXCLUDED_EXACT'};
  if(normList(rule.exclude).some(x=>x&&u.includes(x)))return {decision:'REJECT',reason:'EXCLUDED'};
  // A declared conflict must take precedence over all positive matches.
  if(Array.isArray(rule.rejectPatterns))for(const pattern of rule.rejectPatterns){
   if(typeof pattern!=='string'||pattern.length>1800||!pattern.startsWith('(?:')||!pattern.endsWith(')'))throw Error('INVALID_REJECT_PATTERN');
   if(new RegExp('^'+pattern+String.fromCharCode(36)).test(normalizeContractions(utterance)))return {decision:'REJECT',reason:'DECLARED_CONFLICT'};
  }
  // Every positive path must respect the polarity of a registered ACCEPT,
  // including legacy patterns/term rules that may otherwise be permissive.
  if(minimal&&Array.isArray(rule.accept)&&rule.accept.length){
   const negative=x=>normalizeGrammar(x).split(' ').some(word=>['not','never','no'].includes(word));
   if(!rule.accept.some(model=>negative(model)===negative(utterance)))return {decision:'UNKNOWN',reason:'POLARITY_MISMATCH'};
  }
  if(normList(rule.accept).includes(u))return {decision:'ACCEPT',reason:'EXACT_VARIANT'};
  // Only complete registered ACCEPT sentences use the shared grammar equivalence.
  const grammar=minimal?normalizeGrammar(utterance):null;
  if(minimal&&grammar&&Array.isArray(rule.accept)&&rule.accept.some(x=>normalizeGrammar(x)===grammar))return {decision:'ACCEPT',reason:'GRAMMAR_VARIANT'};
  if(Array.isArray(rule.fullPatterns)&&rule.fullPatterns.length){
   const normalized=rule.patternNormalization==='contractions'?normalizeContractions(utterance):normalize(utterance);
   const aliases=rule.wordAliases||{};
   const canonical=normalized.split(' ').map(word=>Object.prototype.hasOwnProperty.call(aliases,word)?aliases[word]:word).join(' ');
   const checked=rule.stripPlease===true?canonical.replace(/\bplease\b/g,' ').replace(/\s+/g,' ').trim():canonical;
   for(const pattern of rule.fullPatterns){
    if(typeof pattern!=='string'||pattern.length>1800||!pattern.startsWith('(?:')||!pattern.endsWith(')'))throw Error('INVALID_FULL_PATTERN');
    if(new RegExp('^'+pattern+String.fromCharCode(36)).test(checked))return {decision:'ACCEPT',reason:'FULL_UTTERANCE_PATTERN'};
   }
  }
  if(Array.isArray(rule.requireAll)&&rule.requireAll.length&&rule.requireAll.every(x=>u.split(' ').includes(normalize(x))))return {decision:'ACCEPT',reason:'ALL_TERMS'};
  const tokens=u.split(' ');
  const requiredAny=Array.isArray(rule.requireAnyWords)&&rule.requireAnyWords.length;
  const requiredPhrases=Array.isArray(rule.requirePhrases)&&rule.requirePhrases.length;
  const hasOrdered=Array.isArray(rule.orderedGroups)&&rule.orderedGroups.length;
  const anyWordsOk=!requiredAny||rule.requireAnyWords.every(group=>Array.isArray(group)&&group.length&&group.some(t=>tokens.includes(normalize(t))));
  const phrasesOk=!requiredPhrases||rule.requirePhrases.every(phrase=>{const pieces=normalize(phrase).split(' ');return tokens.some((_,i)=>pieces.every((v,j)=>tokens[i+j]===v));});
  if(anyWordsOk&&phrasesOk&&hasOrdered){
    const words=tokens;let cursor=0,complete=true;
    for(const group of rule.orderedGroups){
      if(!Array.isArray(group)||!group.length||group.some(x=>typeof x!=='string'))throw Error('INVALID_ORDERED_GROUP');
      let next=-1;
      for(const alternative of group){
        const phrase=normalize(alternative).split(' ');
        for(let i=cursor;i<=words.length-phrase.length;i++){
          if(phrase.every((v,j)=>words[i+j]===v)){next=i+phrase.length;break;}
        }
        if(next>=0)break;
      }
      if(next<0){complete=false;break;}
      cursor=next;
    }
    if(complete)return {decision:'ACCEPT',reason:'TYPED_TERMS'};
  }
  if(anyWordsOk&&phrasesOk&&(requiredAny||requiredPhrases)&&!hasOrdered)return {decision:'ACCEPT',reason:'TYPED_TERMS'};
  return {decision:'UNKNOWN',reason:'INSUFFICIENT_EVIDENCE'};
}
// Schema-1 callers retain certified decisions. The existing Communication judge
// injection point can select the new entry without modifying Story or Save data.
function judge(rule,utterance){return evaluate(rule,utterance,false);}
function judgeMinimal(rule,utterance){return evaluate(rule,utterance,true);}
module.exports={normalize,normalizeContractions,normalizeGrammar,judge,judgeMinimal};


},
"communication.cjs":function(module,exports,require){
'use strict';
const {judge:localJudge}=require('./judge.cjs');
function createCommunication(q,{recognize,judge=localJudge,cancelSpeech}={}){
 let stage=0,state='READY',attempt=0,active=0,feedback=null;
 const view=()=>{
  const supportText=stage?q.hints[stage-1]:null;
  const listening=state==='LISTENING';
  const displayMode=listening?'listening':feedback?'feedback':supportText?'support':'normal';
  const help=supportText?'ピコ：'+supportText:'';
  const displayText=feedback?.feedbackJa??[help,listening?'聞き取り中…':''].filter(Boolean).join('　');
  return {
   state,
   goalJa:q.goalJa,
   supportStage:stage,
   supportText,
   recognizedText:feedback?.recognizedText??null,
   feedbackJa:feedback?.feedbackJa??null,
   displayMode,
   displayText,
   layoutMode:(supportText||feedback)?'threeRow':'twoRow',
   actions:state==='LISTENING'?['stop','support','return']:state==='READY'?['talk','support','return']:[],
  };
 };
 function support(){if(state!=='READY')throw Error('NOT_READY');feedback=null;stage=Math.min(stage+1,3);return view();}
 // User may open Pico Support even if Safari's ASR is still listening.
 // Invalidate the pending attempt without cancelling the question itself.
 function stopListening(){
  if(state!=='LISTENING')return view();
  active=++attempt;state='READY';
  try{cancelSpeech?.();}catch{}
  feedback=null;
  return view();
 }
 function cancel(){active=++attempt;state='CANCELLED';cancelSpeech?.();return view();}
 async function speak(){if(state!=='READY')throw Error('NOT_READY');if(typeof recognize!=='function')throw Error('NO_RECOGNIZER');
  state='LISTENING';feedback=null;const token=++attempt;active=token;let r;
  try{r=await recognize({attemptId:token});}catch(e){r={status:'error',reason:String(e)};}
  if(active!==token||state==='CANCELLED')return {type:'stale',view:view()};
  if(r?.status!=='final'||!r.text){state='READY';feedback={feedbackJa:r?.status==='permission-denied'?'マイクの許可を確認してください。':r?.status==='unsupported'?'このブラウザは音声認識に対応していません。':r?.status==='timeout'?'聞き取り時間を超えたピコ。もう一度話してみよう。':'うまく聞き取れなかったピコ。'};return {type:'no-speech',view:view()};}
  let answer;try{answer=await judge(q.rule||{accept:q.accept||[]},r.text);}catch(e){if(active!==token||state==='CANCELLED')return {type:'stale',view:view()};state='READY';throw e;}
  if(active!==token||state==='CANCELLED')return {type:'stale',view:view()};
  const decision=typeof answer==='string'?answer:answer?.decision;
  if(decision==='ACCEPT'){state='ACCEPTED';return {type:'accepted',view:view(),recognizedText:r.text};}
  state='READY';feedback={recognizedText:r.text,feedbackJa:`${r.text} と聞こえたよ。もう一度話してみよう。`};return {type:decision==='UNKNOWN'?'unknown':'rejected',view:view()};
 }
 return {view,support,stopListening,cancel,speak};
}
module.exports={createCommunication};


},
"schema.cjs":function(module,exports,require){
'use strict';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const STEPS=new Set(['scene','clear','line','challenge','document','battle','setFlag','goto','end','hideDialogue']);
const ROOT=new Set(['schemaVersion','id','title','entry','sceneOrder','scenes','challenges','saveKeys','assets','cast','documents','battles','rules','pools']);
const BANNED=new Set(['js','javascript','html','css','callback','onEnter','onExit','eval','expression','script']);

const STEP_FIELDS={
 scene:['type','asset','frame'],clear:['type'],line:['type','text','speaker','voice','supportText','futureConversation'],
 challenge:['type','id'],document:['type','id'],battle:['type','id'],
 setFlag:['type','key','value'],goto:['type','to'],end:['type','result'],hideDialogue:['type']
};
const RULE_FIELDS=new Set(['accept','exclude','excludeExact','fullPatterns','rejectPatterns','patternNormalization','stripPlease','wordAliases','requireAll','orderedGroups','requireAnyWords','requirePhrases']);
function ruleErrors(rule,id,add){
 if(!rule||typeof rule!=='object'||Array.isArray(rule)){add('RULE_TYPE:'+id);return;}
 for(const k of Object.keys(rule))if(!RULE_FIELDS.has(k))add('UNSUPPORTED_RULE_OPERATOR:'+id+':'+k);
 const strList=(v)=>Array.isArray(v)&&v.every(x=>typeof x==='string'&&x.trim());
 if('fullPatterns' in rule&&(!Array.isArray(rule.fullPatterns)||!rule.fullPatterns.length||!rule.fullPatterns.every(x=>typeof x==='string'&&x.length<=1800&&x.startsWith('(?:')&&x.endsWith(')'))))add('INVALID_FULL_PATTERNS:'+id);
 if('rejectPatterns' in rule&&(!Array.isArray(rule.rejectPatterns)||!rule.rejectPatterns.length||!rule.rejectPatterns.every(x=>typeof x==='string'&&x.length<=1800&&x.startsWith('(?:')&&x.endsWith(')'))))add('INVALID_REJECT_PATTERNS:'+id);
 if('patternNormalization' in rule&&!['basic','contractions'].includes(rule.patternNormalization))add('INVALID_NORMALIZE_PROFILE:'+id);
 if('stripPlease' in rule&&typeof rule.stripPlease!=='boolean')add('INVALID_STRIP_POLITE:'+id);
 if('wordAliases' in rule&&(!rule.wordAliases||typeof rule.wordAliases!=='object'||Array.isArray(rule.wordAliases)||Object.entries(rule.wordAliases).some(([a,b])=>!/^[a-z]+$/.test(a)||typeof b!=='string'||!/^[a-z]+$/.test(b))))add('INVALID_WORD_ALIASES:'+id);
 for(const key of ['accept','exclude','excludeExact','requireAll','requirePhrases'])if(key in rule&&!strList(rule[key]))add('RULE_STRING_LIST:'+id+':'+key);
 for(const key of ['orderedGroups','requireAnyWords'])if(key in rule&&(!Array.isArray(rule[key])||!rule[key].length||!rule[key].every(group=>strList(group)&&group.length)))add('RULE_GROUP_LIST:'+id+':'+key);
}

function validate(p){const errors=[];const add=x=>errors.push(x);if(!p||typeof p!=='object'||Array.isArray(p))return ['INVALID_PACKAGE'];
 for(const k of Object.keys(p))if(!ROOT.has(k))add('UNKNOWN_FIELD:'+k);
 if(p.schemaVersion!==1)add('SCHEMA_VERSION');if(typeof p.id!=='string'||!/^S\d{3}$/.test(p.id))add('STORY_ID');
 if(typeof p.title!=='string'||!p.title.trim())add('TITLE');if(!p.scenes||typeof p.scenes!=='object'||Array.isArray(p.scenes))return [...errors,'SCENES'];
 if(!own(p.scenes,p.entry))add('ENTRY');if(!Array.isArray(p.sceneOrder)||p.sceneOrder.length!==Object.keys(p.scenes).length||new Set(p.sceneOrder).size!==p.sceneOrder.length||Object.keys(p.scenes).some(k=>!p.sceneOrder.includes(k)))add('SCENE_ORDER');
 for(const [id,c] of Object.entries(p.challenges||{})){if(typeof c?.goalJa!=='string'||typeof c.modelEn!=='string'||!Array.isArray(c.hints)||c.hints.length!==3||c.hints.some(x=>typeof x!=='string'))add('CHALLENGE:'+id);if(!Array.isArray(c?.rule?.accept||c?.accept)||!(c.rule?.accept||c.accept).length)add('ACCEPT_RULE:'+id);}
 for(const [id,c] of Object.entries(p.challenges||{}))if(c?.rule)ruleErrors(c.rule,id,add);
 for(const [id,scene] of Object.entries(p.scenes)){if(!Array.isArray(scene?.steps)||!scene.steps.length){add('STEPS:'+id);continue;}for(const [i,s] of scene.steps.entries()){const ref=id+':'+i;if(!STEPS.has(s?.type))add('STEP:'+ref);if(STEP_FIELDS[s?.type])for(const k of Object.keys(s))if(!STEP_FIELDS[s.type].includes(k))add('UNSUPPORTED_STEP_FIELD:'+ref+':'+k);if(s?.type==='line'&&typeof s.text!=='string')add('LINE:'+ref);if(s?.type==='line'&&s.futureConversation!==undefined){const c=s.futureConversation;if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).some(k=>!['mode','challengeId'].includes(k))||c.mode!=='reserved'||typeof c.challengeId!=='string'||!own(p.challenges||{},c.challengeId))add('FUTURE_CONVERSATION:'+ref);}if(s?.type==='goto'&&!own(p.scenes,s.to))add('GOTO:'+ref);if(s?.type==='challenge'&&!own(p.challenges||{},s.id))add('CHALLENGE_REF:'+ref);if(s?.type==='setFlag'&&(!own(p.saveKeys||{},s.key)||typeof s.value!==p.saveKeys[s.key]))add('SAVE_KEY:'+ref);if(s?.type==='battle'&&!own(p.battles||{},s.id))add('BATTLE_REF:'+ref);if(s?.type==='document'&&!own(p.documents||{},s.id))add('DOCUMENT_REF:'+ref);}}
 const visit=(o,path)=>{if(!o||typeof o!=='object')return;for(const [k,v]of Object.entries(o)){if(BANNED.has(k)||typeof v==='function')add('EXECUTABLE:'+path+'.'+k);if(v&&typeof v==='object')visit(v,path+'.'+k);}};visit(p,'$');return [...new Set(errors)];}
module.exports={validate};


},
"speech-browser.cjs":function(module,exports,require){
'use strict';
// No dependency on AudioManager; only browser SpeechRecognition. No implicit text fallback.
function createBrowserSpeech({env=(typeof window==='undefined'?{}:window),language='en-US',timeoutMs=12000,settleOnTerminalEvent=false}={}){
 let seq=0,live=null;
 function cancel(){if(!live)return;const x=live;live=null;x.finish({status:'cancelled'});try{x.instance.abort();}catch{}}
 function recognize({attemptId,lang=language}={}){
  const Cls=env.SpeechRecognition||env.webkitSpeechRecognition;
  if(!Cls)return Promise.resolve({status:'unsupported'});
  cancel();
  const id=++seq;
  return new Promise(resolve=>{
   const instance=new Cls();let ended=false,choice=null,timer=null;
   const finish=value=>{if(ended)return;ended=true;if(timer!==null)clearTimeout(timer);if(live?.id===id)live=null;instance.onresult=null;instance.onerror=null;instance.onend=null;resolve({...value,attemptId});};
   live={id,instance,finish};instance.lang=lang;instance.interimResults=false;instance.continuous=false;instance.maxAlternatives=3;
   instance.onresult=event=>{const a=event.results?.[event.resultIndex??0];if(settleOnTerminalEvent&&a?.isFinal===false)return;const texts=[];for(let k=0;k<(a?.length||0);k++){const s=a[k]?.transcript;if(typeof s==='string'&&s.trim())texts.push(s.trim());}if(texts.length){choice={status:'final',text:texts[0],alternatives:texts};if(settleOnTerminalEvent){finish(choice);try{instance.abort();}catch{}}}};
   instance.onerror=event=>{const code=event?.error;choice={status:code==='not-allowed'||code==='service-not-allowed'?'permission-denied':code==='no-speech'?'no-speech':'error',reason:code||'unknown'};if(settleOnTerminalEvent){finish(choice);try{instance.abort();}catch{}}};
   instance.onend=()=>finish(choice||{status:'no-speech'});
   try{instance.start();if(!ended&&Number.isFinite(timeoutMs)&&timeoutMs>0)timer=setTimeout(()=>{finish({status:'timeout'});try{instance.abort();}catch{}},timeoutMs);}catch(e){finish({status:'error',reason:String(e?.message||e)});}
  });
 }
 return {recognize,cancel,isSupported:()=>Boolean(env.SpeechRecognition||env.webkitSpeechRecognition)};
}
module.exports={createBrowserSpeech};


},
"vocabulary-battle.cjs":function(module,exports,require){
'use strict';
const {normalize}=require('./judge.cjs');
function createVocabularyBattle(data,{recognize,cancelSpeech}={}){
 if(!Array.isArray(data?.words)||data.words.length===0)throw Error('INVALID_BATTLE');
 let pos=0,active=0,status='READY',last=null;
 const view=()=>({status,index:pos,total:data.words.length,prompt:data.words[pos]?.prompt||null,feedback:last});
 async function speak(){if(status!=='READY')throw Error('NOT_READY');if(typeof recognize!=='function')throw Error('NO_RECOGNIZER');status='LISTENING';const token=++active;let r;try{r=await recognize({attemptId:token});}catch{r={status:'error'};}
  if(token!==active||status==='CANCELLED')return {type:'stale',view:view()};status='READY';
  if(r?.status!=='final'){last='うまく聞き取れなかったピコ。';return {type:'no-speech',view:view()};}
  const a=data.words[pos].answers||[];
  if(a.some(x=>normalize(x)===normalize(r.text))){pos++;last=null;if(pos===data.words.length)status='COMPLETE';return {type:status==='COMPLETE'?'complete':'accepted',view:view()};}
  last=r.text+' と聞こえたよ。';return {type:'rejected',view:view()};
 }
 function cancel(){active++;status='CANCELLED';cancelSpeech?.();return view();}
 return {view,speak,cancel};
}
module.exports={createVocabularyBattle};


},
"save.cjs":function(module,exports,require){
'use strict';
const clean=o=>JSON.parse(JSON.stringify(o));
function createSaveStore({storage,key='quest.v2.prototype.save'}={}){
 let cache=null;
 function read(){if(cache)return clean(cache);if(!storage)return null;const s=storage.getItem(key);if(!s)return null;const v=JSON.parse(s);if(v?.schemaVersion!==1)throw Error('UNSUPPORTED_SAVE_VERSION');cache=v;return clean(v);}
 function write(value){const snap=clean({schemaVersion:1,...value});if(storage)storage.setItem(key,JSON.stringify(snap));cache=snap;return clean(snap);}
 function clear(){if(storage)storage.removeItem(key);cache=null;}
 return {read,write,clear};
}
module.exports={createSaveStore};


},
"legacy-save.cjs":function(module,exports,require){
'use strict';

// Production Save is read-only. Each supported package has a verified cursor map
// generated from the immutable top-level legacy command sequence.
const LEGACY_KEY='eigo-de-quest:save:v2';
function legacySnapshot(storage, pack, mapping) {
  const raw=storage?.getItem(LEGACY_KEY);
  if(!raw)return null;
  const old=JSON.parse(raw);
  if(old?.saveVersion!==1)throw Error('UNSUPPORTED_LEGACY_SAVE_VERSION');
  if(old.progress?.currentStoryId!==pack.id)return null;
  if(!mapping||mapping.storyId!==pack.id)throw Error('LEGACY_CURSOR_MAP_MISSING');
  const position=old.progress.currentStepIndex;
  if(!Number.isInteger(position)||position<0||position>=mapping.cursors.length)throw Error('INVALID_LEGACY_CURSOR');
  const cursor=mapping.cursors[position];
  if(!cursor||!pack.scenes[cursor.scene]?.steps[cursor.index])throw Error('INVALID_LEGACY_CURSOR_MAP');
  const flags={};
  for(const [key,type] of Object.entries(pack.saveKeys||{})){
    if(Object.prototype.hasOwnProperty.call(old.flags||{},key)){
      if(typeof old.flags[key]!==type)throw Error('INVALID_LEGACY_FLAG');
      flags[key]=old.flags[key];
    }
  }
  return {schemaVersion:1,storyId:pack.id,...cursor,status:'READY',flags};
}
module.exports={legacySnapshot,LEGACY_KEY};

},
"runner.cjs":function(module,exports,require){
'use strict';
const {validate}=require('./schema.cjs');
const {createCommunication}=require('./communication.cjs');
const {createVocabularyBattle}=require('./vocabulary-battle.cjs');
function createRunner(pack,{recognize,judge,cancelSpeech,storage,onEvent,initialSnapshot}={}){
 const errors=validate(pack);if(errors.length)throw Error('INVALID_PACKAGE:'+errors.join(','));
 let scene=pack.entry,index=0,status='READY',communication=null,battle=null,feature=null,serial=0,advancing=false,skipping=false;
 let flags={};let events=[];
 if(initialSnapshot){if(initialSnapshot.storyId!==pack.id||initialSnapshot.schemaVersion!==1)throw Error('SAVE_MISMATCH');if(!pack.scenes[initialSnapshot.scene]||!Number.isInteger(initialSnapshot.index)||initialSnapshot.index<0||initialSnapshot.index>=pack.scenes[initialSnapshot.scene].steps.length)throw Error('INVALID_SAVE_CURSOR');if(initialSnapshot.status!=='READY')throw Error('UNSAFE_RESUME_STATE');if(!initialSnapshot.flags||typeof initialSnapshot.flags!=='object'||Array.isArray(initialSnapshot.flags)||Object.entries(initialSnapshot.flags).some(([k,v])=>!Object.prototype.hasOwnProperty.call(pack.saveKeys||{},k)||typeof v!==pack.saveKeys[k]))throw Error('INVALID_SAVE_FLAGS');scene=initialSnapshot.scene;index=initialSnapshot.index;flags={...initialSnapshot.flags};}
 const emit=e=>{events.push(e);onEvent?.(e);return e;};
 const snapshot=()=>({schemaVersion:1,storyId:pack.id,scene,index,status,flags:{...flags}});
 const state=()=>({...snapshot(),question:communication?.view()||null,battle:battle?.view()||null,feature,events:[...events]});
 async function advance(){
  if(advancing)throw Error('ADVANCE_ALREADY_RUNNING');
  if(status!=='READY')throw Error('NOT_READY');
  advancing=true;try {for(let n=0;n<500;n++){
   const s=pack.scenes[scene]?.steps[index];if(!s)throw Error('RUN_OFF_SCENE');
   switch(s.type){
    case 'scene':case 'clear':case 'hideDialogue':index++;emit({type:s.type,asset:s.asset||null});break;
    case 'line':index++;return emit({type:'line',speaker:s.speaker||null,text:s.text,supportText:s.supportText||null,voice:s.voice||null,conversationHook:s.futureConversation?{mode:'reserved',challengeId:s.futureConversation.challengeId}:null});
    case 'goto':scene=s.to;index=0;emit({type:'goto',scene});break;
    case 'setFlag':{const changed={...flags,[s.key]:s.value};const next={schemaVersion:1,storyId:pack.id,scene,index:index+1,status:'READY',flags:changed};if(storage)await storage.write(next);flags=changed;index++;emit({type:'flag',key:s.key,value:s.value});break;}
    case 'challenge':communication=createCommunication(pack.challenges[s.id],{recognize,judge,cancelSpeech});status='QUESTION';return emit({type:'challenge',id:s.id,view:communication.view()});
    case 'battle':battle=createVocabularyBattle(pack.battles[s.id],{recognize,cancelSpeech});status='BATTLE';return emit({type:'battle',id:s.id,view:battle.view()});
    case 'document':feature={type:'document',id:s.id,content:pack.documents[s.id]};status='DOCUMENT';return emit({...feature});
    case 'end':status='ENDED';return emit({type:'end',result:s.result||'completed',flags:{...flags}});
    default:throw Error('UNSUPPORTED_STEP:'+s.type);
   }
  }throw Error('RUNAWAY_STORY');} finally {advancing=false;}
 }
 const stopSpeech=()=>{if(status!=='QUESTION')throw Error('NOT_QUESTION');return communication.stopListening();};
 const support=()=>{if(skipping)throw Error('QUESTION_LEAVE_IN_PROGRESS');if(status!=='QUESTION')throw Error('NOT_QUESTION');return emit({type:'hint',view:communication.support()});};
 async function talk(){if(skipping)throw Error('QUESTION_LEAVE_IN_PROGRESS');if(status!=='QUESTION'&&status!=='BATTLE')throw Error('NOT_SPEECH_STEP');const previous=serial;const target=status==='QUESTION'?communication:battle;const result=await target.speak();if(serial!==previous||!['QUESTION','BATTLE'].includes(status))return emit({type:'stale'});
  if(result.type==='accepted'&&status==='QUESTION'){status='READY';communication=null;index++;return emit(result);}
  if(result.type==='complete'){status='READY';battle=null;index++;return emit(result);}
  return emit(result);
 }
 function documentDone(){if(status!=='DOCUMENT')throw Error('NOT_DOCUMENT');status='READY';feature=null;index++;return emit({type:'document-complete'});}
 async function skipQuestion(){
  if(status!=='QUESTION'||skipping)return emit({type:'stale'});
  skipping=true;const token=++serial,target=communication;
  target.stopListening();
  const next={...snapshot(),index:index+1,status:'READY'};
  try{
   if(storage)await storage.write(next);
   if(serial!==token||status!=='QUESTION')return emit({type:'stale'});
   target.cancel();communication=null;index++;status='READY';
   return emit({type:'question-skipped'});
  }finally{skipping=false;}
 }

 function back(){if(advancing)return emit({type:'ignored',reason:'save-in-progress'});serial++;communication?.cancel();battle?.cancel();communication=null;battle=null;feature=null;status='RETURNED';return emit({type:'return'});}
 return {advance,talk,support,stopSpeech,documentDone,skipQuestion,returnToAdventure:back,state,snapshot};
}
module.exports={createRunner};


},
"story-judge.cjs":function(module,exports,require){
'use strict';
// Bootstrap policy only; runner, question rules and all other services are unchanged.
const {judge}=require('./judge.cjs');
const {judgeMinimal}=require('./minimal-judge.cjs');
function judgeForStory(id){return id==='S008'?judgeMinimal:judge;}
module.exports={judgeForStory};

},
"screen-model.cjs":function(module,exports,require){
'use strict';
// Non-Pico host screens only. Story/Communication presentation comes from Pico API 1.
const {EVENTS}=require('../pico-support/index.js');
const LABELS=Object.freeze({...EVENTS,talk:'英単語を話す',back:'冒険に戻る',resume:'冒険を再開',restart:'最初からやり直す',retry:'保存地点から再試行','document-next':'次の文','document-done':'読み終えた','document-language':'日本語'});
function button(id,disabled=false,label=LABELS[id]){if(!Object.hasOwn(LABELS,id))throw Error('UNKNOWN_SCREEN_COMMAND');return Object.freeze({id,label,disabled,title:id==='replay'?'音響凍結中':''});}
function projectScreen({phase='ready',state,event,line,pico=null,documentCursor=0,documentLanguage='en',notice='',error=''}={}){
 let result;
 if(phase==='loading')result={kind:'loading',text:'Storyを読み込み中…',secondary:'',buttons:[]};
 else if(phase==='error')result={kind:'error',text:'エラー：'+error,secondary:'',buttons:[button('retry')]};
 else if(pico)result={...pico,pico:true};
 else if(state?.status==='QUESTION')throw Error('PICO_ADAPTER_REQUIRED');
 else if(state?.status==='BATTLE'){
  const b=state.battle;result={kind:'battle',text:b.prompt||'単語を言おう',secondary:b.status==='LISTENING'?'聞き取り中…':b.feedback||'',buttons:[button('talk',b.status==='LISTENING','英単語を話す'),button('back')]};
 }else if(state?.status==='DOCUMENT'){
  const content=state.feature.content,lines=content.lines||[],item=lines[documentCursor];
  result={kind:'document',text:(content.title||'文書')+(lines.length?' ('+(documentCursor+1)+' / '+lines.length+')':''),secondary:item?(documentLanguage==='ja'?item.japanese:item.english)||'':(content.body||[]).join('\n'),buttons:lines.length?[button('document-language',false,documentLanguage==='en'?'日本語':'English'),button(documentCursor<lines.length-1?'document-next':'document-done'),button('back')]:[button('document-done')]};
 }else if(state?.status==='RETURNED')result={kind:'returned',text:'冒険に戻りました。',secondary:'再開するStoryを選択できます。保存地点がある場合は、そこから再開します。',buttons:[button('resume'),button('restart')]};
 else if(state?.status==='ENDED')result={kind:'end',text:'このStoryをクリアしました。',secondary:JSON.stringify(state.flags),buttons:[]};
 else if(line)throw Error('PICO_ADAPTER_REQUIRED');
 else result={kind:'ready',text:'処理状態：'+(event?.type||'ready'),secondary:'',buttons:[]};
 return Object.freeze({...result,threeRow:!!result.threeRow,buttons:Object.freeze(result.buttons),scene:state?.scene||'',status:state?.status||phase});
}
function allows(screen,id){return [...screen.buttons,...(screen.rescue?[screen.rescue]:[])].some(b=>b.id===id&&!b.disabled);}
module.exports={projectScreen,allows,SCREEN_COMMANDS:LABELS,PLAYER_UI_VERSION:2};

},
"graphic-view.cjs":function(module,exports,require){
'use strict';
function backdropBeforeCursor(pack,snapshot){
 if(!snapshot)return null;
 const last=pack.sceneOrder.indexOf(snapshot.scene);if(last<0)return null;
 let asset=null;
 for(let n=0;n<=last;n++){
  const name=pack.sceneOrder[n],steps=pack.scenes[name].steps,limit=n===last?Math.min(snapshot.index,steps.length):steps.length;
  for(let i=0;i<limit;i++)if(steps[i].type==='scene')asset=steps[i].asset;
 }
 return asset;
}
function createGraphicView({element,baseURL}){
 function set(asset){
  if(!asset){element.style.backgroundImage='';element.removeAttribute('aria-label');return;}
  if(typeof asset!=='string'||!/^images\/\d{3}\/[\w./-]+\.png(?:\?v=[\w.-]+)?$/.test(asset)||asset.split('?')[0].split('/').includes('..'))throw Error('INVALID_ASSET');
  element.style.backgroundImage='url("'+new URL('../../'+asset,baseURL).href+'")';element.setAttribute('aria-label',asset);
 }
 return {set};
}
module.exports={createGraphicView,backdropBeforeCursor};

},
"player-view.cjs":function(module,exports,require){
'use strict';
const {SCREEN_COMMANDS}=require('./screen-model.cjs');
const {createView:createPicoView}=require('../pico-support/index.js');
function createPlayerView({document,window}){
 const node=id=>document.getElementById(id),root=node('dialogue'),surface=node('play-surface');
 const pico=createPicoView({document,root,rescueRoot:document.querySelector('.game')});
 let revision=0,kind='';
 const panel=document.querySelector('.game');
 const reveal=()=>{if(kind==='question')panel.scrollIntoView({block:'nearest',inline:'nearest'});};
 const observer=new window.ResizeObserver(reveal);observer.observe(surface);observer.observe(panel);window.addEventListener('resize',reveal);
 function render(model,dispatch){
  const lease=++revision;kind=model.kind;
  if(model.pico)pico.render(model,id=>{if(lease===revision)void dispatch(id);});
  else{
   pico.hide();root.className='host-dialogue '+(model.threeRow?'threeRow':'twoRow');root.replaceChildren();
   for(const id of ['text','support','actions']){const el=document.createElement('div');el.id=id;root.append(el);}
   node('text').textContent=model.text;node('support').textContent=model.secondary||'';
   for(const c of model.buttons){
    if(!Object.hasOwn(SCREEN_COMMANDS,c.id))throw Error('UNKNOWN_SCREEN_COMMAND');
    const b=document.createElement('button');b.textContent=c.label;b.disabled=c.disabled;b.title=c.title||'';b.dataset.command=c.id;
    b.onclick=()=>{if(lease===revision&&b.isConnected&&!b.disabled)void dispatch(c.id);};node('actions').append(b);
   }
  }
  root.dataset.screen=model.kind;root.dataset.revision=String(lease);
  node('status').textContent=model.status==='loading'?'Story: LOADING / 音楽・Voice: OFF':'Scene: '+model.scene+' / '+model.status+' / 音楽・Voice: OFF';
  reveal();
 }
 function dispose(){++revision;pico.dispose();observer.disconnect();window.removeEventListener('resize',reveal);}
 return {render,dispose};
}
module.exports={createPlayerView};

},
"player-controller.cjs":function(module,exports,require){
'use strict';
const {createRunner}=require('./runner.cjs');
const {createSaveStore}=require('./save.cjs');
const {projectScreen,allows}=require('./screen-model.cjs');
const {createPicoAdapter}=require('./pico-adapter.cjs');
const {backdropBeforeCursor}=require('./graphic-view.cjs');
function createPlayerController({loadPack,loadLegacy=async()=>null,createRunner:runnerFactory=createRunner,createStore=pack=>createSaveStore({key:'quest.v2.test.'+pack.id}),createSpeech,onScreen=()=>{},onEvent=()=>{},onGraphic=()=>{}}){
 let active=null,epoch=0,revision=0,phase='loading',fault='',screen=projectScreen({phase});
 const current=c=>active===c&&c.epoch===epoch;
 function publish(){
  const c=active;const pico=c?.pico.sync({state:c.runner.state(),line:c.line,event:c.event,notice:c.notice});screen=projectScreen({phase,pico,state:c?.runner.state(),event:c?.event,line:c?.line,documentCursor:c?.documentCursor,documentLanguage:c?.documentLanguage,notice:c?.notice,error:fault});
  const lease=++revision;onScreen(screen,id=>dispatch(id,lease));
 }
 function failed(c,e){if(c&&!current(c))return;fault=String(e?.message||e);onEvent({type:'error',error:fault});if(c?.runner.state().status==='QUESTION'){c.notice='保存または処理を完了できませんでした。もう一度操作してください。';phase='ready';}else phase='error';publish();}
 async function accept(c,event){
  if(!current(c)||event.type==='stale')return;
  c.event=event;
  if(event.type==='line'){c.line=event;}
  if(event.type==='document'){c.documentCursor=0;c.documentLanguage='en';if(event.content.card)onGraphic(event.content.card);}
  if(['line','accepted','complete','document-complete'].includes(event.type)&&c.runner.state().status==='READY'){
   c.pendingCheckpoint=event;await c.store.write(c.runner.snapshot());if(!current(c))return;c.pendingCheckpoint=null;
  }
  if(c.runner.state().status==='READY'&&['accepted','complete','document-complete','question-skipped'].includes(event.type)){await advance(c);return;}
  phase='ready';publish();
 }
 async function advance(c){if(!current(c))return;const e=await c.runner.advance();if(current(c))await accept(c,e);}
 async function load(id,{resume=true}={}){
  const version=++epoch,old=active;active=null;++revision;phase='loading';fault='';onGraphic(null);publish();
  try{
   old?.runner.returnToAdventure();await old?.speech.cancel();
   const pack=await loadPack(id);if(version!==epoch)return;
   if(pack.id!==id)throw Error('CATALOG_ID_MISMATCH');
   const store=createStore(pack),speech=createSpeech();let saved=resume?store.read():null;
   if(resume&&!saved)saved=await loadLegacy(pack);
   if(version!==epoch){speech.cancel();return;}
   const c={epoch:version,id,pack,store,speech,request:0,work:false,line:null,event:null,documentCursor:0,documentLanguage:'en',notice:'',backdrop:null,pendingCheckpoint:null};
   c.pico=createPicoAdapter({pack,session:String(version)});
   c.runner=runnerFactory(pack,{recognize:speech.recognize,cancelSpeech:speech.cancel,storage:store,initialSnapshot:saved||undefined,onEvent:e=>{
    if(!current(c))return;onEvent(e);if(e.type==='scene'&&e.asset){c.backdrop=e.asset;onGraphic(e.asset);}
   }});
   if(!resume)store.clear();active=c;
   c.backdrop=backdropBeforeCursor(pack,saved);onGraphic(c.backdrop);await advance(c);
  }catch(e){if(version===epoch)failed(active,e);}
 }
 async function dispatch(id,lease=revision){
  const c=active;if(lease!==revision||!allows(screen,id)||c?.work)return {type:'ignored'};
  if(c)c.notice='';
  if(id==='resume'||id==='restart')return load(c.id,{resume:id==='resume'});
  if(id==='retry'){
   if(c?.pendingCheckpoint){try{phase='ready';await accept(c,c.pendingCheckpoint);}catch(e){failed(c,e);}return;}
   return load(c?.id||lastRequested,{resume:true});
  }
  if(!c)return {type:'ignored'};
  if(screen.pico){
   const intent=c.pico.act(id);if(!intent)return {type:'ignored'};
   onEvent({type:'pico-action',event:intent});
   if(['OPEN_SUPPORT','SHOW_ENGLISH','SHOW_JAPANESE'].includes(intent.type)){
    if(screen.kind==='question'){++c.request;c.runner.stopSpeech();}
    publish();return;
   }
   id={NEXT:'next',REQUEST_SPEECH:'talk',SKIP_QUESTION:'rescue'}[intent.type];
  }
  if(id==='talk'){
   const request=++c.request;
   try{const pending=c.runner.talk();publish();const e=await pending;if(current(c)&&request===c.request){++revision;await accept(c,e);}}
   catch(e){if(current(c)&&request===c.request)failed(c,e);}return;
  }
  c.work=true;++revision;
  try{
   if(id==='next')await advance(c);
   else if(id==='rescue'){++c.request;await accept(c,await c.runner.skipQuestion());}
   else if(id==='back'){++c.request;await accept(c,c.runner.returnToAdventure());}
   else if(id==='document-language'){c.documentLanguage=c.documentLanguage==='en'?'ja':'en';onEvent({type:'document-language',language:c.documentLanguage,index:c.documentCursor});publish();}
   else if(id==='document-next'){c.documentCursor++;onEvent({type:'document-page',index:c.documentCursor});publish();}
   else if(id==='document-done'){const e=c.runner.documentDone();onGraphic(c.backdrop);await accept(c,e);}
  }catch(e){failed(c,e);}finally{c.work=false;}
 }
 let lastRequested=null;
 const open=(id,options)=>{lastRequested=id;return load(id,options);};
 return {load:open,dispatch,screen:()=>screen,state:()=>active?.runner.state()||null,dispose:()=>{++epoch;++revision;active?.runner.returnToAdventure();active?.speech.cancel();active=null;}};
}
module.exports={createPlayerController};

},
"pico-adapter.cjs":function(module,exports,require){
'use strict';
// Only the host translates authored data/domain observations into the public Pico API.
const Pico=require('../pico-support/index.js');
if(Pico.API_VERSION!==1||Pico.VERSION!=='1.0.0')throw Error('PICO_DEPENDENCY_VERSION_MISMATCH');
function createPicoAdapter({pack,session}){
 const pico=Pico.createPicoSupport();
 function sync({state,line,event,notice=''}){
  const base={apiVersion:1,key:session+'/'+state.scene+'/'+state.index};
  if(state.status==='QUESTION'){
   const step=pack.scenes[state.scene].steps[state.index],q=pack.challenges[step.id],observation=state.question;
   return pico.update({...base,mode:'question',goalJa:q.goalJa,hints:q.hints,notice,speech:{state:observation.state==='LISTENING'?'listening':'ready',recognizedText:observation.recognizedText,feedbackJa:observation.feedbackJa,decision:event?.type||null}});
  }
  if(state.status==='READY'&&line)return pico.update({...base,mode:'story',english:(line.speaker?line.speaker+'：':'')+line.text,japanese:line.supportText});
  pico.update({...base,mode:'inactive'});return null;
 }
 return {sync,act:type=>pico.act(type),screen:pico.screen,reset:pico.reset};
}
module.exports={createPicoAdapter};

},
"../pico-support/index.js":function(module,exports,require){
/* Pico Support 1.0.0 — no Story runner, storage, Judge or speech dependency. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PicoSupport=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='1.0.0',API_VERSION=1;
const EVENTS=Object.freeze({NEXT:'次へ',OPEN_SUPPORT:'ピコサポート',SHOW_ENGLISH:'英文を見る',SHOW_JAPANESE:'日本語を見る',REPLAY:'もう一度聞く',REQUEST_SPEECH:'話す',SKIP_QUESTION:'冒険に戻る'});
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const copy=x=>JSON.parse(JSON.stringify(x));
function validate(input){
 if(input?.apiVersion!==API_VERSION)throw Error('PICO_API_VERSION_MISMATCH');
 if(!['story','question','inactive'].includes(input.mode))throw Error('PICO_INVALID_MODE');
 if(typeof input.key!=='string'||!input.key)throw Error('PICO_CONTEXT_KEY_REQUIRED');
 if(input.mode==='story'&&typeof input.english!=='string')throw Error('PICO_ENGLISH_REQUIRED');
 if(input.mode==='question'){
  if(typeof input.goalJa!=='string'||!Array.isArray(input.hints)||input.hints.length!==3||input.hints.some(h=>typeof h!=='string'))throw Error('PICO_QUESTION_REQUIRES_GOAL_AND_THREE_HINTS');
  if(!['ready','listening'].includes(input.speech?.state))throw Error('PICO_INVALID_SPEECH_STATE');
 }
}
function createPicoSupport({onEvent=()=>{}}={}){
 let input=null,opened=false,language='en',stage=0,revision=0,screen=null,dismissedFeedback=false;
 const control=(type,disabled=false)=>({id:type,label:EVENTS[type],disabled,title:type==='REPLAY'?'音響凍結中':''});
 function project(){
  let model={kind:'inactive',text:'',secondary:'',buttons:[],rescue:null,threeRow:false,supportStage:0,displayMode:'normal'};
  if(input.mode==='story')model={...model,kind:opened?'story-support':'story',text:language==='ja'&&input.japanese?input.japanese:input.english,buttons:opened?[control('NEXT'),control('SHOW_ENGLISH'),control('SHOW_JAPANESE',!input.japanese),control('REPLAY',true)]:[control('NEXT'),control('OPEN_SUPPORT')]};
  if(input.mode==='question'){
   const listening=input.speech.state==='listening',hint=stage?'ピコ：'+input.hints[stage-1]:'',feedback=dismissedFeedback?'':input.speech.feedbackJa||'';
   model={...model,kind:'question',text:input.goalJa,secondary:input.notice||feedback||[hint,listening?'聞き取り中…':''].filter(Boolean).join('　'),buttons:[control('REQUEST_SPEECH',listening),control('OPEN_SUPPORT')],rescue:control('SKIP_QUESTION'),threeRow:!!(feedback||input.notice),supportStage:stage,displayMode:input.notice?'notice':feedback?'feedback':listening?'listening':stage?'support':'normal'};
  }
  screen=freeze({...model,apiVersion:API_VERSION,version:VERSION,key:input.key,revision:++revision,dialogueHeight:model.threeRow?140:108});return screen;
 }
 function update(next){
  validate(next);const incoming=copy(next);
  if(!input||input.key!==incoming.key||input.mode!==incoming.mode){opened=false;language='en';stage=0;dismissedFeedback=false;}
  else if(JSON.stringify(input.speech)!==JSON.stringify(incoming.speech))dismissedFeedback=false;
  input=incoming;return project();
 }
 function act(type,lease=screen?.revision){
  if(!screen||lease!==screen.revision||![...screen.buttons,...(screen.rescue?[screen.rescue]:[])].some(b=>b.id===type&&!b.disabled))return null;
  if(type==='OPEN_SUPPORT'){if(input.mode==='story')opened=true;else{stage=Math.min(stage+1,3);dismissedFeedback=true;}}
  if(type==='SHOW_ENGLISH')language='en';if(type==='SHOW_JAPANESE')language='ja';
  const event=freeze({apiVersion:API_VERSION,type,key:input.key,revision:screen.revision});project();onEvent(event);return event;
 }
 return Object.freeze({update,act,screen:()=>screen,reset:()=>{input=null;screen=null;opened=false;language='en';stage=0;++revision;}});
}
function createView({document,root,rescueRoot}){
 if(!root||!rescueRoot)throw Error('PICO_MOUNT_REQUIRED');
 const win=document.defaultView,anchor=document.createComment('Pico stage origin'),dialogueAnchor=document.createComment('Pico dialogue origin'),layout=document.createElement('section'),console=document.createElement('section'),rail=document.createElement('div'),rescue=document.createElement('button');
 rescueRoot.before(anchor);root.before(dialogueAnchor);anchor.after(layout);layout.dataset.picoOperationLayout='';console.dataset.picoConsole='';rail.dataset.picoRescueRow='';rescueRoot.dataset.picoStage='';layout.append(rescueRoot,console);console.append(rail);rail.append(rescue);
 rescue.id='question-return';rescue.dataset.picoRescue='';rescue.dataset.picoPlacement='console';rescue.hidden=true;console.hidden=true;
 let lease=0,active=false,frame=0,dialogueHeight=108,savedStyle=null;
 const owned=['width','margin-top','margin-right','margin-bottom','margin-left'];
 function size(){
  frame=0;if(!active)return;
  const height=win.visualViewport?.height||win.innerHeight,row=rescue.getBoundingClientRect().height+16;
  // Fit Graphic + the complete console at page start; scrolling never chooses a button position.
  layout.style.setProperty('--pico-operation-max-width',Math.max(1,height-row-26-4)*1560/(720+dialogueHeight)+'px');
 }
 function schedule(){if(active&&!frame)frame=win.requestAnimationFrame(size);}
 const observer=new win.ResizeObserver(schedule);observer.observe(rescueRoot);observer.observe(rescue);
 win.addEventListener('resize',schedule);win.visualViewport?.addEventListener('resize',schedule);
 function restore(){
  if(dialogueAnchor.parentNode)dialogueAnchor.after(root);
  if(savedStyle){for(const [name,value,priority]of savedStyle){if(value)rescueRoot.style.setProperty(name,value,priority);else rescueRoot.style.removeProperty(name);}savedStyle=null;}
  if(anchor.parentNode&&anchor.nextSibling!==layout)anchor.after(layout);
 }
 function hide(){++lease;active=false;if(frame)win.cancelAnimationFrame(frame);frame=0;rescue.hidden=true;console.hidden=true;rescue.onclick=null;layout.removeAttribute('data-question');restore();root.removeAttribute('data-pico-version');root.removeAttribute('data-support-stage');root.removeAttribute('data-display-mode');}
 function render(screen,onAction){
  const token=++lease;root.className='pico-dialogue '+(screen.threeRow?'threeRow':'twoRow');root.dataset.picoVersion=VERSION;root.dataset.supportStage=String(screen.supportStage);root.dataset.displayMode=screen.displayMode;root.replaceChildren();
  const text=document.createElement('div'),support=document.createElement('div'),actions=document.createElement('div');text.id='text';support.id='support';actions.id='actions';text.textContent=screen.text;support.textContent=screen.secondary;root.append(text,support,actions);
  const configure=(b,c)=>{b.textContent=c.label;b.disabled=c.disabled;b.title=c.title||'';b.dataset.command=c.id;b.onclick=()=>{if(token===lease&&b.isConnected&&!b.disabled)onAction(c.id,screen.revision);};};
  screen.buttons.forEach(c=>{const b=document.createElement('button');configure(b,c);actions.append(b);});rescue.hidden=!screen.rescue;console.hidden=!screen.rescue;rescue.onclick=null;active=!!screen.rescue;
  if(active){
   if(!savedStyle)savedStyle=owned.map(name=>[name,rescueRoot.style.getPropertyValue(name),rescueRoot.style.getPropertyPriority(name)]);
   layout.dataset.question='';if(document.body.firstElementChild!==layout)document.body.prepend(layout);console.prepend(root);
   rescueRoot.style.width='min(calc(100% - 18px),1558px,var(--pico-operation-max-width,1558px))';rescueRoot.style.margin='8px auto 0';
   dialogueHeight=screen.dialogueHeight;configure(rescue,screen.rescue);size();
  }else{layout.removeAttribute('data-question');restore();}
 }
 function dispose(){hide();observer.disconnect();win.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('resize',schedule);rescue.remove();console.remove();if(layout.parentNode)layout.replaceWith(rescueRoot);rescueRoot.removeAttribute('data-pico-stage');anchor.remove();dialogueAnchor.remove();}
 return Object.freeze({render,hide,dispose});
}
return Object.freeze({VERSION,API_VERSION,EVENTS,createPicoSupport,createView});
});

}};
const cache={};
function require(name){name=name.replace(/^\.\//,'');if(!factories[name])throw Error('Unknown module '+name);if(cache[name])return cache[name].exports;const module={exports:{}};cache[name]=module;factories[name](module,module.exports,require);return module.exports;}
root.QuestV2={...require('runner.cjs'),...require('story-judge.cjs'),...require('speech-browser.cjs'),...require('judge.cjs'),judgeMinimal:require('minimal-judge.cjs').judgeMinimal,...require('save.cjs'),...require('legacy-save.cjs'),...require('schema.cjs'),...require('screen-model.cjs'),...require('graphic-view.cjs'),...require('player-view.cjs'),...require('player-controller.cjs')};
})(typeof window!=='undefined'?window:globalThis);
