/* Reusable, session-only Monster Battle extension for certified Quest V2.
   Does not modify the PR #61 runtime, save state, Judge, or Communication. */
export function createMonsterBattle({vocabulary,goal=3,onChange=()=>{}}) {
  if (!Array.isArray(vocabulary)||vocabulary.length<goal) throw Error('INVALID_VOCABULARY');
  const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^a-z\s-]/g,' ').trim().replace(/\s+/g,' ');
  const allowed=new Set(vocabulary.filter(w=>w!=='weather').map(normalize));
  const used=new Set();let support=0,feedback='',listening=false,completed=false,skipped=false,attempt=0;
  const hints=['「sunny」のようなweatherの単語を1つ言ってね。',
    'sunny、rainy、cloudyのように、違う天気の単語を言ってね。',
    'sunny / rainy / cloudy。違う単語を3つ言えばいいよ。'];
  function state(){return Object.freeze({count:used.size,goal,used:[...used],support,feedback,listening,completed,skipped,layout:support||feedback?'threeRow':'twoRow',hints:[...hints]});}
  function changed(){onChange(state());return state();}
  function help(){support=Math.min(support+1,3);feedback='ピコ：'+hints[support-1];return changed();}
  function cancel(){attempt++;listening=false;return changed();}
  async function speak(recognize){
    if(completed||skipped||listening) return state();
    listening=true;feedback='聞き取り中…';const current=++attempt;changed();
    let result;try{result=await recognize();}catch{result={status:'error'};}
    if(current!==attempt)return state();
    listening=false;
    if(result?.status!=='final'||!result.text){
      feedback=result?.status==='permission-denied'?'マイクの許可を確認してね。':result?.status==='unsupported'?'このブラウザは音声認識に対応していません。':'うまく聞き取れなかったピコ。';
      return changed();
    }
    const heard=String(result.text).trim(),word=normalize(heard);
    if(allowed.has(word)&&!used.has(word)){
      used.add(word);support=0;feedback='';completed=used.size>=goal;
    }else if(used.has(word))feedback=heard+' と聞こえたよ。同じ単語は数えないよ。';
    else feedback=heard+' と聞こえたよ。もう一度話してみよう。';
    return changed();
  }
  function skip(){cancel();skipped=true;feedback='ピコといっしょに先へ進もう。';return changed();}
  return Object.freeze({state,help,speak,skip,cancel});
}
