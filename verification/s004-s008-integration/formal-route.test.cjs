'use strict';
const assert=require('node:assert/strict'), test=require('node:test'), fs=require('node:fs'), path=require('node:path'),crypto=require('node:crypto');
const api=require('./formal-route-protocol.js');
const read=p=>fs.readFileSync(path.join(__dirname,p));
const one="01234567-1111-2222-3333-123456789abc";
const packet=(stage,result="completed",runId=one)=>({channel:api.CHANNEL,type:"finish",stage,result,runId});
test("one route with exact ordered completion and no invented 006 boundary",()=>{
 let s=api.begin(one);
 for(const stage of ["st004","camp005","morning005","m004","S005"]) {
  assert.equal(api.ids[s.index],stage);
  const n=api.advance(s,packet(stage,stage==="morning005"?"skipped":"completed"));
  assert.ok(n); assert.equal(api.advance(n,packet(stage)),null);s=api.read(JSON.stringify(n));
 }
 assert.equal(api.ids[s.index],"boundary005");
 assert.deepEqual(s.outcomes,["completed","completed","skipped","completed","completed"]);
});
test("wrong run, order, cancellation or battle skip cannot advance",()=>{
 let s=api.begin(one);
 assert.equal(api.advance(s,packet("m004")),null);
 assert.equal(api.advance(s,packet("st004","completed",one.replace("01234567","abcdefab"))),null);
 assert.equal(api.advance(s,packet("st004","aborted")),null);
 for(const stage of ["st004","camp005","morning005"])s=api.advance(s,packet(stage));
 assert.equal(api.advance(s,packet("m004","skipped")),null);
 assert.throws(()=>api.read(JSON.stringify({...s,index:4})),/保存/);
});
test("handoff uses isolated runtime and immutable c8ec26 assets",()=>{
 const gitBlob=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 assert.equal(gitBlob(read("../quest-v2-certified-c8ec26/quest-v2.browser.js")),"52321eb7335303e4c12c26705ff33da1233b4c0e");
 assert.equal(gitBlob(read("../quest-v2-certified-c8ec26/stories/S005/story.json")),"6016ba6be7c47e7c51f8c57f6801f17503b1670f");
 const legacy=read("formal-legacy.html").toString(), protectedSave=read("formal-legacy-save.js").toString(), v2=read("../quest-v2-certified-c8ec26/route-host.js").toString();
 assert.match(legacy,/story-saki-departure\.js/);
 assert.match(legacy,/dialogue-voice-controller\.js/);
 assert.match(protectedSave,/quest\.formal-route\.legacy\.v1/);
 assert.doesNotMatch(protectedSave,/eigo-de-quest:save|localStorage/);
 assert.match(v2,/quest\.formal-route\.v2\.v1/);
 assert.doesNotMatch(v2,/LEGACY_KEY|legacySnapshot\(/);
});
