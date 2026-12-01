const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('QA61-01 current addendum explicitly overrides historical108px Communication Support',()=>{
const text=fs.readFileSync(path.resolve(__dirname,'../../docs/COMMON_ENGINE_V2_UI_SPEC_V1_LOCK.md'),'utf8'),current=text.split('<!-- CURRENT_UI_LOCK_END -->')[0];
for(const token of ['supersedes','Support0): 108px / two rows','Support1/2/3 and recognition feedback: 140px / three rows','at least one English word','1→2→3→3','no 「成功しました」','Historical'])if(token!=='Historical')assert(current.includes(token),token);
assert(text.includes('Historical V1 approval record'));assert(!current.includes('Support 1, 2, or 3 does **not**'));});
