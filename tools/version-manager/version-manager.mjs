#!/usr/bin/env node
// Eigo DE Quest version register / conservative Git change gate.
// No external packages, no changes to game runtime, no write commands.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const registryPath = path.join(root, 'tools/version-manager/versions.json');
const git = (...args) => execFileSync('git', args, {cwd: root, encoding:'utf8', stdio:['ignore','pipe','pipe']}).trim();
const fail = (msg) => { console.error('BLOCKED:',msg); process.exitCode=1; };
const sha = (s) => /^[a-f0-9]{40}$/.test(s);
const protectedPath = (p) => !p.startsWith('tools/version-manager/') && !p.startsWith('docs/version-manager/');
const statusNames = new Set(['PASS','HOLD','FAIL','UNVERIFIED','NOT_APPLICABLE']);
function readRegistry() {
  const reg=JSON.parse(fs.readFileSync(registryPath,'utf8'));
  if (reg.schemaVersion!==1 || reg.policy!=='FAIL_CLOSED' || reg.productionBranch!=='s005-fixed-195-stage-clean-test') throw Error('invalid registry policy');
  if (!Array.isArray(reg.versions) || !reg.versions.length) throw Error('empty registry');
  const ids=new Set(),shas=new Set();
  for(const v of reg.versions){
    if(typeof v.id!=='string'||ids.has(v.id)||!sha(v.sha)||shas.has(v.sha)||!statusNames.has(v.qa)||typeof v.director!=='string')throw Error('invalid version entry: '+v.id);
    ids.add(v.id);shas.add(v.sha);
    if(v.kind==='candidate' && (v.qa==='PASS'||v.director==='APPROVED')) throw Error('candidate cannot self-certify');
  }
  return reg;
}
function changedFiles(base,head) {
  // Triple-dot uses merge-base: reject unknown refs instead of guessing.
  git('rev-parse','--verify',base+'^{commit}');
  git('rev-parse','--verify',head+'^{commit}');
  const out=git('diff','--name-status','--find-renames',base+'...'+head);
  return out ? out.split('\n').map(line=>{const parts=line.split('\t');return {status:parts[0], paths:parts.slice(1)};}) : [];
}
export function check(base,head) {
  const reg=readRegistry();
  const changes=changedFiles(base,head);
  console.log('BASE',base,'HEAD',head,'changed',changes.length);
  if(changes.some(x=>x.paths.includes('tools/version-manager/versions.json')))
    return fail('version registry changed: independent approval and separate review required');
  const forbidden=changes.flatMap(x=>x.paths).filter(protectedPath);
  if(forbidden.length){
    forbidden.forEach(x=>console.error('PROTECTED',x));
    return fail('changes outside Version Manager scope; route to independent QA + Director review');
  }
  console.log('PASS: manager-only diff. This is NOT a Production release authorization.');
}
function status() {
  const reg=readRegistry();
  console.log('Production branch:',reg.productionBranch,'(read-only)');
  for(const v of reg.versions)console.log([v.id,v.sha,v.kind,'QA='+v.qa,'Director='+v.director,v.pr?'PR #'+v.pr:''].filter(Boolean).join(' | '));
  console.log('No version is automatically promoted by this tool.');
}
function verify() {
  const reg=readRegistry(); console.log('Registry schema PASS, entries:',reg.versions.length);
  for (const v of reg.versions) {
    try { git('cat-file','-e',v.sha+'^{commit}'); console.log('LOCAL',v.id,'present'); }
    catch { console.log('LOCAL',v.id,'not fetched (not a certification failure)'); }
  }
}
try {
  const [command,...args]=process.argv.slice(2);
  if(command==='status' && !args.length)status();
  else if(command==='verify' && !args.length)verify();
  else if(command==='check' && args.length===2)check(args[0],args[1]);
  else { console.error('Usage: node tools/version-manager/version-manager.mjs status|verify|check <base> <head>'); process.exitCode=2; }
} catch(e){fail(e.message);}
