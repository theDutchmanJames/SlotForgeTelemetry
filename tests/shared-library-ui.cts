// Desktop flow for "Shared library on this computer": real preload/IPC bridge, a shared library built in a temporary
// folder with the engine Timing ships, Timing adding a race while Telemetry is open, and an isolated profile.
const {app,BrowserWindow}: typeof import('electron')=require('electron'),fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path'),assert: typeof import('node:assert/strict')=require('node:assert/strict');
const tidy: import('./tidy.cts').Exports=require('./tidy.cts');
const output=path.join(__dirname,'../test-results'),profile=path.join(output,'shared-library-ui-'+Date.now());fs.mkdirSync(profile,{recursive:true});tidy(profile);app.setPath('userData',profile);app.disableHardwareAcceleration();
// The engine and Timing's projection are untyped CommonJS (any: their answers are checked by the code under test).
const engine: any=require('../vendor/slotforge-library/index.cjs'),projection: any=require('../vendor/slotforge-library/engine/src/timing-legacy/projection/paddock-historical-evidence.js');
const raw=(id: string,times: number[])=>({session:{id,date:'2026-11-05T12:30:00.000Z',sessionType:'practice',setupName:'Practice '+id,trackId:'home',trackName:'Home track'},
 laps:times.map((time,i)=>({id:id+'-lap'+(i+1),carId:'timing-car',driverId:'driver',driverName:'Alex',lapNumber:i+1,lane:2,time}))});
app.whenReady().then(async()=>{
 const root=path.join(profile,'shared');
 require('../src/storage-ipc.ts').registerStorage(profile,{schedule:false});
 const paddock=require('../src/paddock-ipc.ts').registerPaddock(profile,{localFolder:path.join(profile,'discovery'),libraryRoot:root});
 const win=new BrowserWindow({show:false,width:1280,height:1100,webPreferences:{preload:path.join(__dirname,'../build/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true}}),errors: string[]=[];
 win.webContents.on('console-message',e=>{if(e.level==='error'&&!/No handler registered/.test(e.message))errors.push(e.message);});
 const run=(s: string): Promise<any>=>win.webContents.executeJavaScript(s,true),pause=()=>new Promise(r=>setTimeout(r,80)),route=async(h: string)=>{await run(`location.hash=${JSON.stringify(h)};void 0`);await pause();};
 const text=(s: string)=>run(`document.querySelector(${JSON.stringify(s)}).textContent`);
 const wait=async(s: string)=>{for(let i=0;i<200;i++){if(await run(s))return;await pause();}throw Error('Timed out: '+s+' · message: '+await text('#paddock-local-message'));};
 let timing: any=null;// the Timing side's engine handle (any: untyped CommonJS)
 try{
  // First without a library: the row says why it cannot read one, and nothing is created.
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();await route('settings/paddock');
  assert.equal(await run("document.querySelector('#paddock-library-connect').disabled"),true);
  assert.match(await run("document.querySelector('#paddock-library-connect').title"),/No shared library on this computer yet/);
  assert.equal(fs.existsSync(root),false,'no library was created');
  // Timing creates the library with a car and two races; the page is opened again and reads it.
  timing=await engine.open({application:'SlotForge Timing',installationId:'timing-ui-test',sharedRoot:root});
  const s=await timing.status(),identity={databaseId:s.databaseId,recoveryId:s.recoveryId};
  const car=await timing.adoptCar({...identity,operationId:'car',sourceId:'timing',originalId:'timing-car',rawOriginal:{id:'timing-car'},data:{name:'Club GT'}});
  const add=async(id: string,times: number[])=>{const r=raw(id,times);await timing.adoptSession({...identity,operationId:'session-'+id,sourceId:'timing',originalId:id,sessionId:id,rawOriginal:r,bundle:projection.nativeBundle(r,s.databaseId,{'timing-car':car.carId})});};
  await add('race-1',[10200,10100,10300]);await add('race-2',[9950,9900,10000]);
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();await route('settings/paddock');
  assert.equal(await run("document.querySelector('#paddock-library-connect').disabled"),false);
  assert.deepEqual(await run("[...document.querySelectorAll('#pd-actions button')].map(b=>b.textContent)"),['Connect to Paddock','Read the shared library']);
  await run("document.querySelector('#paddock-library-connect').click()");
  await wait("document.querySelector('#paddock-local-message').textContent.includes('Races up to date')");
  assert.match(await text('#paddock-local-message'),/2 session\(s\), 2 new or changed/);
  assert.match(await text('#paddock-global-status'),/Shared library on this computer/);
  assert.match(await text('#pd-sub'),/Paddock does not need to be running/);assert.match(await text('#pd-facts'),/Races2/);
  assert.equal(await run("document.querySelector('#paddock-library-connect').hidden"),true);assert.equal(await run("document.querySelector('#paddock-library-sync').hidden"),false);
  assert.equal(await run("document.querySelector('#paddock-local-connect').hidden"),false,'Paddock stays available as the other way in');
  fs.writeFileSync(path.join(output,'shared-library-connected.png'),(await win.webContents.capturePage()).toPNG());
  // The races are on the Logbook wall like any import.
  await route('logbook');await wait("document.querySelector('#lw-wall')&&document.querySelector('#lw-wall').textContent.length>0");
  // Timing saves another race; Refresh brings only that one.
  await add('race-3',[9800,9850]);await route('settings/paddock');
  await run("document.querySelector('#paddock-library-sync').click()");
  await wait("/3 session\\(s\\), 1 new or changed/.test(document.querySelector('#paddock-local-message').textContent)");
  // The choice is remembered: after a restart Telemetry reads the library again by itself.
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();await route('settings/paddock');
  await wait("/Connected to .* through the shared library/.test(document.querySelector('#paddock-local-message').textContent)||/Races up to date/.test(document.querySelector('#paddock-local-message').textContent)");
  assert.equal(await run("document.querySelector('#paddock-library-sync').hidden"),false);
  // Disconnect keeps the races offline.
  await run("document.querySelector('#paddock-library-disconnect').click()");await wait("/Disconnected/.test(document.querySelector('#paddock-local-message').textContent)");
  assert.match(await text('#pd-facts'),/Races3/);
  win.setSize(390,1000);await pause();assert.equal(await run('document.documentElement.scrollWidth>innerWidth'),false);
  fs.writeFileSync(path.join(output,'shared-library-narrow.png'),(await win.webContents.capturePage()).toPNG());
  assert.deepEqual(errors,[]);console.log('Shared library passed: no library (nothing created), reading every race without Paddock, the Logbook, a race added by Timing, remembered after a restart, disconnect keeps the races, narrow layout.');
 }finally{paddock.disconnect();await timing?.close();win.destroy();app.quit();}
}).catch(e=>{console.error(e);app.exit(1);});
