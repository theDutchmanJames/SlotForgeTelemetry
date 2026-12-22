// Help & Guides: one "? Help F1" pill on every page, the drawer with that page's guide (and the Bench row you are typing
// in), following you to the next page, the Help window with its steps, search and links, and guides that hang together.
const {app,BrowserWindow}: typeof import('electron')=require('electron'),fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path'),assert: typeof import('node:assert/strict')=require('node:assert/strict');
const tidy: import('./tidy.cts').Exports=require('./tidy.cts');
const output=path.join(__dirname,'../test-results'),profile=path.join(output,'help-ui-'+Date.now());fs.mkdirSync(profile,{recursive:true});tidy(profile);app.setPath('userData',profile);app.disableHardwareAcceleration();
const PAGES: [route: string,guide: string,title: string][]=[['bench','bench','The Bench'],['track','track','A day at the track'],['logbook','laps','Laps: every run on one wall'],['logbook/run','run-analysis','Full lap analysis'],['logbook/compare','compare-runs','Compare two runs'],
 ['logbook/setups','setups','Setups: a saved setup in depth'],['logbook/setups/compare','compare-setups','Compare setups'],['feedback','feedback','Driver Feedback'],['garage','garage','The Garage'],['garage/cars','cars-tracks','Cars and tracks'],
 ['settings/appearance','appearance','Appearance'],['settings/units','units','Units'],['settings/calculations','calculations','Calculations explained'],['settings/paddock','paddock','Races from Timing and Paddock'],['settings/backups','backups','Backups'],['settings/updates','updates','Updates']];
app.whenReady().then(async()=>{
 require('../src/storage-ipc.ts').registerStorage(profile,{schedule:false});
 const paddock=require('../src/paddock-ipc.ts').registerPaddock(profile,{localFolder:path.join(profile,'discovery'),libraryRoot:path.join(profile,'shared')});
 const win=new BrowserWindow({show:false,width:1440,height:1000,webPreferences:{preload:path.join(__dirname,'../build/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true}}),errors: string[]=[];
 win.webContents.on('console-message',e=>{if(e.level==='error'){errors.push(e.message);console.error(e.message);}});
 const run=(s: string): Promise<any>=>win.webContents.executeJavaScript(s,true),pause=()=>new Promise(r=>setTimeout(r,160)),click=async(s: string)=>{await run(`document.querySelector(${JSON.stringify(s)}).click()`);await pause();};
 const route=async(h: string)=>{await run(`location.hash=${JSON.stringify(h)};void 0`);await pause();},key=async(k: string)=>{await run(`(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keydown',{key:'${k}',bubbles:true,cancelable:true}))`);await pause();};
 const text=(s: string)=>run(`document.querySelector(${JSON.stringify(s)})?.textContent`),shot=async(name: string)=>{await pause();fs.writeFileSync(path.join(output,'help-'+name+'.png'),(await win.webContents.capturePage()).toPNG());};
 const guide=()=>text('.help-drawer .help-article h3'),PILLS="[...document.querySelectorAll('.help-pill')].filter(p=>p.offsetParent!==null)";
 try{
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();
  // The guides hang together: unique ids, links that exist, only the help's own classes, no links or styles of their own.
  const guides=await run("HELP_GROUPS.flatMap(g=>g.topics)") as {id: string;title: string;note: string;body: string;related?: string[];route?: string;row?: string;calc?: string}[],ids=new Set(guides.map(g=>g.id));
  assert.equal(ids.size,guides.length);
  const calcs=await run('Object.keys(calculationHelp)');
  for(const g of guides){
   assert.ok(g.title&&g.note&&g.body,g.id);for(const r of g.related||[])assert.ok(ids.has(r)&&r!==g.id,g.id+' → '+r);if(g.calc)assert.ok(calcs.includes(g.calc),g.id+' calculation '+g.calc);
   for(const [,c] of g.body.matchAll(/class="([^"]+)"/g))assert.ok(['help-list','help-howto','help-tip'].includes(c as string),g.id+': '+c);assert.ok(!/<a\s|style=|<script/i.test(g.body),g.id);
  }
  // Every Bench row has a guide.
  for(const folder of await run("[...document.querySelectorAll('[data-page=telemetry] [data-folder]')].map(f=>f.dataset.folder)"))assert.ok(guides.some(g=>g.row===folder),'no guide for the row '+folder);
  // Every page: one pill, and its own guide; nothing wider than the window.
  for(const [r,id,title] of PAGES){
   await route(r);assert.equal(await run(PILLS+'.length'),1,r+' has one pill');assert.equal(await run(`guideFor('#${r}')`),id);
   await run(PILLS+'[0].click()');await pause();assert.equal(await guide(),title,r);assert.equal(await text('.help-drawer .help-here'),'About this page');
   assert.equal(await run("document.querySelector('.help-pill[aria-expanded=true]')!==null"),true);await shot('page-'+r.replace(/\//g,'-'));
   await run(PILLS+'[0].click()');await pause();assert.equal(await run('HelpGuides.drawerOpen'),false);
  }
  // A hidden window has no focus events until it is told it has the focus.
  win.webContents.debugger.attach();await win.webContents.debugger.sendCommand('Emulation.setFocusEmulationEnabled',{enabled:true});
  // F1 explains the Bench row you are typing in; the drawer follows to another row and to another page.
  await route('bench');await run("document.querySelector('[data-workbench-level=all]').click()");await run("document.querySelector('[name=pinion]').focus()");await key('F1');
  assert.equal(await guide(),'Gearing');assert.equal(await text('.help-drawer .help-here'),'About this row');assert.equal(await run("document.activeElement.closest('.help-drawer')!==null"),true,'the guide has the focus');
  await run("(()=>{const f=document.querySelector('[name=ratedRpm]');for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true;f.focus();})()");await pause();assert.equal(await guide(),'Motor');
  assert.equal(await run("document.activeElement.name"),'ratedRpm','following never takes the focus');await shot('bench-row');
  await route('track');assert.equal(await guide(),'A day at the track');
  // Esc and F1 close it.
  await key('Escape');assert.equal(await run('HelpGuides.drawerOpen'),false);await key('F1');assert.equal(await run('HelpGuides.drawerOpen'),true);await key('F1');assert.equal(await run('HelpGuides.drawerOpen'),false);
  // Search in the drawer, a related guide, and the calculation behind a row.
  await route('bench');await run("HelpGuides.openDrawer('gearing')");await pause();
  await run("(()=>{const s=document.querySelector('.help-drawer input');s.value='magnet';s.dispatchEvent(new Event('input',{bubbles:true}));})()");assert.match(await text('.help-drawer .help-hit'),/Magnetic downforce/);
  await click('.help-drawer .help-hit');assert.equal(await guide(),'Magnetic downforce');await click('.help-drawer [data-help-go="settings/calculations/magnetic"]');
  assert.equal(await run('location.hash'),'#settings/calculations/magnetic');assert.equal(await guide(),'Calculations explained','the drawer follows');
  // The window: opened from the drawer it shows the same guide; its list marks the page you came from.
  await click('[data-help-all]');assert.equal(await run("document.querySelector('.help-dialog').open"),true);assert.equal(await run('HelpGuides.drawerOpen'),false);assert.equal(await text('.help-reader h3'),'Calculations explained');assert.equal(await text('.help-herek'),'this page');
  await run("document.querySelector('.help-dialog').close()");
  // Its start page: five steps, ticked as they are done.
  await route('bench');await click('#help-open');assert.match(await text('.help-startcard .help-k'),/0 of 5 done/);assert.equal(await run("document.querySelectorAll('.help-steps li').length"),5);await shot('window-home');
  await run("document.querySelector('.help-dialog').close()");await click('#load-example');await click('#save-library');await click('#library-editor-confirm');await click('#help-open');
  assert.match(await text('.help-startcard .help-k'),/1 of 5 done/);assert.match(await text('.help-steps li.next'),/Add your car/);
  await run("document.querySelector('.help-dialog').close()");await run("(()=>{const p=document.querySelector('[name=pinion]');p.value='11';p.dispatchEvent(new Event('input',{bubbles:true}));})()");await click('#help-open');assert.match(await text('.help-startcard .help-k'),/2 of 5 done/);
  // Search in the window, an article, and Open this page.
  await run("(()=>{const s=document.querySelector('.help-dialog input');s.value='backup usb';s.dispatchEvent(new Event('input',{bubbles:true}));})()");assert.match(await text('.help-hit'),/Backups/);await shot('window-search');
  await click('.help-hit');assert.equal(await text('.help-reader h3'),'Backups');await shot('window-article');await click('.help-reader [data-help-go="settings/backups"]');
  assert.equal(await run('location.hash'),'#settings/backups');assert.equal(await run("document.querySelector('.help-dialog').open"),false);
  // Light, a wide window that makes room, and a narrow one.
  await click('[data-tone-choice=light]');await route('logbook/setups');await key('F1');await shot('light');
  for(const width of [1440,1800]){win.setSize(width,1000);await pause();assert.equal(await run("document.querySelector('main').getBoundingClientRect().right<=document.querySelector('.help-drawer').getBoundingClientRect().left+1"),true,'the page makes room for the drawer');
   for(const [r] of PAGES){await route(r);assert.equal(await run('document.documentElement.scrollWidth>innerWidth||document.querySelector("main").scrollWidth>document.querySelector("main").clientWidth+1'),false,r+' fits beside the drawer at '+width);await shot('beside-'+width+'-'+r.replace(/\//g,'-'));}}
  await route('logbook/setups');
  win.setSize(390,900);await pause();assert.equal(await run('document.documentElement.scrollWidth>innerWidth'),false);await shot('narrow');await route('logbook/compare');await route('logbook');assert.equal(await text('#lw-title'),'Logbook','an empty wall gets its own heading back');
  await key('Escape');await click('#help-open');assert.equal(await run('document.documentElement.scrollWidth>innerWidth'),false);await shot('window-narrow');
  await run("document.querySelector('.help-dialog').close()");for(const [r] of PAGES){await route(r);assert.equal(await run('document.documentElement.scrollWidth>innerWidth'),false,r+' fits a narrow window');}
  assert.deepEqual(errors.filter(e=>!/No handler registered/.test(e)),[]);console.log('Help passed: a pill and a guide on every page and Bench row, F1 and Esc, following, search, calculations, the Help window with its steps, light, wide and narrow.');
 }finally{paddock.disconnect();win.destroy();app.quit();}
}).catch(e=>{console.error(e);app.exit(1);});
