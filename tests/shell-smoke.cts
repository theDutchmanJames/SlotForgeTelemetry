// Exercise the actual main process without accessing the user's application profile.
const {app,BrowserWindow,dialog,shell}: typeof import('electron')=require('electron');
const path: typeof import('node:path')=require('node:path'),fs: typeof import('node:fs')=require('node:fs'),assert: typeof import('node:assert/strict')=require('node:assert/strict'),{spawn}: typeof import('node:child_process')=require('node:child_process');
const output=path.join(__dirname,'../test-results');fs.mkdirSync(output,{recursive:true});
// The second copy this suite starts uses the first one's profile, and leaves removing it to the first.
const tidy: import('./tidy.cts').Exports=require('./tidy.cts');
const profile=process.env.SLOTFORGE_SHELL_PROFILE||tidy(fs.mkdtempSync(path.join(output,'shell-app-data-')));
app.setPath('appData',profile);app.disableHardwareAcceleration();
app.on('browser-window-created',(_event,win)=>win.hide());
// Links the page opens would go to the user's real browser: record them instead.
const opened: string[]=[];shell.openExternal=async url=>{opened.push(url);};
require('../build/main.cjs'); // the built main process, as the app runs it (npm run build first)
if(!process.argv.includes('--second')){
  const watchdog=setTimeout(()=>{console.error('Desktop shell check timed out');app.exit(1);},30000);
  app.whenReady().then(async()=>{
    try{
      const win=BrowserWindow.getAllWindows()[0];assert.ok(win);
      await new Promise<void>((resolve,reject)=>{win.webContents.once('did-finish-load',resolve);win.webContents.once('did-fail-load',(_event,code,message)=>reject(Error(code+': '+message)));});
      const preferences=(win.webContents as import('electron').WebContents&{getLastWebPreferences(): import('electron').WebPreferences}).getLastWebPreferences();
      assert.equal(preferences.sandbox,true);assert.equal(preferences.contextIsolation,true);assert.equal(preferences.nodeIntegration,false);
      assert.ok(app.getPath('userData').startsWith(profile));
      assert.equal(await win.webContents.executeJavaScript('typeof require'),'undefined');
      assert.equal(await win.webContents.executeJavaScript('Notification.requestPermission()',true),'denied');
      await win.webContents.executeJavaScript("window.open('https://example.com');void 0;");
      assert.equal(BrowserWindow.getAllWindows().length,1);assert.deepEqual(opened,['https://example.com/'],'the link goes to the browser, not a new window');
      // Exports: the first window starts in Downloads, the next ones (a download or an export) in the folder used last.
      const folder=path.join(profile,'my setups'),exportPath=path.join(folder,'setup-export.json'),asked: string[]=[];fs.mkdirSync(folder);
      dialog.showSaveDialog=(async(o: import('electron').SaveDialogOptions)=>{asked.push(path.dirname(o.defaultPath!));return {canceled:asked.length>1,filePath:asked.length>1?'':exportPath};}) as typeof dialog.showSaveDialog;
      const kept=path.join(app.getPath('userData'),'save-folder.json'),until=async(ok: ()=>boolean)=>{while(!ok())await new Promise(r=>setTimeout(r,50));}; // the watchdog ends a wait that never comes true
      await win.webContents.executeJavaScript("document.querySelector('#save-setup').click()");await until(()=>fs.existsSync(kept));
      assert.equal(JSON.parse(fs.readFileSync(exportPath,'utf8')).format,'slotforge-calculator');assert.equal(JSON.parse(fs.readFileSync(kept,'utf8')).folder,folder);
      await win.webContents.executeJavaScript("document.querySelector('#save-setup').click()");await until(()=>asked.length===2);
      await win.webContents.executeJavaScript('window.backups.export()');assert.deepEqual(asked,[app.getPath('downloads'),folder,folder]);
      const second=new Promise(resolve=>app.once('second-instance',resolve));
      const child=spawn(process.execPath,[__filename,'--second'],{windowsHide:true,stdio:'ignore',env:{...process.env,SLOTFORGE_SHELL_PROFILE:profile}});
      const exit=new Promise<void>((resolve,reject)=>{child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(Error('Second process exit '+code)));});
      await Promise.all([second,exit]);assert.equal(BrowserWindow.getAllWindows().length,1);
      console.log('Desktop shell passed: isolated profile, sandbox, no Node access, denied permissions/windows, setup download, save windows in the last folder, one app instance.');
      clearTimeout(watchdog);app.exit(0);
    }catch(error){console.error(error);clearTimeout(watchdog);app.exit(1);}
  });
}
