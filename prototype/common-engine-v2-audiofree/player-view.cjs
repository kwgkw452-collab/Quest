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
