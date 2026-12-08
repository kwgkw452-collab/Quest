'use strict';
function backdropBeforeCursor(pack,snapshot){
 if(!snapshot)return null;
 const last=pack.sceneOrder.indexOf(snapshot.scene);if(last<0)return null;
 let asset=null;
 for(let n=0;n<=last;n++){
  const name=pack.sceneOrder[n],steps=pack.scenes[name].steps,limit=n===last?Math.min(snapshot.index,steps.length):steps.length;
  for(let i=0;i<limit;i++)if(steps[i].type==='scene')asset=steps[i].asset;
 }
 return asset;
}
function createGraphicView({element,baseURL}){
 function set(asset){
  if(!asset){element.style.backgroundImage='';element.removeAttribute('aria-label');return;}
  if(typeof asset!=='string'||!/^images\/\d{3}\/[\w./-]+\.png(?:\?v=[\w.-]+)?$/.test(asset)||asset.split('?')[0].split('/').includes('..'))throw Error('INVALID_ASSET');
  element.style.backgroundImage='url("'+new URL('../../'+asset,baseURL).href+'")';element.setAttribute('aria-label',asset);
 }
 return {set};
}
module.exports={createGraphicView,backdropBeforeCursor};
