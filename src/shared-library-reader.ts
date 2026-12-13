import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { atomicWrite } from './data-files.ts';
// "Shared library on this computer": reads the SQLite library that SlotForge Timing and Paddock share, through
// their own engine (vendor/slotforge-library, the same artifact Timing ships). Telemetry only reads.
// It never creates a library: the engine would register a new, empty one when none exists, so the
// registration is checked here first and the engine is opened only for an existing library.
// Only the races SlotForge Timing recorded are read (library 1.2.1's application filter): Telemetry's analysis is built
// on lanes, and SlotForge Grid's digital races use the lane number for the car's slot.
// The engine answers history reads with Paddock's shared-history responses; get() turns the routes
// that paddock-local.ts asks for into those reads, so every answer passes the same checks as over HTTP.

const ID=/^[A-Za-z0-9_-]{1,100}$/,RECORDED_BY='SlotForge Timing';
/** The engine methods Telemetry may call. Everything else the engine offers writes or is not needed. */
const READS=['status','historyRead','close'] as const;
type Read=typeof READS[number];
// The handle the engine returns; only the reads above are kept (engine answers: any, checked by the callers).
type Handle={[K in Read]:(input?: unknown)=>Promise<any>};
interface Engine{open(options: {application:string;installationId:string;sharedRoot?:string}): Promise<Record<string,unknown>>;version:string;}
interface Registration{databaseId:string;file:string;}

/** Where Timing and Paddock register the shared library (the engine's own rule, shared-library-location.cjs). */
function libraryRoot(platform=process.platform,env=process.env,home=os.homedir()){
 if(platform==='win32'){if(!env.LOCALAPPDATA)throw Error('Local application data is unavailable.');return path.join(env.LOCALAPPDATA,'SlotForge','shared-library','v1');}
 if(platform==='darwin')return path.join(home,'Library','Application Support','SlotForge','shared-library','v1');
 return path.join(env.XDG_DATA_HOME||path.join(home,'.local','share'),'slotforge','shared-library','v1');
}
const fault=(message: string,code: string)=>Object.assign(Error(message),{code});
const NONE='No shared library on this computer yet. Open SlotForge Timing or Paddock once, then try again.';
/** The registration, or an error saying why there is no library to read. Never creates anything. */
function registration(root: string): Registration{
 const file=path.join(root,'library.json');
 if(!fs.existsSync(file))throw fault(NONE,'LIBRARY_NONE');
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>16384)throw fault('The shared library registration is not valid. Open Timing or Paddock to repair it.','LIBRARY_REGISTRATION');
 let v;try{v=JSON.parse(fs.readFileSync(file,'utf8'));}catch{throw fault('The shared library registration is not valid. Open Timing or Paddock to repair it.','LIBRARY_REGISTRATION');}
 if(v?.version!==1||typeof v.databaseId!=='string'||!ID.test(v.databaseId)||typeof v.file!=='string'||!path.isAbsolute(v.file))throw fault('This shared library is newer than Telemetry understands. Update Telemetry.','LIBRARY_REGISTRATION');
 if(!fs.existsSync(v.file))throw fault('The shared library file is missing. Timing or Paddock can restore it; Telemetry has not changed anything.','LIBRARY_MISSING');
 return {databaseId:v.databaseId,file:v.file};
}
/** The engine's error codes in plain words; anything else keeps the engine's own message. */
const MESSAGES: Record<string,string>={
 LIBRARY_MISSING:'The shared library file is missing. Timing or Paddock can restore it; Telemetry has not changed anything.',
 LIBRARY_MOVED:'The shared library was moved to another folder. Connect again to read it from there.',
 LIBRARY_BUSY:'Timing or Paddock is preparing the shared library. Try again in a moment.',
 LIBRARY_FORMAT:'The registered file is not a shared library Telemetry can read.',
 DATABASE_MISMATCH:'The shared library was replaced by another collection. Connect again to read the new one.',
 LIBRARY_CLOSED:'The shared library was closed. Connect again.',
 WORKER_BUSY:'The shared library is busy. Try again in a moment.'
};
function plain(e: any){// e: an engine error (any: a caught value; its code and message are read)
 const code=typeof e?.code==='string'?e.code:'';
 if(MESSAGES[code])return Object.assign(Error(MESSAGES[code]),{code});
 if(/version|newer|upgrade/i.test(String(e?.message))&&/LIBRARY|SCHEMA|VERSION/.test(code))return Object.assign(Error('This shared library is newer than Telemetry understands. Update Telemetry.'),{code});
 const err=Object.assign(Error(String(e?.message||'The shared library could not be read.').slice(0,500)),{code,apiCode:code});
 // The same codes paddock-local.ts retries over HTTP: something changed while reading.
 if(['SNAPSHOT_CHANGED','RESULT_CHANGED','SESSION_WITHDRAWN'].includes(code))Object.assign(err,{retry:true});
 return err;
}

class SharedLibraryReader{
 declare root: string;declare idFile: string;declare engineFile: string;declare handle: Handle|null;declare databaseId: string;declare opening: Promise<Handle>|null;declare applications: boolean;
 /**
  * @param profile Telemetry's profile folder (keeps this installation's ID).
  * @param options root: the registration folder (tests only); engineFile: the engine's entry (tests only).*/
 constructor(profile: string,{root,engineFile}: {root?: string; engineFile?: string}={}){
  this.root=root||libraryRoot();this.idFile=path.join(profile,'shared-library-v1.json');
  this.engineFile=engineFile||path.join(import.meta.dirname,'..','vendor','slotforge-library','index.cjs');
  this.handle=null;this.databaseId='';this.opening=null;this.applications=false;
 }
 /** Whether a library is registered on this computer (no engine needed). */
 available(){try{return {available:true,databaseId:registration(this.root).databaseId};}catch(e){return {available:false,reason:(e as Error).message};}}
 // A persistent ID for this installation, as the engine asks; Telemetry never writes, so it is never an editor.
 installationId(){
  try{const v=JSON.parse(fs.readFileSync(this.idFile,'utf8'));if(v?.version===1&&/^[\w-]{1,100}$/.test(v.installationId))return v.installationId as string;}catch{/* First use. */}
  const id='telemetry-'+crypto.randomUUID();atomicWrite(this.idFile,JSON.stringify({version:1,installationId:id}));return id;
 }
 async open(): Promise<Handle>{
  if(this.handle)return this.handle;if(this.opening)return this.opening;
  this.opening=(async()=>{
   const reg=registration(this.root);// throws before the engine could create anything
   const engine=createRequire(this.engineFile)(this.engineFile) as Engine;
   let raw;try{raw=await engine.open({application:'SlotForge Telemetry',installationId:this.installationId(),sharedRoot:this.root});}catch(e){throw plain(e);}
   const handle=Object.fromEntries(READS.map(name=>[name,(input?: unknown)=>(raw[name] as (i?: unknown)=>Promise<unknown>)(input)])) as Handle;
   let status;try{status=await handle.status();}catch(e){await handle.close().catch(()=>{});throw plain(e);}
   if(status?.databaseId!==reg.databaseId||!ID.test(status.databaseId)){await handle.close().catch(()=>{});throw plain({code:'DATABASE_MISMATCH'});}
   // Library 1.2.1 or later knows which app recorded each race (capabilities.applications; engineVersion stays 1.0.0).
   this.handle=handle;this.databaseId=status.databaseId;this.applications=status.capabilities?.applications===1;return handle;
  })();
  try{return await this.opening;}finally{this.opening=null;}
 }
 async close(){const h=this.handle;this.handle=null;this.databaseId='';if(h)await h.close().catch(()=>{});}
 /** A history read; an engine error becomes a plain one, and a closed handle is reopened once. */
 async read(input: Record<string,unknown>){
  for(let attempt=0;;attempt++){
   const h=await this.open();
   try{return await h.historyRead(input);}
   catch(e){if(attempt===0&&['LIBRARY_CLOSED','WRITE_UNCERTAIN'].includes((e as {code?:string}).code||'')){this.handle=null;continue;}throw plain(e);}
  }
 }
 /** Paddock's shared-history routes (as paddock-local.ts asks for them), answered by the engine. */
 async get(route: string){
  const url=new URL(route,'http://shared.local'),q=url.searchParams,parts=url.pathname.split('/').filter(Boolean);
  if(parts.slice(0,2).join('/')!=='v1/shared-history')throw Error('The shared library cannot answer '+url.pathname+'.');
  // The listing (and the status taken from it) holds Timing's races only; its cursor is the library's, so a change is still seen.
  const only=()=>this.applications?{application:RECORDED_BY}:{};
  const rest=parts.slice(2),num=(k: string)=>q.has(k)?Number(q.get(k)):undefined,str=(k: string)=>q.get(k)??undefined;
  // Status: the listing's own cursor and identities (the engine has no separate status route).
  if(rest.length===1&&rest[0]==='status'){await this.open();const r=await this.read({kind:'sessions',limit:1,...only()});return {version:r?.version,databaseId:r?.databaseId,recoveryId:r?.recoveryId,cursor:r?.cursor};}
  if(rest.length===1&&rest[0]==='sessions'){await this.open();return this.read({kind:'sessions',state:str('state'),limit:num('limit'),page:str('page'),...only()});}
  if(rest.length===3&&rest[0]==='sessions')return this.read({kind:'detail',sourceId:rest[1],sessionId:rest[2]});
  if(rest.length===5&&rest[0]==='sessions'&&rest[3]==='laps')return this.read({kind:'laps',sourceId:rest[1],sessionId:rest[2],participantId:rest[4],token:str('token'),offset:num('offset')});
  throw Error('The shared library cannot answer '+url.pathname+'.');
 }
}
export { SharedLibraryReader, libraryRoot, registration, READS };
