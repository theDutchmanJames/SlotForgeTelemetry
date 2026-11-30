import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
// Plain files for the setup library, the active setup and the workbench draft, in Telemetry's profile.
// The renderer keeps all library rules; this only stores text, atomically, so it can be backed up and copied.

const FILES={library:'setups-library-v1.json',active:'setups-active-v1.txt',workspace:'workbench-draft-v1.json',runnotes:'run-notes-v1.json'};
// The keys of FILES; callers pass a renderer-supplied string, which file() checks with Object.hasOwn.
type DataKey=keyof typeof FILES;
const MAX_BYTES=4*1024*1024;
// Windows: antivirus or the search indexer can hold a file for a moment (EPERM, EBUSY, EACCES). Try the rename again
// a few times, briefly, before reporting the save as failed.
const retry={ms:25};// Tests set ms to 0.
function renameRetry(from: string,to: string,tries=6){
 for(let i=0;;i++){try{fs.renameSync(from,to);return;}catch(e){if(i>=tries-1||!['EPERM','EBUSY','EACCES'].includes((e as NodeJS.ErrnoException).code as string))throw e;const until=Date.now()+retry.ms*(i+1);while(Date.now()<until){/* short wait */}}}
}
function writeTemp(file: string,text: string){
 fs.mkdirSync(path.dirname(file),{recursive:true});const temp=file+'.'+crypto.randomUUID()+'.tmp';let fd: number|undefined;
 try{fd=fs.openSync(temp,'wx');fs.writeFileSync(fd,text);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;return temp;}
 catch(e){if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(temp);}catch{}throw e;}
}
function atomicWrite(file: string,text: string){
 const temp=writeTemp(file,text);
 try{renameRetry(temp,file);}catch(e){try{fs.unlinkSync(temp);}catch{}throw e;}
}
// A save that was cut off (power loss, Telemetry killed) can leave its temporary file behind; the real file is
// untouched. Remove those leftovers at start, in the profile and its direct folders (backups, car photos).
const TEMP=/\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.tmp$/;
function sweepTemps(dir: string){
 let removed=0;const visit=(folder: string,depth: number)=>{let list:fs.Dirent[]=[];try{list=fs.readdirSync(folder,{withFileTypes:true});}catch{return;}
  for(const e of list){const p=path.join(folder,e.name);if(e.isDirectory()){if(depth<1)visit(p,depth+1);}else if(e.isFile()&&TEMP.test(e.name))try{fs.unlinkSync(p);removed++;}catch{/* Held by something else: next start. */}}};
 visit(dir,0);return removed;
}
class DataFiles{
 declare profile:string;
 constructor(profile: string){this.profile=profile;}
 file(key: DataKey){if(!Object.hasOwn(FILES,key))throw Error('Unknown data file.');return path.join(this.profile,FILES[key]);}
 get(key: DataKey){const file=this.file(key);try{if(fs.statSync(file).size>MAX_BYTES)throw Error('Data file too large.');return fs.readFileSync(file,'utf8');}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}}
 set(key: DataKey,text: string){if(typeof text!=='string'||Buffer.byteLength(text)>MAX_BYTES)throw Error('Could not save: the data exceeds 4 MiB.');try{atomicWrite(this.file(key),text);}catch(e){throw Error('Could not save to this computer. Nothing was changed. '+(e as Error).message);}return true;}
 remove(key: DataKey){fs.rmSync(this.file(key),{force:true});return true;}
}
// A restore writes its files through io.writeTemp, so a test can make one write fail (an ES module's exports cannot be
// replaced from outside).
const io={writeTemp};
export { DataFiles, FILES, atomicWrite, writeTemp, renameRetry, sweepTemps, retry, io, MAX_BYTES };
