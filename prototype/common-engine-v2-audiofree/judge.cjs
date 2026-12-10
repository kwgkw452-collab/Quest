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

