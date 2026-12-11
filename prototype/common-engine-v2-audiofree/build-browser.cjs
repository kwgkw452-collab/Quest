'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=__dirname;
const names=['judge.cjs','minimal-judge.cjs','communication.cjs','schema.cjs','speech-browser.cjs','vocabulary-battle.cjs','save.cjs','legacy-save.cjs','runner.cjs','story-judge.cjs','screen-model.cjs','graphic-view.cjs','player-view.cjs','player-controller.cjs','pico-adapter.cjs','../pico-support/index.js'];
const parts=names.map(name=>JSON.stringify(name)+':function(module,exports,require){\n'+fs.readFileSync(path.join(dir,name),'utf8')+'\n}');
const bundle=`(function(root){\n'use strict';\nconst factories={${parts.join(',\n')}};\nconst cache={};\nfunction require(name){name=name.replace(/^\\.\\//,'');if(!factories[name])throw Error('Unknown module '+name);if(cache[name])return cache[name].exports;const module={exports:{}};cache[name]=module;factories[name](module,module.exports,require);return module.exports;}\nroot.QuestV2={...require('runner.cjs'),...require('story-judge.cjs'),...require('speech-browser.cjs'),...require('judge.cjs'),judgeMinimal:require('minimal-judge.cjs').judgeMinimal,...require('save.cjs'),...require('legacy-save.cjs'),...require('schema.cjs'),...require('screen-model.cjs'),...require('graphic-view.cjs'),...require('player-view.cjs'),...require('player-controller.cjs')};\n})(typeof window!=='undefined'?window:globalThis);\n`;
fs.writeFileSync(path.join(dir,'quest-v2.browser.js'),bundle);
const context={};vm.runInNewContext(bundle,context,{timeout:1000});if(!context.QuestV2?.createRunner||!context.QuestV2?.createBrowserSpeech)throw Error('BUNDLE_EXPORT_MISSING');console.log('Bundle generated and checked:',Buffer.byteLength(bundle),'bytes');


// One deployable UI/runtime revision: mixed cached assets fail integrity checks.
const crypto=require('node:crypto');
const digest=name=>crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,name))).digest();
const htmlPath=path.join(dir,'unified.html');let html=fs.readFileSync(htmlPath,'utf8');
for(const name of ['quest-v2.browser.js','unified.js']){
 const hash=digest(name),pattern=new RegExp('<script src="\\./'+name.replaceAll('.','\\.')+'[^\"]*"(?: integrity="[^\"]*")?></script>');
 html=html.replace(pattern,'<script src="./'+name+'?v='+hash.toString('hex')+'" integrity="sha256-'+hash.toString('base64')+'"></script>');
}
const picoCSS=digest('../pico-support/pico.css');html=html.replace(/href="\.\.\/pico-support\/pico\.css[^"]*"(?: integrity="[^"]*")?/,'href="../pico-support/pico.css?v='+picoCSS.toString('hex')+'" integrity="sha256-'+picoCSS.toString('base64')+'"');
const css=digest('unified.css');html=html.replace(/href="\.\/unified\.css[^"]*"(?: integrity="[^"]*")?/,'href="./unified.css?v='+css.toString('hex')+'" integrity="sha256-'+css.toString('base64')+'"');
fs.writeFileSync(htmlPath,html);

// The formal acceptance host must load this same integrated runtime.
const formalPath=path.join(dir,'../../verification/s008-formal-pico/index.html');
let formal=fs.readFileSync(formalPath,'utf8');
const runtimeHash=digest('quest-v2.browser.js');
formal=formal.replace(/<script src="[^"]*quest-v2\.browser\.js[^"]*"(?: integrity="[^"]*")?><\/script>/,'<script src="../../prototype/common-engine-v2-audiofree/quest-v2.browser.js?v='+runtimeHash.toString('hex')+'" integrity="sha256-'+runtimeHash.toString('base64')+'"></script>');
fs.writeFileSync(formalPath,formal);
