/* S004 ending integration pilot — isolated entry, not Production. */
(function () {
  "use strict";
  const el = document.createElement("div");
  el.id = "integration-launcher";
  el.setAttribute("role","status");
  el.style.cssText = "position:fixed;z-index:2147483647;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;background:#102038;color:white;font:18px/1.5 system-ui,sans-serif";
  el.innerHTML = '<div style="max-width:480px;text-align:center"><h2 style="margin:0 0 12px">S004終了後・接続試験</h2><p id="integration-status">開発用：音声付き004終盤から006まで。008までの通し検収版ではありません。</p><button id="integration-start" type="button" style="font-size:20px;padding:14px 32px;border:0;border-radius:9px;color:#102038;background:#fff;min-height:50px">冒険を開始</button></div>';
  function status(s){const node=el.querySelector("#integration-status");if(node)node.textContent=s;}
  async function start(){
    const btn=el.querySelector("#integration-start");btn.disabled=true;
    status("起動中：ゲームエンジンとStoryを確認しています");
    try{
      if(!window.GameCore||!window.SceneManager||!window.SaveManager)throw Error("ゲームエンジンが読み込まれていません。");
      GameCore.cache();
      SaveManager.init();
      window.QuestIntegration005.install();
      window.QuestIntegration006.install();
      const playerName=SaveManager.getData()?.player?.name||"";
      // Keep a visible loading message during the original cinematic
      // until the first actual dialogue is presented.
      status("最初の場面を準備しています。台詞が表示されるまでお待ちください。");
      const dialogue=document.getElementById("dialogue-box");
      let reachedDialogue=false;
      const reveal=()=>{
        if(!reachedDialogue && dialogue && !dialogue.hidden){
          reachedDialogue=true;
          el.style.display="none";
          observer.disconnect();
        }
      };
      const observer=new MutationObserver(reveal);
      if(dialogue)observer.observe(dialogue,{attributes:true,attributeFilter:["hidden","style","class"]});
      reveal();
      try{
        await SceneManager.start("st004",{playerName});
      }finally{
        observer.disconnect();
      }
      el.style.display="flex";
      status("S006までの試験区間は終了。S007・S008への接続はまだ未実装です。");
      btn.textContent="もう一度開始";
      btn.disabled=false;
    }catch(e){
      el.style.display="flex";
      status("起動エラー: "+String(e?.message||e));
      btn.textContent="再試行";
      btn.disabled=false;
      console.error("S004 integration test error",e);
    }
  }
  function init(){
    document.body.appendChild(el);
    el.querySelector("#integration-start").addEventListener("click",start);
    window.addEventListener("error",e=>{el.style.display="flex";status("JavaScriptエラー: "+e.message);});
    window.addEventListener("unhandledrejection",e=>{el.style.display="flex";status("処理エラー: "+String(e.reason?.message||e.reason));});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
