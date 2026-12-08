'use strict';
const {SCREEN_COMMANDS}=require('./screen-model.cjs');
function createPlayerView({document,window}){
 const node=id=>document.getElementById(id),actions=node('actions'),rescue=node('question-return'),surface=node('play-surface');
 let revision=0,kind='';
 const reveal=()=>{if(kind==='question')surface.scrollIntoView({block:'nearest',inline:'nearest'});};
 const observer=new window.ResizeObserver(reveal);observer.observe(surface);window.addEventListener('resize',reveal);
 function render(model,dispatch){
  const lease=++revision;kind=model.kind;node('dialogue').className=model.threeRow?'threeRow':'twoRow';node('dialogue').dataset.screen=model.kind;node('dialogue').dataset.revision=String(lease);
  node('text').textContent=model.text;node('support').textContent=model.secondary||'';node('support').scrollTop=0;actions.replaceChildren();rescue.hidden=true;rescue.onclick=null;
  const configure=(b,control)=>{
   if(!Object.hasOwn(SCREEN_COMMANDS,control.id))throw Error('UNKNOWN_SCREEN_COMMAND');
   b.textContent=control.label;b.disabled=control.disabled;b.title=control.title||'';b.dataset.command=control.id;
   b.onclick=()=>{if(lease===revision&&b.isConnected&&!b.disabled)void dispatch(control.id);};
  };
  for(const control of model.buttons){const b=document.createElement('button');configure(b,control);actions.append(b);}
  if(model.rescue){configure(rescue,model.rescue);rescue.hidden=false;}
  node('status').textContent=model.status==='loading'?'Story: LOADING / 音楽・Voice: OFF':'Scene: '+model.scene+' / '+model.status+' / 音楽・Voice: OFF';
  reveal();
 }
 function dispose(){++revision;observer.disconnect();window.removeEventListener('resize',reveal);}
 return {render,dispose};
}
module.exports={createPlayerView};
