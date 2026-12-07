#!/usr/bin/env node
"use strict";
// Deterministic independent Version Manager gate. No network access and no writes.
// Usage: node tools/version-manager/check-certified.cjs [--json]
const fs = require("node:fs");
const cp = require("node:child_process");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const registry = JSON.parse(fs.readFileSync(path.join(root, "docs/version-manager/VERSION_REGISTRY.json"), "utf8"));
function git(...args) {
  try { return cp.execFileSync("git", args, {cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim(); }
  catch(e) { throw new Error("git "+args.join(" ")+": "+String(e.stderr||e.message).trim().slice(0,250)); }
}
const certified = registry.certified.common_v2.commit;
const head = git("rev-parse","HEAD");
const records = [];
let fail = false;
for (const [file, expected] of Object.entries(registry.protected_blobs)) {
  let actual, certifiedBlob;
  try { actual = git("rev-parse", "HEAD:"+file); }
  catch { actual = "MISSING"; }
  try { certifiedBlob = git("rev-parse", certified+":"+file); }
  catch { certifiedBlob = "MISSING"; }
  const pass = actual === expected && certifiedBlob === expected;
  if(!pass)fail=true;
  records.push({file,expected_blob:expected,observed_blob:actual,certified_blob:certifiedBlob,decision:pass?"PASS":"BLOCK"});
}
const result = {schema_version:1,source_commit:certified,candidate_commit:head,status:fail?"BLOCK":"PASS_CERTIFIED_BYTES_ONLY",protected_files:records,story_and_qa_status:"NOT_ASSESSED"};
if(process.argv.includes("--json")) process.stdout.write(JSON.stringify(result,null,2)+"\n");
else {
  for(const x of records)console.log((x.decision==="PASS"?"PASS ":"BLOCK")+" "+x.file+" expected="+x.expected_blob+" actual="+x.observed_blob);
  console.log("Version Manager: "+result.status+"; story/QA status not assessed");
}
process.exitCode=fail?1:0;
