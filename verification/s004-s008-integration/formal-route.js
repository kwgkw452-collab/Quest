(function(){
  "use strict";
  const api=window.QuestRouteProtocol, screen=document.querySelector("#route-frame"), status=document.querySelector("#route-status"), retry=document.querySelector("#route-retry");
  const names={st004:"004 サキの旅立ち",camp005:"キャンプ",morning005:"朝",m004:"顔なしモンスター",S005:"005 ベン（認定V2）",camp006:"006の前のキャンプ",morning006:"006の前の朝",m005:"百獣のキメラ",S006:"006（認定V2）",camp007:"007の前のキャンプ",morning007:"007の前の朝",birdie007:"バーディ",S007:"007（認定V2）",camp008:"008の前のキャンプ",morning008:"008の前の朝",mistfang:"ミストファング",S008:"008 ドリームモンスター（正式V2）",boundary008:"008 終幕"};
  const isV2=stage=>["S005","S006","S007"].includes(stage);
  const host=stage=>isV2(stage)?'v2':stage==='mistfang'?'mistfang':stage==='S008'?'formal-s008':'legacy';
  let run, active, frame, timeout, loaded=false;
  const say=(s,canRetry=false)=>{status.textContent=s;retry.hidden=!canRetry;};
  function fail(s){clearTimeout(timeout);say(s,true);}
  function sendStart(){frame.contentWindow.postMessage({channel:api.CHANNEL,type:"start",runId:run.runId,stage:active},location.origin);}
  function mount(){
    clearTimeout(timeout);
    active=api.ids[run.index];
    loaded=false;
    if(active==="boundary008"){screen.replaceChildren();frame=null;say("008の終幕に到達しました。");return;}
    const dest=({v2:"../quest-v2-certified-c8ec26/route-host.html",mistfang:"formal-mistfang/index.html","formal-s008":"formal-s008/index.html",legacy:"formal-legacy.html"})[host(active)];
    const url=new URL(dest,location.href);
    url.searchParams.set("run",run.runId);
    if(isV2(active))url.searchParams.set("stage",active);
    frame=document.createElement("iframe");
    frame.title=names[active];
    frame.allow="microphone 'self'";
    frame.src=url.href;
    screen.replaceChildren(frame);
    say(names[active]+"を準備しています。");
    timeout=setTimeout(()=>fail(names[active]+"を読み込めません。保存地点から再試行してください。"),20000);
  }
  addEventListener("message",e=>{
    const x=e.data;
    if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow||x?.channel!==api.CHANNEL||x.runId!==run.runId)return;
    if(x.type==="ready"&&!loaded&&x.runtime===host(active)&&(host(active)==="legacy"||x.stage===active)){
      loaded=true;
      clearTimeout(timeout);
      say(names[active]);
      if(host(active)==="legacy")sendStart();
    }else if(x.type==="error"&&x.stage===active){
      fail(names[active]+"： "+String(x.message??"処理が停止しました。").slice(0,180));
    }else if(loaded){
      const next=api.advance(run,x);
      if(!next)return;
      try{sessionStorage.setItem(api.KEY,JSON.stringify(next));}catch(_){fail("接続地点を保存できません。先に進まず停止しました。");return;}
      run=next;
      mount();
    }
  });
  retry.addEventListener("click",()=>{if(run)mount();else start();});
  function start(){try{
    run=api.read(sessionStorage.getItem(api.KEY));
    if(!run){run=api.begin(crypto.randomUUID());sessionStorage.setItem(api.KEY,JSON.stringify(run));}
    mount();
  }catch(e){fail(String(e.message||e));}}
  start();
})();
