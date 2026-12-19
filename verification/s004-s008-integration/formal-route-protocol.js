(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;else root.QuestRouteProtocol=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ids=Object.freeze(["st004","camp005","morning005","m004","S005","camp006","morning006","m005","S006","camp007","morning007","birdie007","S007","camp008","morning008","mistfang","S008","boundary008"]);
  const KEY="quest.formal-route.004-008.v1";
  const CHANNEL="quest.formal-route.v1";
  const validRun=id=>typeof id==="string"&&/^[-0-9a-f]{36}$/.test(id);
  const resultAllowed=(stage,result)=>result==="completed"||(["morning005","morning006","morning007","morning008"].includes(stage)&&result==="skipped");
  function read(raw){
    if(!raw)return null;
    const x=JSON.parse(raw);
    if(x?.version!==1||!validRun(x.runId)||!Number.isInteger(x.index)||x.index<0||x.index>=ids.length||!Array.isArray(x.outcomes)||x.outcomes.length!==x.index||!x.outcomes.every((r,i)=>resultAllowed(ids[i],r)))throw Error("接続用の保存データを確認できません。");
    return x;
  }
  function begin(runId){return read(JSON.stringify({version:1,runId,index:0,outcomes:[]}));}
  function advance(current,packet){
    if(!packet||current.index>=ids.length-1||packet.channel!==CHANNEL||packet.type!=="finish"||packet.runId!==current.runId||packet.stage!==ids[current.index]||!resultAllowed(packet.stage,packet.result))return null;
    return {...current,index:current.index+1,outcomes:[...current.outcomes,packet.result]};
  }
  return Object.freeze({ids,KEY,CHANNEL,validRun,read,begin,advance});
});
