import { ipcMain, dialog, shell, app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DataFiles } from './data-files.ts';
import { Backups, recover } from './backups.ts';
import { saveFiles } from './save-dialog.ts';
import type { CheckedBackup } from './backups.ts';
// Setup files and backups for the renderer. Only the app's own page may call these.

const page=()=>pathToFileURL(path.join(import.meta.dirname,'../renderer/index.html')).href;
const trusted=(event: Electron.IpcMainEvent|Electron.IpcMainInvokeEvent)=>event.senderFrame&&event.senderFrame===event.sender.mainFrame&&event.senderFrame.url.split('#')[0]===page();
// confirm stands in for the restore question in tests: it resolves to the index of the chosen button.
function registerStorage(profile: string,{version='0.0.0',relaunch=()=>{const portable=process.env.PORTABLE_EXECUTABLE_FILE;app.relaunch(portable?{execPath:portable,args:[]}:undefined);app.exit(0);},schedule=true,confirm=null}: {version?: string; relaunch?: ()=>void; schedule?: boolean; confirm?: ((options: Electron.MessageBoxOptions)=>Promise<number>)|null}={}){
 recover(profile);// Also done by main.cjs before anything opens; here for test harnesses.
 const files=new DataFiles(profile),backups=new Backups(profile,{version});
 // k, p: what the page sent (any: unchecked; DataFiles.file() rejects unknown keys and set() non-text).
 // Synchronous on purpose: the library keeps its synchronous rules; files are small and local.
 for(const [name,fn] of Object.entries({get:(k: any)=>files.get(k),set:(p: any)=>files.set(p?.key,p?.text),remove:(k: any)=>files.remove(k)}))
  ipcMain.on('data:'+name,(event,input)=>{if(!trusted(event)){event.returnValue={ok:false,error:'Unsupported caller.'};return;}try{event.returnValue={ok:true,value:fn(input)};}catch(e){event.returnValue={ok:false,error:String((e as Error).message).slice(0,500)};}});
 const ask=confirm||(async(options)=>(await dialog.showMessageBox(options)).response);
 const restore=async(checked: CheckedBackup)=>{
  const when=new Date(checked.createdAt).toLocaleString();
  const answer=await ask({type:'warning',title:'Restore this backup?',message:`Replace all Telemetry data with the backup from ${when}?`,detail:`It contains: ${checked.contents.map(c=>c.label).join(', ')||'nothing'}.\n\nYour current data is saved as a "before restore" backup first, so this can be undone. Telemetry restarts afterwards.`,buttons:['Cancel','Restore and restart'],defaultId:0,cancelId:0});
  if(answer!==1)return {cancelled:true};
  let result;try{result=backups.restore(checked);}catch(e){if((e as Error).partial)setTimeout(relaunch,1500);throw e;}
  setTimeout(relaunch,50);return {restored:true,...result};
 };
 const handlers={
  status:()=>backups.status(),
  now:()=>{const r=backups.write(backups.dir,'manual','manual');return {...backups.status(),created:path.basename(r.file)};},
  export:async()=>{const saved=await saveFiles(profile).save(`SlotForge-Telemetry-backup-${new Date().toISOString().slice(0,10)}.json`,file=>fs.writeFileSync(file,backups.bundle('export').text),{title:'Back up all Telemetry data',filters:[{name:'Telemetry backup',extensions:['json']}]});return saved?{saved:path.basename(saved)}:{cancelled:true};},
  restoreSaved:(name: string)=>{if(!backups.list().some(b=>b.name===name))throw Error('That backup no longer exists.');return restore(backups.readFile(path.join(backups.dir,name)));},
  restoreFile:async()=>{const r=await dialog.showOpenDialog({title:'Restore a Telemetry backup',properties:['openFile'],filters:[{name:'Telemetry backup',extensions:['json']}]});if(r.canceled||!r.filePaths[0])return {cancelled:true};return restore(backups.readFile(r.filePaths[0]));},
  chooseFolder:async()=>{const r=await dialog.showOpenDialog({title:'Also copy automatic backups to…',properties:['openDirectory','createDirectory']});if(r.canceled||!r.filePaths[0])return backups.status();backups.settings.extraFolder=r.filePaths[0];backups.settings.lastHash=null;backups.saveSettings();backups.auto();return backups.status();},
  clearFolder:()=>{backups.settings.extraFolder=null;backups.settings.lastError='';backups.saveSettings();return backups.status();},
  openFolder:async()=>{fs.mkdirSync(backups.dir,{recursive:true});const error=await shell.openPath(backups.dir);if(error)throw Error(error);return true;}
 };
 for(const [name,fn] of Object.entries(handlers))ipcMain.handle('backups:'+name,async(event,input)=>{if(!trusted(event))return {ok:false,error:'Unsupported caller.'};try{return {ok:true,value:await fn(input)};}catch(e){return {ok:false,error:String((e as Error).message).slice(0,1000)};}});
 // Automatic backups: shortly after start (captures the previous session), hourly with a 12-hour gap, and when quitting.
 const timers: ReturnType<typeof setTimeout>[]=[];
 if(schedule){timers.push(setTimeout(()=>backups.auto(),15000),setInterval(()=>backups.auto({minHours:12}),3600000));app.on('before-quit',()=>backups.auto());}
 return {files,backups,dispose(){timers.forEach(t=>clearTimeout(t));}};
}
export { registerStorage };
