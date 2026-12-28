// Save windows start in the folder used last (src/save-files.ts).
const test: typeof import('node:test')=require('node:test'),assert: typeof import('node:assert/strict')=require('node:assert/strict'),fs: typeof import('node:fs')=require('node:fs'),os: typeof import('node:os')=require('node:os'),path: typeof import('node:path')=require('node:path');
const {SaveFiles}: typeof import('../src/save-files.ts')=require('../src/save-files.ts');
function setUp(t: import('node:test').TestContext){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'telemetry-save-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const dir=(name: string)=>{const d=path.join(root,name);fs.mkdirSync(d);return d;},profile=dir('profile'),downloads=dir('downloads'),setups=dir('setups');
 const asked: import('electron').SaveDialogOptions[]=[],answers: string[]=[];let open=0,most=0;
 const start=()=>new SaveFiles({profile,downloads,ask:async o=>{asked.push(o);most=Math.max(most,++open);await new Promise(r=>setTimeout(r,5));open--;const filePath=answers.shift()??'';return {canceled:!filePath,filePath};}});
 return {profile,downloads,setups,asked,answers,start,most:()=>most,paths:()=>asked.map(o=>o.defaultPath)};
}
const put=(text: string)=>(file: string)=>fs.writeFileSync(file,text);
test('the first save starts in Downloads, the next in the folder used last, also after a restart',async t=>{
 const s=setUp(t),a=s.start();s.answers.push(path.join(s.setups,'mine.json'),path.join(s.setups,'sheet.html'));
 assert.equal(await a.save('setup.json',put('one')),path.join(s.setups,'mine.json'));await a.save('sheet.html',put('two'));await s.start().save('backup.json',put(''),{title:'Back up'});
 assert.deepEqual(s.paths(),[path.join(s.downloads,'setup.json'),path.join(s.setups,'sheet.html'),path.join(s.setups,'backup.json')]);
 assert.equal(fs.readFileSync(path.join(s.setups,'mine.json'),'utf8'),'one');assert.equal(s.asked[2].title,'Back up');
});
test('files exported together are asked for one at a time, each in the folder of the one before',async t=>{
 const s=setUp(t),a=s.start();s.answers.push(path.join(s.setups,'a.json'),path.join(s.setups,'b.json'));
 await Promise.all([a.save('a.json',put('')),a.save('b.json',put(''))]);assert.equal(s.most(),1);assert.equal(s.paths()[1],path.join(s.setups,'b.json'));
});
test('cancelling, or a save that fails, keeps the folder; the next file is still asked for',async t=>{
 const s=setUp(t),a=s.start();assert.equal(await a.save('a.json',()=>assert.fail('nothing to write')),null);assert.equal(fs.existsSync(a.file),false);
 s.answers.push(path.join(s.setups,'missing','a.json'),path.join(s.setups,'b.json'));
 const [first,second]=await Promise.allSettled([a.save('a.json',put('')),a.save('b.json',put(''))]);assert.equal(first.status,'rejected');assert.equal(second.status,'fulfilled');
 assert.equal(s.paths()[2],path.join(s.downloads,'b.json'));assert.equal(a.folder(),s.setups);
});
test('a folder that is gone, or a damaged file, falls back to Downloads',t=>{
 const s=setUp(t);s.start().remember(s.setups);assert.equal(s.start().folder(),s.setups);fs.rmdirSync(s.setups);assert.equal(s.start().folder(),s.downloads);
 for(const text of ['{','null','{"folder":5}','{"folder":"setups"}']){fs.writeFileSync(path.join(s.profile,'save-folder.json'),text);assert.equal(s.start().folder(),s.downloads);}
});
