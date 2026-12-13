// The shared library engine (vendor/slotforge-library) is SlotForge's own artifact, the same files SlotForge Timing
// ships. Every app that opens the library must ship the same engine version, so Telemetry never edits these files:
//   node scripts/vendor-library.cts <folder>   copies the engine from another app's vendor/slotforge-library and checks it;
//   node scripts/vendor-library.cts            only checks the copy here (npm run check does this too).
const fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path'),crypto: typeof import('node:crypto')=require('node:crypto');
const here=path.join(__dirname,'..','vendor','slotforge-library');
interface Manifest{engineVersion:string;files:{path:string;sha256:string}[]}
/** Problems with the engine in folder: a missing, changed or unexpected file, or no manifest. Empty when it is intact. */
function verify(folder=here): string[]{
 const file=path.join(folder,'MANIFEST.json');if(!fs.existsSync(file))return ['vendor/slotforge-library/MANIFEST.json is missing'];
 const m=JSON.parse(fs.readFileSync(file,'utf8')) as Manifest,problems: string[]=[],listed=new Set(m.files.map(f=>f.path));
 for(const f of m.files){
  const p=path.join(folder,...f.path.split('/'));
  if(!fs.existsSync(p))problems.push('missing '+f.path);
  else if(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')!==f.sha256)problems.push('changed '+f.path);
 }
 const walk=(dir: string,rel=''): string[]=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name),rel+e.name+'/'):[rel+e.name]);
 for(const f of walk(folder))if(f!=='MANIFEST.json'&&!listed.has(f))problems.push('not in the manifest: '+f);
 return problems;
}
function engineVersion(folder=here){return (JSON.parse(fs.readFileSync(path.join(folder,'MANIFEST.json'),'utf8')) as Manifest).engineVersion;}
module.exports={verify,engineVersion};
export type Exports={verify: typeof verify; engineVersion: typeof engineVersion};
if(require.main===module){
 const from=process.argv[2];
 if(from){
  const source=path.resolve(from),problems=verify(source);
  if(problems.length){console.error('The engine in '+source+' does not match its manifest:\n '+problems.join('\n '));process.exit(1);}
  fs.rmSync(here,{recursive:true,force:true});fs.cpSync(source,here,{recursive:true});
 }
 const problems=verify();
 if(problems.length){console.error('vendor/slotforge-library does not match its manifest:\n '+problems.join('\n '));process.exit(1);}
 console.log('Shared library engine '+engineVersion()+': every file matches its manifest.');
}
