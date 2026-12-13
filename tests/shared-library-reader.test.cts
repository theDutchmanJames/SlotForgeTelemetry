// Shared library on this computer: Telemetry reads the SQLite library Timing and Paddock share, through their engine,
// read-only, into the same cache as "Paddock on this computer". The library is built here with the engine itself.
const test: typeof import('node:test')=require('node:test'),assert: typeof import('node:assert/strict')=require('node:assert/strict'),fs: typeof import('node:fs')=require('node:fs'),os: typeof import('node:os')=require('node:os'),path: typeof import('node:path')=require('node:path');
const {LocalHistoryClient}: typeof import('../src/paddock-local.ts')=require('../src/paddock-local.ts'),{SharedLibraryReader,READS,libraryRoot}: typeof import('../src/shared-library-reader.ts')=require('../src/shared-library-reader.ts');
const ENGINE=path.join(__dirname,'../vendor/slotforge-library/index.cjs');
// The engine and Timing's projection are untyped CommonJS (any: their answers are checked by the code under test).
const engine: any=require(ENGINE),projection: any=require('../vendor/slotforge-library/engine/src/timing-legacy/projection/paddock-historical-evidence.js');
const raw=(id: string,times: number[])=>({session:{id,date:'2026-11-05T12:30:00.000Z',sessionType:'practice',setupName:'Practice '+id,trackId:'home',trackName:'Home track'},
 laps:times.map((time,i)=>({id:id+'-lap'+(i+1),carId:'timing-car',driverId:'driver',driverName:'Alex',lapNumber:i+1,lane:2,time}))});
/** A library with one car and the given races, written the way Timing adopts its own history. */
async function library(t: import('node:test').TestContext,races: [string,number[]][]){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'telemetry-library-')),root=path.join(dir,'shared'),profile=path.join(dir,'profile');fs.mkdirSync(profile);
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const timing=await engine.open({application:'SlotForge Timing',installationId:'timing-test',sharedRoot:root});
 const s=await timing.status(),identity={databaseId:s.databaseId,recoveryId:s.recoveryId};
 const car=await timing.adoptCar({...identity,operationId:'car',sourceId:'timing',originalId:'timing-car',rawOriginal:{id:'timing-car'},data:{name:'Club GT'}});
 const add=async(id: string,times: number[])=>{const r=raw(id,times);await timing.adoptSession({...identity,operationId:'session-'+id,sourceId:'timing',originalId:id,sessionId:id,rawOriginal:r,bundle:projection.nativeBundle(r,s.databaseId,{'timing-car':car.carId})});};
 for(const [id,times] of races)await add(id,times);
 t.after(()=>timing.close());
 const reader=new SharedLibraryReader(profile,{root,engineFile:ENGINE});
 const client=new LocalHistoryClient(path.join(profile,'paddock-shared-history-v1.json'),{library:reader,scanner:async()=>[]});t.after(()=>{client.disconnect();return reader.close();});
 // A digital race SlotForge Grid recorded under its own name (library 1.2.1); lane 27 is a car slot, not a lane.
 const addGrid=async(id: string,times: number[])=>{const r=raw(id,times);for(const lap of r.laps)lap.lane=27;await timing.historyWrite({version:1,...identity,operationId:'grid-'+id,sourceId:'grid',sessionId:id,editor:{installationId:'grid',application:'SlotForge Grid',name:'Grid'},reason:'Recorded evidence',action:'create',expected:null,bundle:projection.bundle(r,s.databaseId,{'timing-car':car.carId})});};
 return {dir,root,profile,timing,databaseId:s.databaseId as string,reader,client,add,addGrid};
}

test('reads every race from the shared library into the same cache, without Paddock running',async t=>{
 const l=await library(t,[['race-1',[10200,10100,10300]],['race-2',[9950,9900,10000]]]);
 assert.equal(l.client.status().library.available,true);
 const connected=await l.client.connect({via:'library'});
 assert.deepEqual(connected.connection,{id:l.databaseId,name:'Shared library',via:'library'});
 const r=await l.client.sync();assert.equal(r.downloaded,2);assert.equal(r.lastImport?.sessions,2);
 const [host]=l.client.hosts();assert.equal(host!.id,l.databaseId);assert.equal(host!.results.length,2);
 const laps=host!.results.flatMap((x: any /* a projected result, read for its laps */)=>x.payload.participants.flatMap((p: {laps: {durationMs: number}[]})=>p.laps.map(lap=>lap.durationMs))).sort((a: number,b: number)=>a-b);
 assert.deepEqual(laps,[9900,9950,10000,10100,10200,10300]);
 // Saved like any import: a new client reads the cache offline, and remembers to use the library.
 const again=new LocalHistoryClient(path.join(l.profile,'paddock-shared-history-v1.json'),{library:new SharedLibraryReader(l.profile,{root:l.root,engineFile:ENGINE}),scanner:async()=>[]});
 assert.equal(again.hosts()[0]!.results.length,2);assert.deepEqual(again.status().selected,{databaseId:l.databaseId,name:'Shared library',via:'library'});
 // A race Timing adds later: the next refresh brings only that one.
 await l.add('race-3',[9800,9850]);const next=await l.client.sync();assert.equal(next.downloaded,1);assert.equal(next.lastImport?.sessions,3);
});

test('Telemetry changes nothing in the library',async t=>{
 const l=await library(t,[['race-1',[10200,10100]]]);
 const before=await l.timing.status();
 await l.client.connect({via:'library'});await l.client.sync();await l.client.sync();l.client.disconnect();await l.reader.close();
 const after=await l.timing.status();
 assert.equal(after.revision,before.revision,'no write reached the library');assert.equal(after.changeCursor,before.changeCursor);
 // Only reads are kept from the engine's handle.
 assert.deepEqual([...READS],['status','historyRead','close']);
 const handle=await l.reader.open();assert.deepEqual(Object.keys(handle).sort(),['close','historyRead','status']);
});

test('without a registered library nothing is created, and the reason is plain',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'telemetry-nolib-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const root=path.join(dir,'shared'),reader=new SharedLibraryReader(dir,{root,engineFile:ENGINE});
 assert.match(reader.available().reason!,/No shared library on this computer yet/);
 await assert.rejects(reader.open(),/No shared library on this computer yet/);
 assert.equal(fs.existsSync(root),false,'no library folder was made');
 const client=new LocalHistoryClient(path.join(dir,'shared.json'),{library:reader,scanner:async()=>[]});
 await assert.rejects(client.connect({via:'library'}),/No shared library/);assert.equal(client.status().connection,null);
});

test('a missing or replaced library file is reported, not recreated',async t=>{
 const l=await library(t,[]);await l.timing.close();
 const reg=JSON.parse(fs.readFileSync(path.join(l.root,'library.json'),'utf8'));
 fs.writeFileSync(path.join(l.root,'library.json'),JSON.stringify({...reg,file:path.join(l.dir,'gone.sqlite')}));
 await assert.rejects(l.reader.open(),/library file is missing/);assert.equal(fs.existsSync(path.join(l.dir,'gone.sqlite')),false);
 fs.writeFileSync(path.join(l.root,'library.json'),JSON.stringify({...reg,databaseId:'another-collection'}));
 await assert.rejects(l.reader.open(),/replaced by another collection/);
});

test('the routes paddock-local asks for are answered from the engine',async t=>{
 const l=await library(t,[['race-1',[10200,10100]]]);
 const status=await l.reader.get('/v1/shared-history/status');assert.equal(status.version,1);assert.equal(status.databaseId,l.databaseId);
 const list=await l.reader.get('/v1/shared-history/sessions?state=all&limit=50');assert.equal(list.entries.length,1);assert.equal(list.snapshot,status.cursor);
 const e=list.entries[0],head=await l.reader.get(`/v1/shared-history/sessions/${e.sourceId}/${e.sessionId}`);assert.equal(head.resultToken,e.resultToken);
 await assert.rejects(l.reader.get('/v1/scalable/cars'),/cannot answer/);
 assert.match(libraryRoot('win32',{LOCALAPPDATA:'C:\\Users\\x\\AppData\\Local'}),/SlotForge[\\/]shared-library[\\/]v1$/);
});

test('only the races Timing recorded are read: digital races SlotForge Grid recorded stay out',async t=>{
 const l=await library(t,[['race-1',[10200,10100]]]);await l.addGrid('grid-1',[8000,8100]);
 assert.equal(engine.version,'1.2.1');assert.equal((await l.timing.status()).capabilities.applications,1);
 const sources=(await l.timing.sources({})).rows.map((r: {application: string; sessions: number})=>r.application+': '+r.sessions).sort();
 assert.deepEqual(sources,['SlotForge Grid: 1','SlotForge Timing: 1'],'the library holds both races');
 await l.client.connect({via:'library'});const r=await l.client.sync();assert.equal(r.lastImport?.sessions,1);
 assert.deepEqual(l.client.hosts()[0]!.results.map((x: any /* a projected result, read for its session */)=>x.payload.sessionId),['race-1']);
 // A Grid race added later changes nothing Telemetry shows, and is still not read.
 await l.addGrid('grid-2',[8200]);const next=await l.client.sync();assert.equal(next.lastImport?.sessions,1);assert.equal(next.downloaded,0);
});
