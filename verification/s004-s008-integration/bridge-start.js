/* S004 ending integration pilot — isolated entry, not Production. */
(function () {
  "use strict";
  const el = document.createElement("div");
  el.id = "integration-launcher";
  el.setAttribute("role","status");
  el.style.cssText = "position:fixed;z-index:2147483647;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;background:#102038;color:white;font:18px/1.5 system-ui,sans-serif";
  el.innerHTML = '<div style="max-width:480px;text-align:center"><h2 style="margin:0 0 12px">S004終了後・接続試験</h2><p id="integration-status">起動前です。これはS008までの完成版ではありません。</p><button id="integration-start" type="button" style="font-size:20px;padding:14px 32px;border:0;border-radius:9px;color:#102038;background:#fff;min-height:50px">冒険を開始</button></div>';
  function status(s){const node=el.querySelector("#integration-status");if(node)node.textContent=s;}
  function assertLink(from,to) {
    const story=window.StoryRegistry&&StoryRegistry.get(from);
    if(!story||story.nextStoryId!==to)throw Error("接続経路不一致: "+from+" → "+to);
  }
  async function start(){
    const btn=el.querySelector("#integration-start");btn.disabled=true;
    status("起動中：ゲームエンジンとStoryを確認しています");
    try{
      if(!window.GameCore||!window.SceneManager||!window.SaveManager)throw Error("ゲームエンジンが読み込まれていません。");
      GameCore.cache();
      SaveManager.init();
      if(window.AudioManager){
        ["playBgm","playSe","playVoice"].forEach(k=>{if(typeof AudioManager[k]==="function")AudioManager[k]=function(){};});
        if(typeof AudioManager.stopAll==="function")AudioManager.stopAll();
      }
      if(window.DialogueVoiceAudioInternal)DialogueVoiceAudioInternal.play=function(){};
      // This preview deliberately disables recorded voices (audio freeze).
      // The legacy dialogue controller otherwise hides every voiced sentence.
      // Display the approved original text; do not change the original scripts.
      if(window.PicoSupportController&&typeof PicoSupportController.present==="function"){
        const originalPresent=PicoSupportController.present.bind(PicoSupportController);
        PicoSupportController.present=function(options){
          return originalPresent(Object.assign({},options,{
            showEnglishInitially:true,
            voiceKey:null
          }));
        };
      }
      assertLink("st004","m004");
      assertLink("m004","S005");
      if(!StoryRegistry.get("S005")||StoryRegistry.get("S005").nextStoryId)throw Error("未承認のS005遷移を検出しました。");
      const playerName=SaveManager.getData()?.player?.name||"";
      status("開始します。最初の場面では数秒の演出があります。");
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
      status("S005までの試験区間は終了。S006以降の接続はまだ未実装です。");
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
