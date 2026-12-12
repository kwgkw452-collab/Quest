'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const dir=__dirname,sha=b=>crypto.createHash('sha256').update(b).digest();
const core=fs.readFileSync(path.join(dir,'../quest-v2.browser.js'));
const blob=crypto.createHash('sha1').update('blob '+core.length+'\0').update(core).digest('hex');
if(blob!=='52321eb7335303e4c12c26705ff33da1233b4c0e')throw Error('CERTIFIED_CORE_CHANGED');
const code=fs.readFileSync(path.join(dir,'session.cjs'),'utf8');fs.writeFileSync(path.join(dir,'session.browser.js'),code);
const context={QuestV2:{createRunner(){},normalize:x=>x}};vm.runInNewContext(code,context);if(!context.MistfangNew?.createStore)throw Error('MISSING_EXPORT');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
for(const name of ['../../../engine/managers/dialog-manager.js','../../../engine/controllers/pico-support-controller.js','../quest-v2.browser.js','./session.browser.js','./app.js']){
 const b=fs.readFileSync(path.resolve(dir,name)),digest=sha(b);const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 html=html.replace(new RegExp('<script src="'+escaped+'[^\"]*"(?: integrity="[^\"]*")?></script>'),'<script src="'+name+'?v='+digest.toString('hex')+'" integrity="sha256-'+digest.toString('base64')+'"></script>');
}
const css=sha(fs.readFileSync(path.join(dir,'style.css')));html=html.replace(/href="\.\/style.css[^\"]*"(?: integrity="[^\"]*")?/,'href="./style.css?v='+css.toString('hex')+'" integrity="sha256-'+css.toString('base64')+'"');fs.writeFileSync(path.join(dir,'index.html'),html);
console.log('Mistfang bundle/SRI generated; certified core unchanged');
