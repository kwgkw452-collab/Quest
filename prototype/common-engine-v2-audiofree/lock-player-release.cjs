'use strict';
// Bind this existing player to exact runtime and authored data bytes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname;
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
const files=['unified.css','quest-v2.browser.js','unified.js','stories/catalog.json'];
const catalog=JSON.parse(fs.readFileSync(path.join(root,'stories/catalog.json')));
for(const entry of catalog.stories){
 const story='stories/'+entry.path.replace(/^\.\//,'');files.push(story);
 const mapping=story.replace(/story\.json$/,'legacy-cursors.json');
 if(fs.existsSync(path.join(root,mapping)))files.push(mapping);
}
const lock={format:1,files:Object.fromEntries(files.map(file=>['./'+file,hash(file)]))};
const htmlPath=path.join(root,'unified.html');
let html=fs.readFileSync(htmlPath,'utf8').replace(/<script id="runtime-lock" type="application\/json">.*?<\/script>/s,'');
html=html.replace(/href="\.\/unified\.css[^"]*"(?: integrity="[^"]*")?/,'href="./unified.css?v='+hash('unified.css')+'" integrity="sha256-'+Buffer.from(hash('unified.css'),'hex').toString('base64')+'"');
for(const file of ['quest-v2.browser.js','unified.js']){
 const re=new RegExp('<script src="\\./'+file.replaceAll('.','\\.')+'[^\"]*"(?: integrity="[^\"]*")?></script>');
 html=html.replace(re,'<script src="./'+file+'?v='+hash(file)+'" integrity="sha256-'+Buffer.from(hash(file),'hex').toString('base64')+'"></script>');
}
html=html.replace('</main>','</main><script id="runtime-lock" type="application/json">'+JSON.stringify(lock)+'</script>');
if(process.argv.includes('--check')){
 if(html!==fs.readFileSync(htmlPath,'utf8'))throw Error('PLAYER_RELEASE_LOCK_STALE: run lock-player-release.cjs after a reviewed change');
 console.log('PLAYER_RELEASE_LOCK_PASS: '+files.length+' exact runtime/data files');
}else fs.writeFileSync(htmlPath,html);
