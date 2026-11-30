const test: typeof import('node:test')=require('node:test'),assert: typeof import('node:assert/strict')=require('node:assert/strict'),fs: typeof import('node:fs')=require('node:fs'),os: typeof import('node:os')=require('node:os'),path: typeof import('node:path')=require('node:path');
const crypto: typeof import('node:crypto')=require('node:crypto');
const {LocalHistoryClient,descriptor,scan}: typeof import('../src/paddock-local.ts')=require('../src/paddock-local.ts'),projection: typeof import('../src/shared-history-projection.ts')=require('../src/shared-history-projection.ts'),model: typeof import('../renderer/race-model.ts')=require('../renderer/race-model.ts');
const {createHost,sessionsFromFixtures,read,DB}: import('./support/shared-history-host.cts').Exports=require('./support/shared-history-host.cts');
type RaceData=import('../renderer/race-model.ts').RaceData;
async function host(t: import('node:test').TestContext,options?: import('./support/shared-history-host.cts').HostOptions){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'telemetry-local-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const h=await createHost(options),s=h.s;t.after(()=>h.close());
 const scanner=async()=>[{...h.descriptor(),key:'a'.repeat(64)+'.json'}];
 const make=()=>new LocalHistoryClient(path.join(dir,'shared.json'),{scanner});const client=make();t.after(()=>client.disconnect());
 return {s,client,make,dir};
}
test('imports both formats, verifies every hash and maps history-v1 for analysis',async t=>{
 const {client,s,dir}=await host(t);
 await client.connect();const r=await client.sync();assert.equal(r.downloaded,2);assert.equal(r.skipped,0);
 const hosts=client.hosts(),runs=model.runs({hosts} as RaceData);
 assert.equal(runs.length,5,'1 timing-v1 run + 2 cars × 2 lanes in the history-v1 race');
 const rich=runs.filter(x=>x.format==='history-v1');assert.equal(rich.length,4);assert.ok(rich.every(x=>x.hostKind==='local'));
 const lane1=rich.find(x=>x.participantId==='entry-1'&&x.lane===1);assert.deepEqual(lane1!.laps.map(l=>l.number),[1,2,3]);assert.equal(model.statistics(lane1!).best,10000,'personal-record-eligible lap 1 counts for the run best');
 const record=model.records(rich).find(x=>x.run.participantId==='entry-1'&&x.run.lane===1);assert.equal(record!.lap.durationMs,11000,'Records only use track-record-eligible laps');
 assert.equal(lane1!.standing.position,1);assert.equal(lane1!.standing.points,10);
 // Lap and list paging were used; the second import downloads nothing.
 assert.ok(s.requests.some(q=>q.includes('offset=2')));assert.ok(s.requests.some(q=>q.includes('page=')));
 assert.equal((await client.sync()).downloaded,0);
 // Credentials never reach the cache, the settings file or the renderer view.
 for(const file of (fs.readdirSync(dir,{recursive:true}) as string[]).filter(f=>fs.statSync(path.join(dir,f)).isFile()))assert.equal(fs.readFileSync(path.join(dir,file),'utf8').includes(s.token),false,file);
 assert.equal(JSON.stringify(client.status()).includes(s.token),false);assert.equal(JSON.stringify(hosts).includes('127.0.0.1'),false);
});
test('corrections replace, withdrawals remove, and a reopened cache is re-verified',async t=>{
 const {client,s,make}=await host(t);await client.connect();await client.sync();
 const rich=s.sessions[1];rich.full=structuredClone(rich.full);rich.full.race.participants[0].laps[1].durationMs=9000;rich.revision=2;s.sequence++;
 assert.equal((await client.sync()).downloaded,1);assert.equal(model.statistics(model.runs({hosts:client.hosts()} as RaceData).find(x=>x.format==='history-v1'&&x.participantId==='entry-1'&&x.lane===1)!).best,9000);
 rich.state='withdrawn';rich.revision=3;s.sequence++;await client.sync();
 assert.equal(model.runs({hosts:client.hosts()} as RaceData).filter(x=>x.format==='history-v1').length,0);
 const again=make();assert.equal(again.status().error,'');assert.equal(again.hosts()[0].results.length,2);
 const file=client.file,data=JSON.parse(fs.readFileSync(file,'utf8'));data.hosts[0].sessions[0].body.participants[0].laps[0].durationMs=1;fs.writeFileSync(file,JSON.stringify(data));
 assert.match(make().status().error,/could not be read/);
});
test('changes during an import retry from a fresh listing; tampered sessions are left out',async t=>{
 const {client,s}=await host(t);await client.connect();
 let once=true;s.hook=async url=>{if(once&&url.pathname.includes('/laps/')){once=false;s.sequence++;}};
 const r=await client.sync();assert.equal(r.downloaded,2);assert.ok(s.requests.filter(q=>q==='/v1/shared-history/status').length>=4,'retried after the snapshot changed');
 s.hook=null;const rich=s.sessions[1];rich.full=structuredClone(rich.full);rich.full.race.participants[1].laps[0].durationMs=12345;rich.revision=2;s.sequence++;
 s.tamper=(x,laps)=>x.format==='history-v1'?laps.map(l=>({...l,durationMs:l.durationMs+1})):laps;
 const tampered=await client.sync();assert.equal(tampered.skipped,1);assert.equal(model.runs({hosts:client.hosts()} as RaceData).filter(x=>x.format==='history-v1').length,0,'never imported unverified laps');
});
test('a restarted Paddock rotates its credential: the client rediscovers and continues',async t=>{
 const {client,s}=await host(t);await client.connect();await client.sync();
 s.token=crypto.randomBytes(32).toString('base64url');s.instanceId='instance-2';
 assert.equal((await client.sync()).downloaded,0);
});
test('disconnecting while a restarted Paddock is looked for again cancels the import and stays disconnected',async t=>{
 const {client,s}=await host(t);await client.connect();await client.sync();
 s.token=crypto.randomBytes(32).toString('base64url');s.instanceId='instance-3';
 // The person disconnects while Telemetry is looking for the restarted Paddock.
 const look=client.scanner;client.scanner=async options=>{const found=await look(options);client.disconnect();return found;};
 await assert.rejects(()=>client.sync(),/Import cancelled/);
 assert.equal(client.connection,null,'the closed connection is not brought back');
});
test('unknown formats are reported, not guessed; a busy client refuses parallel imports',async t=>{
 const sessions=sessionsFromFixtures();sessions.push({...sessions[0],sessionId:'future-format',format:'history-v2'});
 const {client}=await host(t,{sessions});await client.connect();
 const pending=client.sync();await assert.rejects(()=>client.sync(),/Wait for the current/);const r=await pending;
 assert.equal(r.unsupported,1);assert.equal(r.downloaded,2);
});
test('descriptors follow the local-library-v1 contract; discovery needs a private folder',async t=>{
 const d=read('discovery');assert.equal(descriptor(d).databaseId,d.databaseId);
 for(const bad of [{...d,address:'http://192.168.1.2:5000'},{...d,token:'short'},{...d,extra:true},{...d,format:'other'}])assert.throws(()=>descriptor(bad));
 // The real path, like Paddock's own folder: macOS reaches its temp folder through the /var → /private/var link,
 // which discovery rightly refuses. Files are private to this user, as Paddock writes them.
 const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'telemetry-scan-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 assert.deepEqual(await scan({folder:path.join(dir,'missing')}),[]);
 const put=(name: string,text: string)=>fs.writeFileSync(path.join(dir,name),text,{mode:0o600});
 put('b'.repeat(64)+'.json',JSON.stringify(d));put('c'.repeat(64)+'.json','{bad json');put('ignored.tmp','x');
 // On Mac and Linux this runs the real owner and mode checks; the Windows check is covered below.
 const found=await scan({folder:dir,...(process.platform==='win32'?{checkWindows:async(_f: string,names: string[])=>names}:{})});assert.equal(found.length,1);assert.equal(found[0].databaseId,d.databaseId);
 // The Windows permission check, on any platform: its verdict decides, and a refusal is not ignored.
 assert.equal((await scan({folder:dir,platform:'win32',checkWindows:async(_f: string,names: string[])=>names})).length,1);
 await assert.rejects(()=>scan({folder:dir,platform:'win32',checkWindows:async()=>{throw Error('not private');}}),/not private/);
});
test('historical history-v1 gaps stay unknown instead of becoming numbers',()=>{
 const bundle=structuredClone(read('history-create').bundle);bundle.provenance.kind='historical';bundle.race.startedAt=null;bundle.context.savedAt='2026-10-01T00:00:00.000Z';
 const lap=bundle.race.participants[0].laps[0];Object.assign(lap,{durationMs:null,endedAtMs:null,stintId:null,valid:null,personalRecordEligible:null,trackRecordEligible:null});
 projection.checkBundle(bundle);
 const p=projection.project({body:bundle,sourceId:'timing-demo',sessionId:'s',accepted:{revision:1}} as Parameters<typeof projection.project>[0],DB);
 assert.equal(p.startedAt,'2026-10-01T00:00:00.000Z');assert.equal(p.dateUnknown,true);
 const runs=model.runs({hosts:[{id:DB,name:'n',kind:'local',results:[{payload:p,receipt:null,format:'history-v1'}]}]} as unknown as RaceData);
 const unknown=runs.flatMap(r=>r.laps).find(l=>l.id===lap.id);assert.equal(unknown!.valid,false);assert.equal(unknown!.durationMs,null);assert.match((unknown! as import('../renderer/race-model.ts').Lap&{reason:string}).reason,/not recorded/);
 for(const r of runs){const st=model.statistics(r);assert.ok(st.median===null||Number.isFinite(st.median));}
 assert.equal(model.chartPoints(runs.find(r=>r.laps.some(l=>l.id===lap.id))!.laps,'',true).some(x=>x.lap.id===lap.id),false,'unknown times are never plotted');
 const broken=structuredClone(bundle);broken.race.participants[0].laps[0].durationMs='fast';assert.throws(()=>projection.checkBundle(broken),/Unsupported history-v1/);
 const badHeat=structuredClone(bundle);badHeat.race.heats[0].startedAtMs='soon';assert.throws(()=>projection.checkBundle(badHeat),/heats/,'heat times are checked like stint times');
 const openHeat=structuredClone(bundle);openHeat.race.heats[0].endedAtMs=null;projection.checkBundle(openHeat);
});
test('a network cut halfway through an import from Paddock on this computer never saves an import with races missing',async t=>{
 const {s,client,make}=await host(t);await client.connect({databaseId:DB});await client.sync();const count=client.data.hosts[0].sessions.length;
 for(const part of ['/v1/shared-history/sessions','/laps/']){
  // Nothing saved yet (a first import), so every race is downloaded and the cut lands in the middle of one.
  fs.rmSync(client.file,{force:true});const again=make();t.after(()=>again.disconnect());await again.connect({databaseId:DB});
  s.cut=url=>url.pathname.includes(part);
  await assert.rejects(()=>again.sync(),/interrupted|invalid JSON|reach Paddock/);s.cut=null;
  assert.equal(fs.existsSync(client.file),false,'nothing saved after a cut in '+part);assert.equal(again.busy,false);
  assert.deepEqual(fs.readdirSync(path.dirname(client.file)).filter(n=>n.endsWith('.tmp')),[]);
  const r=await again.sync();assert.equal(r.skipped,0);assert.equal(again.data.hosts[0].sessions.length,count,'every race is there after the next import');
 }
});
