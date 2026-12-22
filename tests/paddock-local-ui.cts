// Desktop flow for "Paddock on this computer": real preload/IPC bridge, real private-folder discovery,
// a stand-in shared-history host serving Paddock's own fixtures, and an isolated profile.
const {app,BrowserWindow}: typeof import('electron')=require('electron'),fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path'),assert: typeof import('node:assert/strict')=require('node:assert/strict');
const tidy: import('./tidy.cts').Exports=require('./tidy.cts');
const output=path.join(__dirname,'../test-results'),profile=path.join(output,'paddock-local-ui-'+Date.now());fs.mkdirSync(profile,{recursive:true});tidy(profile);app.setPath('userData',profile);app.disableHardwareAcceleration();
const {createHost,read}: import('./support/shared-history-host.cts').Exports=require('./support/shared-history-host.cts'),{publishDescriptor}: import('./support/local-descriptor.cts').Exports=require('./support/local-descriptor.cts');
app.whenReady().then(async()=>{
 require('../src/storage-ipc.ts').registerStorage(profile,{schedule:false});
 const host=await createHost(),folder=path.join(profile,'discovery');publishDescriptor(folder,host.descriptor());
 const paddock=require('../src/paddock-ipc.ts').registerPaddock(profile,{localFolder:folder});
 const win=new BrowserWindow({show:false,width:1280,height:1100,webPreferences:{preload:path.join(__dirname,'../build/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true}}),errors: string[]=[];
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const run=(s: string): Promise<any>=>win.webContents.executeJavaScript(s,true),pause=()=>new Promise(r=>setTimeout(r,80)),route=async(h: string)=>{await run(`location.hash=${JSON.stringify(h)};void 0`);await pause();};
 const wait=async(s: string)=>{for(let i=0;i<150;i++){if(await run(s))return;await pause();}throw Error('Timed out: '+s+' · message: '+await run("document.querySelector('#paddock-local-message')?.textContent"));};
 const raceName=read('history-create').bundle.race.name;
 try{
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();
  await route('settings/paddock');assert.equal(await run("document.querySelector('#paddock-local').offsetParent!==null"),true);
  assert.match(await run("document.querySelector('#paddock-local-message').textContent"),/Not connected/);
  await run("document.querySelector('#paddock-local-connect').click()");
  await wait("document.querySelector('#paddock-local-message').textContent.includes('Races up to date')");
  assert.match(await run("document.querySelector('#paddock-local-message').textContent"),/2 session\(s\), 2 new or changed/);
  assert.match(await run("document.querySelector('#paddock-global-status').textContent"),/Paddock on this computer · Home collection/);
  assert.equal(await run("document.querySelector('#paddock-local-connect').hidden"),true);
  // Status Card: connected, what came in, the one action, and the import history.
  assert.match(await run("document.querySelector('#pd-title').textContent"),/Connected to Home collection/);assert.equal(await run("document.querySelector('#pd-lamp').dataset.state"),'on');
  assert.match(await run("document.querySelector('#pd-facts').textContent"),/Races2/);assert.deepEqual(await run("[...document.querySelectorAll('#pd-actions button')].map(b=>b.textContent)"),['Disconnect','Refresh now']);
  assert.match(await run("document.querySelector('#pd-history').textContent"),/2 session\(s\), 2 new or changed.*this computer/);
  fs.writeFileSync(path.join(output,'paddock-status-card.png'),(await win.webContents.capturePage()).toPNG());
  await run("document.querySelector('[data-pd-where=network]').click()");assert.equal(await run("document.querySelector('[data-pd-pane=network]').hidden"),false);assert.equal(await run("document.querySelector('#paddock-local').offsetParent"),null);
  fs.writeFileSync(path.join(output,'paddock-network-steps.png'),(await win.webContents.capturePage()).toPNG());
  await run("document.querySelector('[data-pd-where=local]').click()");
  // The Shared-library race is now analysable like any other.
  await route('laps/run');
  assert.ok(await run(`[...document.querySelectorAll('#race-run option')].some(o=>o.textContent.includes(${JSON.stringify(raceName)}))`),'history-v1 race listed in Lap analysis');
  // "Example prototype" only raced in the history-v1 session; records combine both formats per car/track/lane.
  await route('laps');assert.match(await run("document.querySelector('#lw-cars').textContent"),/Example prototype/i);assert.match(await run("document.querySelector('#lw-score').textContent"),/Record\s*\d/);
  assert.match(await run("document.querySelector('#paddock-global-status').textContent"),/Paddock on this computer/);
  assert.equal(await run("document.querySelector('.lw-head [data-race-sync]').disabled"),false,'Refresh works without a network connection');
  const before=host.s.requests.length;await run("document.querySelector('.lw-head [data-race-sync]').click()");await wait("document.querySelector('#toast').textContent.includes('Races up to date')");assert.ok(host.s.requests.length>before);
  fs.writeFileSync(path.join(output,'paddock-local-records.png'),(await win.webContents.capturePage()).toPNG());
  // Reopening Telemetry reconnects and refreshes by itself.
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();
  await wait("document.querySelector('#paddock-global-status').textContent.includes('Paddock on this computer')");
  await route('settings/paddock');await wait("!document.querySelector('#paddock-local-sync').disabled");
  await run("document.querySelector('#paddock-local-disconnect').click()");await wait("document.querySelector('#paddock-local-message').textContent.includes('Disconnected')");
  await route('laps/run');assert.ok(await run(`[...document.querySelectorAll('#race-run option')].some(o=>o.textContent.includes(${JSON.stringify(raceName)}))`),'imported races stay available offline');
  // No credential reaches the renderer or the profile.
  assert.equal(await run(`document.documentElement.outerHTML.includes(${JSON.stringify(host.s.token)})`),false);
  for(const f of fs.readdirSync(profile).filter(n=>n.endsWith('.json')))assert.equal(fs.readFileSync(path.join(profile,f),'utf8').includes(host.s.token),false,f);
  win.setSize(390,1000);await route('settings/paddock');await pause();assert.equal(await run('document.documentElement.scrollWidth>innerWidth'),false);
  assert.deepEqual(errors,[]);console.log('Paddock on this computer: discovery, one-click import of both formats, records, automatic reconnect, disconnect, offline races and no credential exposure passed.');
 }finally{paddock.disconnect();host.close();win.destroy();app.quit();}
}).catch(e=>{console.error(e);app.exit(1);});
