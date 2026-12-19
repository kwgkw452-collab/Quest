(function(){
  "use strict";
  const api=window.QuestRouteProtocol;
  const runId=new URLSearchParams(location.search).get("run");
  if(parent===window||!api.validRun(runId))return;
  const stageMap={st004:"st004",camp005:"FORMAL_CAMP_005",morning005:"FORMAL_MORNING_005",m004:"m004",camp006:"FORMAL_CAMP_006",morning006:"FORMAL_MORNING_006",m005:"FORMAL_CHIMERA_006",camp007:"FORMAL_CAMP_007",morning007:"FORMAL_MORNING_007",birdie007:"FORMAL_BIRDIE_007",camp008:"FORMAL_CAMP_008",morning008:"FORMAL_MORNING_008"};
  let active=null,busy=false;
  const panel=document.createElement("div");
  panel.style.cssText="position:fixed;z-index:2147483647;inset:0;display:grid;place-content:center;background:#102038;color:white;padding:1rem;font:16px system-ui;text-align:center";
  const info=document.createElement("p"),play=document.createElement("button");
  play.textContent="冒険を開始";play.style.minHeight="44px";play.hidden=true;panel.append(info,play);
  const send=(type,data={})=>parent.postMessage({channel:api.CHANNEL,runId,type,...data},location.origin);
  function setup(){
    window.GameCore.cache();window.SaveManager.init();
    window.QuestIntegration005.install();
    const registry=window.StoryRegistry;
    const original=registry.get("S004_TO_S005_NIGHT");
    if(original?.steps?.length!==2||original.steps[0].type!=="camp"||original.steps[1].type!=="morning")throw Error("既存キャンプ・朝の接続データが変わっています。");
    registry.register({id:stageMap.camp005,title:"キャンプ",steps:[original.steps[0]]});
    registry.register({id:stageMap.morning005,title:"朝",steps:[original.steps[1]]});
    window.QuestIntegration006.installBattleRuntime();
    const C=window.StoryCommands;
    registry.register({id:stageMap.camp006,title:"キャンプ",steps:[C.camp("CAMP_AFTER_ST004","beforeS006Camp")]});
    registry.register({id:stageMap.morning006,title:"朝",steps:[C.morning("MORNING_M004","beforeS006Morning")]});
    registry.register({id:stageMap.m005,title:"百獣のキメラ",steps:[C.monsterBattle("m005","chimeraBattle")]});
    const bird=registry.get(stageMap.birdie007), config=window.MonsterDatabase.get("m997");
    if(bird?.nextStoryId || bird?.steps?.at(-1)?.monsterId!=="m997" || config?.questionId!=="word.bird-names")throw Error("バーディの試験用接続を確認できません。");
    registry.register({id:stageMap.camp007,title:"キャンプ",steps:[C.camp("CAMP_AFTER_ST004","beforeS007Camp")]});
    registry.register({id:stageMap.morning007,title:"朝",steps:[C.morning("MORNING_M004","beforeS007Morning")]});
    registry.register({id:stageMap.camp008,title:"キャンプ",steps:[C.camp("CAMP_AFTER_ST004","beforeS008Camp")]});
    registry.register({id:stageMap.morning008,title:"朝",steps:[C.morning("MORNING_M004","beforeS008Morning")]});
    registry.get("st004").nextStoryId=null;
    registry.get("m004").nextStoryId=null;
  }
  function outgoing(stage,result){
    if(stage==="camp005"&&result.beforeS005Camp?.status!=="completed")return null;
    if(stage==="camp006"&&result.beforeS006Camp?.status!=="completed")return null;
    if(stage==="camp007"&&result.beforeS007Camp?.status!=="completed")return null;
    if(stage==="camp008"&&result.beforeS008Camp?.status!=="completed")return null;
    if(["morning005","morning006","morning007","morning008"].includes(stage)){
      const s=result[{morning005:"beforeS005Morning",morning006:"beforeS006Morning",morning007:"beforeS007Morning",morning008:"beforeS008Morning"}[stage]]?.status;
      if(s==="adventure_return")return "skipped";
      if(s!=="completed")return null;
    }
    if(stage==="m004"&&result.facePartsBattle?.cleared!==true)return null;
    if(stage==="m005"||stage==="birdie007") {
      const battle=stage==="m005"?result.chimeraBattle:result.birdieBattle;
      if(battle?.cleared!==true||battle.hitCount!==3||battle.acceptedAnswers?.length!==3||new Set(battle.acceptedAnswers).size!==3)return null;
    }
    return "completed";
  }
  async function start(){
    if(!active||busy)return;
    busy=true;
    play.hidden=true;
    info.textContent="場面を読み込んでいます。";
    let off,observer,restoreNext;
    try{
      if(active==="st004"){
        window.SaveManager.reset();
        [1,2,3,4].forEach(id=>window.SaveManager.addCompanion(id));
        window.SaveManager.save();
      }
      const id=stageMap[active], dialogue=document.querySelector("#dialogue-box");
      let completion=false;
      off=window.StoryEvents.on("story:complete",ctx=>{if(ctx.story?.id===id)completion=true;});
      const reveal=()=>{if(!dialogue.hidden){panel.hidden=true;panel.style.display="none";observer.disconnect();}};
      observer=new MutationObserver(reveal);observer.observe(dialogue,{attributes:true,attributeFilter:["hidden","style","class"]});
      if(active==="birdie007"){
        // Legacy generic progress uses a Season Tree label for all kinds.
        // Translate only this one button while the isolated Birdie frame runs.
        const originalNext=window.DialogManager.next;
        window.DialogManager.next=function(label,...args){
          return originalNext.call(this,label==="次の季節を言う"?"次の鳥の名前を言う":label,...args);
        };
        restoreNext=()=>{window.DialogManager.next=originalNext;};
      }
      const result=await window.SceneManager.start(id,{playerName:window.SaveManager.getData().player.name||""});
      const completed=completion&&outgoing(active,result);
      if(!completed)throw Error("この区間が完了していません。保存地点から再試行してください。");
      window.SaveManager.save();
      panel.hidden=false;panel.style.display="grid";info.textContent="次の場面を準備しています。";
      send("finish",{stage:active,result:completed});
    }catch(e){panel.hidden=false;panel.style.display="grid";info.textContent=String(e.message||e);send("error",{stage:active,message:info.textContent});}
    finally{off?.();observer?.disconnect();restoreNext?.();busy=false;}
  }
  function boot(){
    document.body.append(panel);
    play.addEventListener("click",start);
    try{setup();}
    catch(e){info.textContent=String(e.message||e);return;}
    addEventListener("message",e=>{
      const x=e.data;
      if(active||e.origin!==location.origin||e.source!==parent||x?.channel!==api.CHANNEL||x.type!=="start"||x.runId!==runId||!Object.hasOwn(stageMap,x.stage))return;
      active=x.stage;
      // Put the initial voiced scene behind a genuine user gesture; run other
      // existing interactive stages after their accepted parent transition.
      if(active==="st004"){info.textContent="004「サキの旅立ち」から始めます。";play.hidden=false;}else void start();
    });
    send("ready",{runtime:"legacy"});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();
