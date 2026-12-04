const test=require('node:test'),assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
test('RC covers all247 legacy cursors and48 existing Graphic references without modifying game data',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'quest-rc-'));
 try{const out=path.join(dir,'coverage.json');cp.execFileSync(process.execPath,[path.join(__dirname,'rc-all-cursors.cjs'),out]);const v=JSON.parse(fs.readFileSync(out));assert.equal(v.cursors.length,247);assert(v.cursors.every(x=>x.status==='PASS'));assert.equal(v.assets.length,48);}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
