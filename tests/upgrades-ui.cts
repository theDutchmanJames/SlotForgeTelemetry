// The motor list and motor swap, a Paddock car on the Bench, Timing's laps on Track, what worked, and the tyre line,
// through the real preload and stores.
const {app,BrowserWindow}: typeof import('electron')=require('electron'),fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path'),assert: typeof import('node:assert/strict')=require('node:assert/strict');
const tidy: import('./tidy.cts').Exports=require('./tidy.cts');
const output=path.join(__dirname,'../test-results'),profile=path.join(output,'upgrades-ui-'+Date.now());fs.mkdirSync(profile,{recursive:true});tidy(profile);app.setPath('userData',profile);app.disableHardwareAcceleration();
const support: import('./support/shared-history-host.cts').Exports=require('./support/shared-history-host.cts'),{publishDescriptor}: import('./support/local-descriptor.cts').Exports=require('./support/local-descriptor.cts');
app.whenReady().then(async()=>{
 require('../src/storage-ipc.ts').registerStorage(profile,{schedule:false});
 const host=await support.createHost(),folder=path.join(profile,'discovery');
 // Timing's race was driven a minute ago (never yesterday, just after midnight).
 const midnight=new Date();midnight.setHours(0,0,0,0);const today=new Date(Math.max(midnight.getTime(),Date.now()-60000)).toISOString();
 const race=host.s.sessions.find(x=>x.format==='timing-v1')!.full;race.endedAt=new Date(Date.parse(today)+Date.parse(race.endedAt)-Date.parse(race.startedAt)).toISOString();race.startedAt=today;host.s.cars.technical['car-a']={pinion:'11',gear:'28',ratedRpm:'25000',rearDiameter:'19.8',weight:'light'};
 publishDescriptor(folder,host.descriptor());const paddock=require('../src/paddock-ipc.ts').registerPaddock(profile,{localFolder:folder});
 const win=new BrowserWindow({show:false,width:1440,height:1100,webPreferences:{preload:path.join(__dirname,'../build/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true}}),errors: string[]=[];
 win.webContents.on('console-message',e=>{if(e.level==='error'){errors.push(e.message);console.error(e.message);}});
 const run=(s: string): Promise<any>=>win.webContents.executeJavaScript(s,true),pause=()=>new Promise(r=>setTimeout(r,160)),click=async(s: string)=>{await run(`document.querySelector(${JSON.stringify(s)}).click()`);await pause();};
 const set=async(sel: string,value: string)=>{await run(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);await pause();};
 const text=(s: string)=>run(`document.querySelector(${JSON.stringify(s)}).textContent`),go=async(h: string)=>{await run(`location.hash=${JSON.stringify(h)};void 0`);await pause();};
 const wait=async(s: string,why=s)=>{for(let i=0;i<80;i++){if(await run(s))return;await pause();}throw Error('Timed out: '+why);};
 const shot=async(name: string)=>{await pause();fs.writeFileSync(path.join(output,'upgrades-'+name+'.png'),(await win.webContents.capturePage()).toPNG());};
 try{
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();
  // The motor on the Bench goes into the list; a second one is typed in the Garage.
  await go('telemetry');await run("focusSetupInput('ratedRpm');void 0");await click('#motor-from-bench');assert.equal(await run("document.querySelector('#motor-f-ratedRpm').value"),'21500');
  await click('#motor-editor-save');assert.match(await text('#motor-editor-error'),/motor name/);
  await set('#motor-f-name','Slot.it 21.5k');await set('#motor-f-motorTorque','160');await set('#motor-f-weight','17');await click('#motor-editor-save');await wait("GarageUI.motors().length===1",'first motor saved');
  await go('library/garage');await click('#garage-add-motor');for(const [k,v] of Object.entries({name:'NSR 25k',ratedRpm:'25000',ratedVoltage:'12',motorTorque:'285',torqueVoltage:'12',torqueType:'Stall',motorType:'Brushed DC',weight:'20,5'}))await set('#motor-f-'+k,v);
  await click('#motor-editor-save');await wait("GarageUI.motors().length===2");assert.match(await text('#garage-motors'),/NSR 25k.*25,?\.?000 RPM.*285 gf·cm stall.*20[.,]5 g/s);
  // Pick one on the Bench: its figures, not the gearing.
  await go('telemetry');const id=(name: string)=>run(`GarageUI.motors().find(m=>m.name===${JSON.stringify(name)}).id`);
  await set('#bench-motor',await id('Slot.it 21.5k'));assert.deepEqual(await run('[state.setup.motorTorque,state.setup.pinion]'),['160','9']);await set('[name=totalWeight]','80');
  // What if: 11 teeth sits between, and nothing changes before it is put on the Bench.
  await click('#motor-swap-open');assert.equal(await run("document.querySelector('#motor-swap').open"),true);
  assert.match(await text('.motor-lead'),/NSR 25k, about 7[.,]7 teeth keeps your top speed and about 16 teeth keeps your pull\. 11[.,]1 shares the gain equally/);
  assert.equal(await run("document.querySelector('#motor-swap-result input:checked').value"),'11');assert.match(await text('#motor-swap-result'),/80([.,]0)? g to 83[.,]5 g/);assert.equal(await run('state.setup.ratedRpm'),'21500');await shot('swap');
  await click('#motor-swap-result input[value="10"]');assert.match(await text('#motor-swap-apply'),/10 : 27/);await click('#motor-swap-apply');
  assert.deepEqual(await run('[state.setup.ratedRpm,state.setup.motorTorque,state.setup.pinion,state.setup.gear,state.setup.totalWeight]'),['25000','285','10','27','83.5']);await shot('bench');
  // A Paddock car on the Bench: only what is ticked, and the unreadable weight is named.
  await go('settings/paddock');await click('#paddock-local-connect');await wait("GarageUI.cars().some(c=>c.name==='Renamed example')",'Paddock cars');
  await go('telemetry');assert.equal(await run("document.querySelector('#car-fill-open').hidden"),true);await set('[name=carRef]','paddock:paddock-demo:car-a');assert.equal(await run("document.querySelector('#car-fill-open').hidden"),false);
  await click('#car-fill-open');assert.match(await text('#car-fill-body'),/Pinion.*10.*11/s);assert.match(await text('#car-fill-body'),/Car weight “light”/);await shot('paddock');
  await click('#car-fill-body tr:nth-child(2) input');await click('#car-fill-apply');assert.deepEqual(await run('[state.setup.pinion,state.setup.gear,state.setup.rearDiameter,state.setup.totalWeight]'),['11','27','19.8','83.5']);
  // Timing's laps become a Track run with this setup; the imported run gives way, so nothing counts twice.
  await go('trackday');await wait("!!document.querySelector('#trackday-timing')",'Timing run offered').catch(async e=>{console.error(JSON.stringify(await run("[location.hash,document.querySelector('.td-timing-none')?.textContent,document.querySelector('#paddock-local-message').textContent,RaceUI.runs().map(r=>[r.id,r.startedAt,r.lane,r.dateUnknown,r.laps.length])]")));throw e;});const total=await run('RaceUI.runs().length'),laps=await run("RaceUI.runs().find(r=>r.id===document.querySelector('#trackday-timing').value).laps.length");
  await shot('timing');await click('#trackday-timing-use');assert.match(await text('.td-timing.chosen'),/Laps from Timing/);await click('#trackday-timing-off');assert.equal(await run("!!document.querySelector('[data-lap]')"),true);
  await click('#trackday-timing-use');assert.ok(await run("document.querySelector('#trackday-car').value&&document.querySelector('#trackday-track').value"));await click('#trackday-save');
  await wait("RaceUI.runs().some(r=>r.fromRun)",'the run is saved');const saved=await run("(()=>{const r=RaceUI.runs().find(r=>r.fromRun);return {laps:r.laps.length,at:r.startedAt,pinion:r.configuration.technical.pinion,gone:!RaceUI.runs().some(x=>x.id===r.fromRun)};})()");
  assert.deepEqual(saved,{laps,at:today,pinion:'11',gone:true});assert.equal(await run('RaceUI.runs().length'),total);assert.equal(await run("[...document.querySelectorAll('#trackday-timing option')].length"),await run("TrackdayModel.timingRuns(RaceUI.runs(),{car:'',track:'',lane:1}).length"));
  // The tyre line counts that run; "Still" starts again.
  assert.match(await text('#tyre-watch'),new RegExp(laps+' laps? since they measured 19[.,]8 mm'));await click('#tyre-watch-same');assert.match(await text('#tyre-watch'),/0 laps since/);
  // What worked: two typed runs with one change between them.
  for(const [step,ms] of [['',10.2],['[data-step=pinion][data-dir="-1"]',9.9]] as [string,number][]){if(step)await click(step);await set('#trackday-laps',Array(5).fill(ms.toFixed(2)).join('\n'));const n=await run('RaceUI.runs().length');await click('#trackday-save');await wait(`RaceUI.runs().length===${n+1}`,'typed run');}
  await shot('track');await click('#tyre-watch-new');assert.equal(await run('location.hash'),'#telemetry');assert.equal(await run('document.activeElement.name'),'rearDiameter');
  await run("(()=>{LapsUI.open(RaceUI.runs().find(r=>r.entryKind==='manual').id);})()");await pause();assert.match(await text('#lw-lessons'),/Pinion 10 instead of 11.*quicker in 1 of 1 try.*typically 0[.,]300 s.*test it again/s);
  await run("document.querySelector('#lw-lessons').scrollIntoView()");await shot('worked');
  // Everything is still there after a restart, and fits a narrow window.
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();await wait("GarageUI.motors().length===2&&RaceUI.runs().some(r=>r.fromRun)",'motors and link after a restart');
  win.setSize(390,1000);for(const page of ['telemetry','trackday','laps','library/garage']){await go(page);assert.equal(await run('document.documentElement.scrollWidth>innerWidth'),false,page+' fits');}
  await go('telemetry');await run("focusSetupInput('ratedRpm');void 0");await click('#motor-swap-open');assert.equal(await run("document.querySelector('#motor-swap').scrollWidth>document.querySelector('#motor-swap').clientWidth+1"),false,'swap dialog fits');await click('[data-tone-choice=light]');await shot('swap-narrow');
  assert.deepEqual(errors,[]);console.log('Upgrades passed: motor list, picking and swapping a motor, a Paddock car on the Bench, Timing laps on Track without counting twice, the tyre line, what worked, restart and narrow layouts.');
 }finally{paddock.disconnect();host.close();win.destroy();app.quit();}
}).catch(e=>{console.error(e);app.exit(1);});
