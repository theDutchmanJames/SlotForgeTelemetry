// Isolated synthetic library: never reads or writes the user's app profile.
const {app,BrowserWindow,dialog}: typeof import('electron')=require('electron'),fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path'),assert: typeof import('node:assert/strict')=require('node:assert/strict');
const tidy: import('./tidy.cts').Exports=require('./tidy.cts');
const output=path.join(__dirname,'../test-results'),profile=path.join(output,'manual-ui-'+Date.now());fs.mkdirSync(profile,{recursive:true});tidy(profile);app.setPath('userData',profile);app.disableHardwareAcceleration();fs.writeFileSync(path.join(profile,'manual-laps-v1.json'),'damaged-original');
app.whenReady().then(async()=>{
 require('../src/storage-ipc.ts').registerStorage(profile,{schedule:false});
 const client=require('../src/paddock-ipc.ts').registerPaddock(profile),win=new BrowserWindow({show:false,width:1280,height:1000,webPreferences:{preload:path.join(__dirname,'../build/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,offscreen:true}}),errors: string[]=[];
 win.webContents.on('console-message',e=>{if(e.level==='error'){errors.push(e.message);console.error('Renderer:',e.message);}});
 const run=(s: string)=>win.webContents.executeJavaScript(s,true).catch(e=>{console.error("Failed script:",s);throw e;}),pause=()=>new Promise(r=>setTimeout(r,150)),click=(s: string)=>run(`document.querySelector(${JSON.stringify(s)}).click()`),set=(id: string,value: unknown)=>run(`{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}`),route=async(hash: string)=>{await run(`location.hash=${JSON.stringify(hash)};void 0`);await pause();};
 try{
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));await pause();await route('library/races');assert.equal(await run('location.hash'),'#laps','the old Race results link lands on the Laps page');
  assert.match(await run("document.getElementById('manual-import').textContent"),/Recover from backup/);
  const restore=async(text: string)=>{await run(`{const transfer=new DataTransfer();transfer.items.add(new File([${JSON.stringify(text)}],'backup.json',{type:'application/json'}));const input=document.getElementById('manual-backup-file');input.files=transfer.files;input.dispatchEvent(new Event('change'));}`);await pause();};
  const recovery=JSON.stringify({format:'slotforge-manual-laps',version:1,id:'ui-recovery',sessions:[]});
  (dialog.showMessageBox as unknown)=async()=>({response:0});await restore(recovery);assert.equal(fs.readFileSync(path.join(profile,'manual-laps-v1.json'),'utf8'),'damaged-original');
  await restore('bad-json');assert.equal(fs.readFileSync(path.join(profile,'manual-laps-v1.json'),'utf8'),'damaged-original');
  (dialog.showMessageBox as unknown)=async()=>({response:1});await restore(recovery);assert.ok(fs.readdirSync(profile).some(f=>f.includes('.unreadable-')));assert.match(await run("document.getElementById('manual-import').textContent"),/Restore backup/);
  await route('laps');assert.equal(await run("document.getElementById('lw-empty').hidden"),false);
  await click('[data-manual-add]');
  assert.equal(await run("document.getElementById('manual-text').value"),'');
  assert.match(await run("document.querySelector('#input-help-manual-text').textContent"),/Not entered/);
  await set('manual-unit','milliseconds');await set('manual-format','numbered');
  assert.equal(await run("document.querySelector('#input-help-manual-text code').textContent"),'1;10235\n2;10187\n3;62345');
  assert.equal(await run("document.getElementById('manual-text').value"),'');
  await set('manual-unit','seconds');await set('manual-format','times');
  await set('manual-name','Notebook <b>practice</b>');await set('manual-car','Porsche');await set('manual-track','Club');await set('manual-source','Handwritten');await set('manual-text','10.235\nnope');await click('#manual-review');assert.match(await run("document.getElementById('manual-message').textContent"),/Line 2/);assert.equal(await run("document.getElementById('manual-save').disabled"),true);
  await set('manual-text','10.235\n10,200\n9.900\n9.850\n10.000\n9.700\n9.650\n9.600\n9.550\n9.500');await click('#manual-review');assert.equal(await run("document.querySelectorAll('#manual-preview-rows tr').length"),10);
  await run("document.querySelector('[data-manual-status=\"1\"]').value='pit';document.querySelector('[data-manual-status=\"1\"]').dispatchEvent(new Event('change',{bubbles:true}))");
  await run("document.getElementById('manual-preview').scrollIntoView({block:'center'})");await pause();fs.writeFileSync(path.join(output,'manual-laps-preview.png'),(await win.webContents.capturePage()).toPNG());
  // A setup value the browser rejects, in the closed optional section: Save opens that section instead of doing nothing.
  await set('manual-pinion','9.5');await run("document.querySelector('#manual-form details').open=false");await click('#manual-save');
  assert.equal(await run("document.querySelector('#manual-form details').open"),true,'the section with the bad value opens');assert.equal(await run("document.getElementById('manual-editor').open"),true);
  await set('manual-pinion','');
  await click('#manual-save');await pause();assert.equal(await run("document.getElementById('manual-editor').open"),false);
  // Saved laps open on the wall, with the run selected; the full lap analysis is one click away.
  assert.equal(await run('location.hash'),'#laps');assert.match(await run("document.getElementById('lw-drawer').textContent"),/Notebook <b>practice<\/b>/);assert.equal(await run("document.querySelectorAll('#lw-drawer b').length>0&&!document.querySelector('#lw-drawer h2 b')"),true,'names are shown as text');
  await click('#lw-detail');await pause();assert.equal(await run('location.hash'),'#laps/run');assert.equal(await run("document.getElementById('race-origin').textContent"),'MANUAL ENTRY');assert.match(await run("document.getElementById('race-stats').textContent"),/9 valid/);assert.match(await run("document.getElementById('race-context').textContent"),/Sequence not confirmed/);assert.equal(await run("document.querySelectorAll('#race-context b').length"),0);assert.match(await run("document.getElementById('race-stints').textContent"),/sums of supplied lap times/);
  await route('laps');assert.equal(await run("document.querySelectorAll('[data-lw-run]').length"),1);await click('#lw-edit');await click('#manual-sequence');await click('#manual-save');await pause();assert.match(await run("document.getElementById('lw-drawer').textContent"),/best 5 in a row 9\.600/);await click('#lw-detail');await pause();assert.match(await run("document.getElementById('race-best-run').textContent"),/9.600 s/);
  await route('laps');await click('#lw-edit');await set('manual-text','1;10.235\n2;10.100\n3;9.900\n4;9.850\n5;10.000\n6;9.700\n7;9.650\n8;9.600\n9;9.550\n10;9.500\n11;9.400');await click('#manual-review');assert.equal(await run("document.querySelector('[data-manual-status=\"1\"]').value"),'pit');await click('#manual-save');await pause();
  const persisted=JSON.parse(fs.readFileSync(path.join(profile,'manual-laps-v1.json'),'utf8'));assert.equal(persisted.sessions[0].revision,3);assert.equal(persisted.sessions[0].values.laps.length,11);assert.equal(persisted.sessions[0].values.laps[1].pit,true);assert.equal(persisted.sessions[0].values.laps[1].durationMs,10100);
  // Back up through the real IPC handler, choosing an isolated test destination.
  const backup=path.join(profile,'backup.json');dialog.showSaveDialog=async()=>({canceled:false,filePath:backup});await route('laps');await click('#manual-export');await pause();assert.equal(JSON.parse(fs.readFileSync(backup,'utf8')).sessions.length,1);
  // A second run enables comparison and history, without any Paddock imports.
  await click('[data-manual-add]');await set('manual-name','Second practice');await set('manual-car','Porsche');await set('manual-track','Club');await set('manual-text','9.2\n9.3\n9.4\n9.5\n9.6');await click('#manual-review');await click('#manual-save');await pause();assert.match(await run("document.getElementById('lw-wall').textContent"),/Second practice/);assert.equal(await run("document.querySelectorAll('[data-lw-run]').length"),2,'both runs share the Porsche · Club · lane 1 wall');
  await click('[data-lw-run]');await pause();await click('#lw-compare');await pause();assert.equal(await run('location.hash'),'#laps/compare');assert.match(await run("document.getElementById('race-compare-findings').textContent"),/Manual entries are user-supplied/);assert.doesNotMatch(await run("document.getElementById('race-compare-context').textContent"),/Same Paddock|Timing source/);
  await route('laps/run');await run("document.getElementById('race-laps').scrollIntoView({block:'start'})");await pause();fs.writeFileSync(path.join(output,'manual-laps-analysis.png'),(await win.webContents.capturePage()).toPNG());
  await route('laps');await click('#lw-delete');await click('#manual-delete-cancel');assert.equal(await run("document.querySelectorAll('[data-lw-run]').length"),2);await click('#lw-delete');await click('#manual-delete-confirm');await pause();assert.equal(await run("document.querySelectorAll('[data-lw-run]').length"),1);
  // Import the already backed-up session: it is either present or restored, never duplicated.
  const imported=await run(`window.manualLaps.import(${JSON.stringify(fs.readFileSync(backup,'utf8'))})`);assert.equal(imported.ok,true);
  await win.reload();await pause();await route('laps');assert.equal(await run("document.querySelectorAll('[data-lw-run]').length"),imported.value.data.sessions.length);
  // A fifth-of-a-millisecond mean difference must not display a coloured zero.
  const template=imported.value.data.sessions[0].values;
  for(const [name,first]of [['Precision A',10000],['Precision B',9999]]){const values={...template,name,sequenceConfirmed:true,laps:Array.from({length:5},(_,i)=>({number:i+1,durationMs:i?10000:first,valid:true,pit:false}))};assert.equal((await run(`window.manualLaps.save({values:${JSON.stringify(values)}})`)).ok,true);}
  await win.reload();await pause();await route('laps/compare');
  for(const [id,name]of [['race-compare-a','Precision A'],['race-compare-b','Precision B']])await run(`{const e=document.getElementById('${id}');e.value=[...e.options].find(o=>o.textContent.includes('${name}')).value;e.dispatchEvent(new Event('change'));}`);
  await click('#race-confirm-driver');assert.deepEqual(await run("{const row=[...document.querySelectorAll('#race-comparison tbody tr')].find(r=>r.firstElementChild.textContent==='Average lap');[row.lastElementChild.textContent,row.lastElementChild.className]}"),['0.000 s','']);
  await route('laps');
  win.setSize(390,900);await click('[data-manual-add]');await pause();assert.equal(await run('document.documentElement.scrollWidth>innerWidth'),false);assert.equal(await run("document.getElementById('manual-editor').scrollWidth>document.getElementById('manual-editor').clientWidth"),false);fs.writeFileSync(path.join(output,'manual-laps-mobile.png'),(await win.webContents.capturePage()).toPNG());
  await click('#manual-cancel');await run("document.querySelector('[data-tone-choice=light]').click()");await click('[data-manual-add]');await pause();fs.writeFileSync(path.join(output,'manual-laps-light.png'),(await win.webContents.capturePage()).toPNG());
  assert.deepEqual(errors,[]);console.log('Manual entry, invalid input, preview, flags, persistence, the Laps wall, edit and delete from the run, analysis, comparison, backup, delete, reload, themes and mobile layout passed.');
 }finally{client.disconnect();win.destroy();app.quit();}
}).catch(e=>{console.error(e);app.exit(1);});
