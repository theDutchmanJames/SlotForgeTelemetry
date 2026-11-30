import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validatePayload } from './paddock-validation.ts';
import * as schema from './paddock-schema.ts';
import { atomicWrite } from './data-files.ts';

/** A Timing session as Paddock stores it. validatePayload checks it against paddock-schema.ts (active or withdrawal), which has the full shape; only the envelope is spelled out here. */
interface PaddockPayload{integrationVersion:1;databaseId:string;source:{id:string;name:string;application:'SlotForge Timing'};sessionId:string;revision:number;state:'active'|'withdrawn';[field:string]:unknown}
/** Paddock's receipt for a stored session (paddock-schema.ts: $defs.receipt). */
interface PaddockReceipt{ok:true;integrationVersion:1;databaseId:string;sourceId:string;sessionId:string;revision:number;state:'active'|'withdrawn';contentHash:string;receivedAt:string;duplicate:boolean;warnings:{code:'CAR_ARCHIVED'|'SESSION_REQUIRES_CORRECTION';carId:string}[];summaries:{participantId:string;carId:string|null;included:boolean;statistics:Record<string,number|boolean|null>}[]}
/** One downloaded session. resultHash is present when Paddock sends one (always with snapshots). */
interface PaddockResult{payload:PaddockPayload;receipt:PaddockReceipt;resultHash?:string}
/** One Paddock collection in the cache, as of its last import. */
interface PaddockHost{id:string;name:string;revision:number;snapshot?:string;syncedAt:string;results:PaddockResult[]}
/** paddock-results-v1.json: the race results imported over the network (checked by checkCache). */
interface PaddockCache{version:1;hosts:PaddockHost[]}
/** One entry of Paddock's result index (/v1/telemetry/results). */
interface PaddockManifest{sourceId:string;sessionId:string;revision:number;state:'active'|'withdrawn';contentHash:string;resultHash?:string;receivedAt?:string}
/** paddock-connection-v1.json without its version and savedAt: the collection and address used last. */
interface RememberedPaddock{id:string;name:string;address:string}
/** The open connection. changes, snapshots and status say which optional Paddock routes the host offers; token is the change token of the last import. */
interface PaddockConnection extends RememberedPaddock{password:string;changes:boolean;snapshots:boolean;status:boolean;token:string|null}
const MAX_BYTES=9*1024*1024,MAX_CACHE=200*1024*1024,MAX_SESSIONS=10000;
const id=(x: unknown)=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
const int=(x: any /* a value under test: compared as a number once isSafeInteger passes */)=>Number.isSafeInteger(x)&&x>=0;
const digest=(x: unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function changed(message='Paddock results changed during transfer. Refresh again.'){const e=Error(message);e.apiCode='SNAPSHOT_CHANGED';return e;}
function canonical(v: unknown): string{return Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical((v as Record<string,unknown>)[k] /* v is a non-array object here */)).join(',')+'}':JSON.stringify(v);}
const hash=(v: unknown)=>crypto.createHash('sha256').update(canonical(v)).digest('hex');
function address(value: unknown){
 if(typeof value!=='string'||value.length>256)throw Error('Enter a local IPv4 address and port.');
 let u;try{u=new URL(value.includes('://')?value:'http://'+value);}catch{throw Error('Enter a local address such as 192.168.1.42:48210.');}
 const ip=u.hostname==='localhost'?'127.0.0.1':u.hostname,a=ip.split('.').map(Number);
 if(u.protocol!=='http:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||a.length!==4||a.some(n=>!Number.isInteger(n)||n<0||n>255)||!(a[0]===10||a[0]===127||a[0]===192&&a[1]===168||a[0]===172&&a[1]>=16&&a[1]<=31))throw Error('Use a local HTTP IPv4 address and port, without a path.');
 u.hostname=ip;return u.origin;
}
// result is a Paddock response (any: unvalidated JSON, checked here).
function verify(result: any,manifest: PaddockManifest,databaseId: string,revision: number|null,snapshot: string|null=null): PaddockResult{
 if(result?.version!==1||result.databaseId!==databaseId||!int(result.databaseRevision)||(snapshot?result.snapshot!==snapshot:result.databaseRevision!==revision))throw changed();
 const p=result.payload,r=result.receipt;
 validatePayload(p,{stored:true});schema.validate(r,schema.schema.$defs.receipt);
 if(p.state==='active')for(const entry of p.participants)if(entry.configuration&&(entry.configuration.databaseId!==databaseId||entry.configuration.carId!==entry.carId))throw Error('The raced configuration belongs to another car or collection.');
 if(p.databaseId!==databaseId||p.source.id!==manifest.sourceId||p.sessionId!==manifest.sessionId||p.revision!==manifest.revision||p.state!==manifest.state||hash(p)!==manifest.contentHash||r.databaseId!==databaseId||r.sourceId!==p.source.id||r.sessionId!==p.sessionId||r.contentHash!==manifest.contentHash||r.revision!==p.revision||r.state!==p.state)throw Error('The downloaded result does not match its Paddock identity or revision.');
 if(manifest.receivedAt!==undefined&&manifest.receivedAt!==r.receivedAt)throw changed('Paddock receipt changed during transfer.');
 return {payload:p,receipt:r,...(manifest.resultHash?{resultHash:manifest.resultHash}:{})};
}
// data is parsed JSON from the cache file or a backup (any: unvalidated, checked here).
function checkCache(data: any): PaddockCache{
 if(data?.version!==1||!Array.isArray(data.hosts)||data.hosts.length>50)throw Error('Invalid race-result cache.');
 const hostIds=new Set();let total=0;
 for(const h of data.hosts){
  if(!id(h.id)||hostIds.has(h.id)||typeof h.name!=='string'||h.name.length>200||!int(h.revision)||!Number.isFinite(Date.parse(h.syncedAt))||!Array.isArray(h.results))throw Error('Invalid saved Paddock collection.');hostIds.add(h.id);
  if(h.snapshot!==undefined&&!digest(h.snapshot))throw Error('Invalid saved snapshot.');
  const keys=new Set();for(const r of h.results){if(++total>MAX_SESSIONS)throw Error('Result library exceeds 10,000 sessions.');const p=r.payload,receipt=r.receipt;const key=JSON.stringify([p?.source?.id,p?.sessionId]);if(keys.has(key))throw Error('Duplicate saved result.');if(r.resultHash!==undefined&&!digest(r.resultHash))throw Error('Invalid saved result hash.');keys.add(key);verify({version:1,databaseId:h.id,databaseRevision:h.revision,payload:p,receipt},{sourceId:p?.source?.id,sessionId:p?.sessionId,revision:p?.revision,state:p?.state,contentHash:receipt?.contentHash},h.id,h.revision);}
 }
 return data;
}
// Network failures from fetch() are opaque ("fetch failed"); explain the usual causes instead.
const UNREACHABLE: Record<string,string>={ECONNREFUSED:'Paddock is not accepting connections at that address. Check that Dealership Mode is on in Paddock (Connections → Dealership Mode). Paddock picks a new port each time it starts: use Find Paddock again after restarting it.',
 EHOSTUNREACH:'That computer cannot be reached. Check that it is switched on and on the same network.',ENETUNREACH:'This computer is not connected to a network that can reach Paddock.',
 ETIMEDOUT:'Paddock did not answer in time. Check the address and that both computers are on the same network; a firewall may be blocking Paddock.',ECONNRESET:'The connection to Paddock was interrupted. Try again.',UND_ERR_SOCKET:'The connection to Paddock was interrupted. Try again.'};
// e: what fetch() threw (any: a caught value; its name, cause and code are read if present).
function networkError(e: any){
 if(e?.name==='AbortError'||e?.name==='TimeoutError')return e;
 const code=e?.cause?.code||e?.code;
 return Error(UNREACHABLE[code]||'Could not reach Paddock at that address'+(code?' ('+code+')':'')+'. Check the address and that Dealership Mode is on in Paddock.');
}
// Remembers which collection and address were used last. Never stores the password.
function readRemembered(file: string): RememberedPaddock|null{
 try{const v=JSON.parse(fs.readFileSync(file,'utf8'));if(v?.version===1&&id(v.id)&&typeof v.name==='string'&&v.name.length<=200){address(v.address);return {id:v.id,name:v.name,address:v.address};}}catch{/* Missing or invalid: nothing remembered. */}
 return null;
}
class PaddockClient{
 declare file: string;declare rememberFile: string;declare timeout: number;declare transferTimeout: number;declare connection: PaddockConnection|null;declare busy: boolean;declare cooldowns: Map<string,number>;declare data: PaddockCache;declare loadError: string;declare generation: number;declare abort: AbortController;declare remembered: RememberedPaddock|null;
 // Unset until the first watch().
 declare watching?: boolean;
 constructor(file: string,{requestTimeout=15000,transferTimeout=180000}: {requestTimeout?: number; transferTimeout?: number}={}){this.file=file;this.rememberFile=path.join(path.dirname(file),'paddock-connection-v1.json');this.timeout=requestTimeout;this.transferTimeout=transferTimeout;this.connection=null;this.busy=false;this.cooldowns=new Map();this.data={version:1,hosts:[]};this.loadError='';this.generation=0;this.abort=new AbortController();
  try{if(fs.existsSync(file)){if(fs.statSync(file).size>MAX_CACHE)throw Error('Cache exceeds 200 MiB.');this.data=checkCache(JSON.parse(fs.readFileSync(file,'utf8')));}}catch{this.loadError='The saved race-result cache is unreadable. It has been preserved. Use Settings → Paddock → Rebuild cache to archive it before downloading again.';}
  this.remembered=readRemembered(this.rememberFile);
 }
 view(){return {data:this.data,error:this.loadError,remembered:this.remembered,connection:this.connection?{id:this.connection.id,name:this.connection.name,address:this.connection.address,notifications:!!this.connection.changes,readyToWatch:!!this.connection.token}:null};}
 remember(c: RememberedPaddock){
  const value={version:1,id:c.id,name:c.name,address:c.address,savedAt:new Date().toISOString()};
  try{atomicWrite(this.rememberFile,JSON.stringify(value));this.remembered={id:c.id,name:c.name,address:c.address};}catch{/* Convenience only; connecting still works. */}
 }
 forget(){try{fs.rmSync(this.rememberFile,{force:true});}catch{/* Nothing to remove. */}this.remembered=null;return this.view();}
 // Resolves to Paddock's JSON (any: unvalidated; every caller checks the shape it expects).
 async request(base: string,password: string,route: string,expected: string|null,signal: AbortSignal,timeout=this.timeout): Promise<any>{
  const host=new URL(base).hostname,remaining=(this.cooldowns.get(host)||0)-Date.now();if(remaining>0)throw Error('Too many attempts. Retry in '+Math.ceil(remaining/1000)+' seconds.');
  let response;try{response=await fetch(base+route,{method:'GET',headers:{Authorization:'Bearer '+password,...(expected?{'X-SlotForge-Database':expected}:{})},redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(timeout)])});}catch(e){throw networkError(e);}
  // Rate limits on sign-in lock this host for a while; a full notification queue (STREAM_LIMIT) must not.
  const cooldown=()=>{const seconds=Number(response.headers.get('retry-after'));this.cooldowns.set(host,Date.now()+Math.max(60,Number.isFinite(seconds)?Math.min(seconds,3600):60)*1000);};
  if(Number(response.headers.get('content-length'))>MAX_BYTES){if(response.status===429)cooldown();await response.body?.cancel();throw Error('Paddock response exceeds the size limit.');}
  if(!response.body){if(response.status===429)cooldown();throw Error('Paddock returned an empty response.');}
  const reader=response.body.getReader(),chunks: Buffer[]=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BYTES){await reader.cancel();throw Error('Paddock response exceeds the size limit.');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
  let result: any;try{result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}catch{if(response.status===429)cooldown();throw Error('Paddock returned invalid JSON.');}
  if(response.status===429&&result?.code!=='STREAM_LIMIT')cooldown();
  if(!response.ok){const e=Error(typeof result?.error==='string'?result.error.slice(0,500):'Paddock request failed ('+response.status+').');e.httpStatus=response.status;e.apiCode=result?.code;if(expected&&(response.status===401||response.status===403||e.apiCode==='DATABASE_MISMATCH'))this.disconnect();throw e;}return result;
 }
 async exclusive<T>(task: ()=>Promise<T>): Promise<T>{if(this.busy)throw Error('Wait for the current Paddock operation to finish.');this.busy=true;try{return await task();}finally{this.busy=false;}}
 // input comes from the page over IPC (unknown: checked here).
 async connect(input: {address?: unknown; password?: unknown; expectedId?: unknown}){return this.exclusive(async()=>{
  const base=address(input?.address),password=input?.password;
  if(typeof password!=='string'||password.length<4||password.length>128||!/^[\x20-\x7e]+$/.test(password)||password!==password.trim())throw Error('Enter the Paddock password exactly, without spaces at either end.');
  this.disconnect();const generation=this.generation;
  const status=await this.request(base,password,'/v1/status',null,this.abort.signal);
  if(generation!==this.generation)throw Error('Connection cancelled.');
  if(status?.protocol!==2||!id(status.id)||!int(status.revision)||typeof status.name!=='string'||!status.name.trim()||status.name.length>200)throw Error('This is not a supported Paddock host.');
  if(status.capabilities?.telemetry?.version!==1)throw Error('This Paddock version does not support lap-result downloads. Update Paddock to a build with Telemetry results support, then restart hosting.');
  if(status.permissions?.timingResults!==true)throw Error('This password can only browse the catalogue. Use the Dealership password from Paddock (Connections → Dealership Mode).');
  if(input.expectedId&&input.expectedId!==status.id)throw Error('A different Paddock collection is at this address. Choose its host explicitly.');
  this.connection={id:status.id,name:status.name,address:base,password,changes:status.capabilities.telemetry.changes==='/v1/telemetry/changes',snapshots:status.capabilities.telemetry.snapshot===true,status:status.capabilities.telemetry.status==='/v1/telemetry/status',token:null};this.remember(this.connection);return this.view();
 });}
 disconnect(){this.abort.abort();this.abort=new AbortController();this.generation++;this.connection=null;return this.view();}
 async sync(){return this.exclusive(async()=>{
  const connection=this.connection;
  for(let attempt=0;;attempt++)try{return await this.syncOnce();}catch(e){
   if((e as Error).apiCode!=='SNAPSHOT_CHANGED'||attempt>=2||!connection||this.connection!==connection)throw e;
   await new Promise(resolve=>setTimeout(resolve,100*(attempt+1)));
  }
 });}
 async syncOnce(){
  if(this.loadError)throw Error(this.loadError);if(!this.connection)throw Error('Connect to Paddock first.');
  const c=this.connection,generation=this.generation,signal=AbortSignal.any([this.abort.signal,AbortSignal.timeout(this.transferTimeout)]);
  const get=(route: string)=>this.request(c.address,c.password,route,c.id,signal);
  const manifests: PaddockManifest[]=[],seen=new Set<string>();let offset=0,revision: number|null=null,name=c.name,token: string|null=null,snapshot: string|null=null;
  const pin=()=>snapshot?'snapshot='+snapshot:'revision='+revision;
  do{const page=await get('/v1/telemetry/results?offset='+offset+(revision===null?'':'&'+pin()));
   if(page?.version!==1||page.databaseId!==c.id||!int(page.databaseRevision)||typeof page.name!=='string'||page.name.length>200||!Array.isArray(page.entries)||page.entries.length>100)throw Error('Invalid Paddock result index.');
   if(c.snapshots){if(!digest(page.snapshot))throw Error('Invalid Paddock snapshot.');if(snapshot!==null&&snapshot!==page.snapshot)throw changed();snapshot=page.snapshot;}
   else if(revision!==null&&revision!==page.databaseRevision)throw changed();
   if(c.changes&&(typeof page.changeToken!=='string'||!page.changeToken||page.changeToken.length>256||token!==null&&token!==page.changeToken))throw Error('Invalid or changed Paddock notification token.');
   if(revision!==null&&name!==page.name)throw changed();
   revision=page.databaseRevision;name=page.name;token=page.changeToken??null;
   for(const m of page.entries){const key=JSON.stringify([m.sourceId,m.sessionId]);if(!id(m.sourceId)||!id(m.sessionId)||!Number.isSafeInteger(m.revision)||m.revision<1||m.revision>1000000||!['active','withdrawn'].includes(m.state)||!digest(m.contentHash)||(c.snapshots||m.resultHash!==undefined)&&!digest(m.resultHash)||seen.has(key)||manifests.length>=MAX_SESSIONS)throw Error('Invalid or duplicate Paddock session.');seen.add(key);manifests.push(m);}
   if(page.nextOffset===null)break;if(!int(page.nextOffset)||page.nextOffset<=offset||page.nextOffset!==manifests.length)throw Error('Invalid result pagination.');offset=page.nextOffset;
  }while(true);
  const old=this.data.hosts.find(h=>h.id===c.id),cached=new Map((old?.results||[]).map(r=>[JSON.stringify([r.payload.source.id,r.payload.sessionId]),r]));
  const results: PaddockResult[]=[];let bytes=0,downloaded=0;
  for(const m of manifests){let r=cached.get(JSON.stringify([m.sourceId,m.sessionId]));if(!r||r.receipt.contentHash!==m.contentHash||r.payload.revision!==m.revision||m.resultHash!==undefined&&r.resultHash!==m.resultHash){const response=await get('/v1/telemetry/results/'+m.sourceId+'/'+m.sessionId+'?'+pin());r=verify(response,m,c.id,revision,snapshot);downloaded++;}results.push(r);bytes+=Buffer.byteLength(JSON.stringify(r));if(bytes>MAX_CACHE)throw Error('Result library exceeds 200 MiB.');}
  // Even an unchanged manifest must still belong to the same final snapshot.
  const finalPage=await get(snapshot&&c.status?'/v1/telemetry/status':'/v1/telemetry/results?offset=0&'+pin());
  if(finalPage?.version!==1||finalPage.databaseId!==c.id||!int(finalPage.databaseRevision)||(snapshot?finalPage.snapshot!==snapshot:finalPage.databaseRevision!==revision||c.changes&&finalPage.changeToken!==token))throw changed('Paddock changed before the import completed. Refresh again.');
  if(generation!==this.generation||this.connection!==c)throw Error('Import cancelled.');
  const next: PaddockCache={version:1,hosts:[...this.data.hosts.filter(h=>h.id!==c.id),{id:c.id,name,revision:finalPage.databaseRevision,...(snapshot?{snapshot}:{}),syncedAt:new Date().toISOString(),results}]};
  if(next.hosts.length>50||next.hosts.reduce((n,h)=>n+h.results.length,0)>MAX_SESSIONS)throw Error('Result library capacity reached.');
  this.persist(next);this.data=next;this.connection.name=name;this.connection.token=token;return {...this.view(),downloaded};
 }
 async watch(){
  const c=this.connection;if(!c?.changes||!c.token)return {supported:false};if(this.watching)throw Error('A Paddock change check is already active.');this.watching=true;const token=c.token;
  try{const result=await this.request(c.address,c.password,'/v1/telemetry/changes?since='+encodeURIComponent(token)+'&wait=25',c.id,AbortSignal.any([this.abort.signal,AbortSignal.timeout(35000)]),35000);
   if(this.connection!==c)throw Error('Connection cancelled.');
   if(result?.version!==1||result.databaseId!==c.id||typeof result.changeToken!=='string'||!result.changeToken||result.changeToken.length>256||typeof result.changed!=='boolean'||result.changed!==(result.changeToken!==token))throw Error('Invalid Paddock change notification.');
   return {supported:true,changed:result.changed};
  }finally{this.watching=false;}
 }
 persist(data: PaddockCache){const text=JSON.stringify(data);if(Buffer.byteLength(text)>MAX_CACHE)throw Error('Result library exceeds 200 MiB.');try{atomicWrite(this.file,text);}catch(e){throw Error('Could not save imported results. Existing results are unchanged. '+(e as Error).message);}}
 rebuild(){if(this.busy)throw Error('Wait for the import to finish.');if(!this.loadError)throw Error('The cache is readable; rebuilding is unnecessary.');const backup=this.file+'.unreadable-'+Date.now();if(fs.existsSync(this.file))fs.renameSync(this.file,backup);this.data={version:1,hosts:[]};this.loadError='';return {...this.view(),backup};}
}
export { PaddockClient, address, verify, hash, checkCache };
export type { PaddockCache, PaddockHost, PaddockResult, PaddockPayload, PaddockReceipt, PaddockManifest, PaddockConnection, RememberedPaddock };
