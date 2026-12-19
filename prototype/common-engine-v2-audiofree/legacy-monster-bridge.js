/* Isolated non-audio bridge: original MonsterBattleManager owns all battle decisions. */
(function(){'use strict';
 window.createLegacyMonsterBridge=function({container=document.body}={}){
  let frame=null,resolve=null,disposed=false;
  function receive(event){if(!frame||event.source!==frame.contentWindow||event.origin!==location.origin)return;
   if(event.data?.type==='quest-monster-complete'){const done=resolve;resolve=null;done?.(event.data.result);}
  }
  window.addEventListener('message',receive);
  return {start(monsterId){if(disposed)throw Error('BRIDGE_DISPOSED');if(frame)throw Error('BRIDGE_BUSY');if(!/^m002$/.test(monsterId))throw Error('UNSUPPORTED_MONSTER_CONTRACT');
   frame=document.createElement('iframe');frame.title='既存Monster Battle（非音響）';frame.style='width:100%;height:650px;border:0';
   frame.src=new URL('./legacy-monster-host.html?monster='+monsterId,document.currentScript?.src||new URL('./legacy-monster-bridge.js',location.href)).href;
   container.append(frame);return new Promise(r=>resolve=r);},async run(runner,monsterId){if(runner.state().status!=='READY')throw Error('MONSTER_REQUIRES_READY_RUNNER');const before=JSON.stringify(runner.snapshot());const result=await this.start(monsterId);if(JSON.stringify(runner.snapshot())!==before)throw Error('MONSTER_RUNNER_CHANGED');return {result,next:result.cleared?await runner.advance():null};},dispose(){disposed=true;frame?.remove();frame=null;resolve?.({aborted:true});resolve=null;window.removeEventListener('message',receive);}};
 };
})();
