'use strict';
const assert=require('node:assert/strict'), test=require('node:test'), fs=require('node:fs'), path=require('node:path'),crypto=require('node:crypto');
const api=require('./formal-route-protocol.js');
const read=p=>fs.readFileSync(path.join(__dirname,p));
const one="01234567-1111-2222-3333-123456789abc";
const packet=(stage,result="completed",runId=one)=>({channel:api.CHANNEL,type:"finish",stage,result,runId});
test("one route with exact ordered completion through S008",()=>{
 let s=api.begin(one);
 for(const stage of ["st004","camp005","morning005","m004","S005","camp006","morning006","m005","S006","camp007","morning007","birdie007","S007","camp008","morning008","mistfang","S008"]) {
  assert.equal(api.ids[s.index],stage);
  const n=api.advance(s,packet(stage,stage.startsWith("morning")?"skipped":"completed"));
  assert.ok(n); assert.equal(api.advance(n,packet(stage)),null);s=api.read(JSON.stringify(n));
 }
 assert.equal(api.ids[s.index],"boundary008");
 assert.deepEqual(s.outcomes,["completed","completed","skipped","completed","completed","completed","skipped","completed","completed","completed","skipped","completed","completed","completed","skipped","completed","completed"]);
});
test("wrong run, order, cancellation or battle skip cannot advance",()=>{
 let s=api.begin(one);
 assert.equal(api.advance(s,packet("m004")),null);
 assert.equal(api.advance(s,packet("st004","completed",one.replace("01234567","abcdefab"))),null);
 assert.equal(api.advance(s,packet("st004","aborted")),null);
 for(const stage of ["st004","camp005","morning005"])s=api.advance(s,packet(stage));
 assert.equal(api.advance(s,packet("m004","skipped")),null);
 for(const stage of ["m004","S005","camp006","morning006"])s=api.advance(s,packet(stage));
 assert.equal(api.advance(s,packet("m005","skipped")),null);
 assert.equal(api.advance(s,packet("S006")),null);
 assert.throws(()=>api.read(JSON.stringify({...s,index:8})),/保存/);
});
test("handoff uses isolated runtime and immutable c8ec26 assets",()=>{
 const gitBlob=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 assert.equal(gitBlob(read("../quest-v2-certified-c8ec26/quest-v2.browser.js")),"52321eb7335303e4c12c26705ff33da1233b4c0e");
 assert.equal(gitBlob(read("../quest-v2-certified-c8ec26/stories/S005/story.json")),"6016ba6be7c47e7c51f8c57f6801f17503b1670f");
 assert.equal(gitBlob(read("../quest-v2-certified-c8ec26/stories/S006/story.json")),"7c6d0fe3d7ae08cfdb682d4eb76c409704f458e1");
 assert.equal(gitBlob(read("../quest-v2-certified-c8ec26/stories/S007/story.json")),"ef4b14461a275465f2c3d06f8d46f271eb67a0eb");
 const legacy=read("formal-legacy.html").toString(), protectedSave=read("formal-legacy-save.js").toString(), v2=read("../quest-v2-certified-c8ec26/route-host.js").toString();
 assert.match(legacy,/story-saki-departure\.js/);
 assert.match(legacy,/dialogue-voice-controller\.js/);
 assert.doesNotMatch(legacy,/engine\/stories\/S006\.js/);
 assert.match(legacy,/chimera-battle-manager\.js/);
 assert.match(legacy,/birdie-preview-data\.js/);
 assert.doesNotMatch(legacy,/engine\/stories\/S007\.js/);
 assert.match(protectedSave,/quest\.formal-route\.legacy\.v1/);
 assert.doesNotMatch(protectedSave,/eigo-de-quest:save|localStorage/);
 assert.equal(gitBlob(read("formal-s008/story.json")),"e1fde8013eb4f1809a42b005d01980bb3deeb85e");
 assert.equal(gitBlob(read("formal-s008/quest-v2.browser.js")),"6427a2d89a17e635bf19128af98802ccd64dd90c");
 assert.match(v2,/quest\.formal-route\.v2\.v1/);
 assert.doesNotMatch(v2,/LEGACY_KEY|legacySnapshot\(/);
});

test("Birdie assets are original bytes and remain preview-only",()=>{
 const oid=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 const expected=["f9b0fdda366a62af1cc9d03a8cb31e0cae9bb929","dc173f2b04bfaf98f3909b6f2f24db98b71ec47c","88bb893955238cf9a55bcba2f3557690ed2fa1b8","e55f90b44349eb6188e976574b223014fd34597d"];
 expected.forEach((hash,n)=>assert.equal(oid(read("birdie-assets/birdie_stage"+n+".png")),hash));
 const data=read("birdie-preview-data.js").toString();
 assert.match(data,/monsterId: "m997"/);
 assert.doesNotMatch(data,/monsterId: "m005"/);
});

test("Mistfang rescue cannot advance to formal S008",()=>{let s=api.begin(one);for(const stage of api.ids.slice(0,15))s=api.advance(s,packet(stage));assert.equal(api.ids[s.index],"mistfang");assert.equal(api.advance(s,packet("mistfang","skipped")),null);assert.equal(api.advance(s,packet("S008")),null);assert.equal(api.ids[api.advance(s,packet("mistfang")).index],"S008");});


test("recovered Chimera binaries stay byte-pinned and preview-private",()=>{
 const oid=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 const orig={
   "audio/se/se_m005_hit_purify_v1.wav": "d511d2e21a7ef46750bf5df2273a407092fc5b18",
   "images/monsters/m005/m005_character_source_locked.png": "f8fdf91c701da17db941c631cafc87cd65e1a160",
   "images/monsters/m005/m005_chimera_stage_0.png": "810575e58cf807482522528c0b020e37dc6241ef",
   "images/monsters/m005/m005_chimera_stage_1.png": "1e39b2943f24c4998f6bec8be3111670ec4a2ed4",
   "images/monsters/m005/m005_chimera_stage_2.png": "545dd22aa4fa20b984365d131f8e4cb6b839096d",
   "images/monsters/m005/m005_chimera_stage_3.png": "037993c6713364911c0456a7620b58a9ae63c8af"
 };
 for(const [oldPath,expected] of Object.entries(orig)) {
  const file=path.basename(oldPath);
  assert.equal(oid(read("chimera-assets/"+file)),expected,file);
  assert.equal(fs.existsSync(path.resolve(__dirname,"../..",oldPath)),false,oldPath);
  if(file.includes("_stage_")) assert.ok(read("chimera-data.js").toString().includes("verification/s004-s008-integration/chimera-assets/"+file),file);
  if(file.endsWith(".wav")) assert.ok(read("route-006.js").toString().includes("verification/s004-s008-integration/chimera-assets/"+file),file);
 }
});
