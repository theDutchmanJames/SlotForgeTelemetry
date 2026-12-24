

import { ipcMain, dialog } from 'electron';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { PaddockClient } from './paddock-client.ts';
import { LocalHistoryClient } from './paddock-local.ts';
import { SharedLibraryReader } from './shared-library-reader.ts';
import { GarageStore } from './garage-store.ts';
import * as discovery from './paddock-discovery.ts';
import { ManualLapsStore, readBackup } from './manual-laps-store.ts';
// localFolder, scan and libraryRoot exist for tests only: the app always uses Paddock's per-user discovery folder,
// the network, and the shared library's per-user registration folder.
function registerPaddock(profile: string,{localFolder,scan=discovery.scan,libraryRoot}: { localFolder?: string; scan?: typeof discovery.scan; libraryRoot?: string }={}){
 const client=new PaddockClient(path.join(profile,'paddock-results-v1.json'));let scanning: ReturnType<typeof discovery.scan>|null=null;
 const local=new LocalHistoryClient(path.join(profile,'paddock-shared-history-v1.json'),{folder:localFolder,library:new SharedLibraryReader(profile,{root:libraryRoot})});
 // One combined race library: a collection read on this computer (both formats) replaces its older network import.
 const combined=(view: ReturnType<PaddockClient['view']>)=>{const localHosts=local.hosts(),ids=new Set(localHosts.map(h=>h.id));return {...view,data:{version:1,hosts:[...localHosts,...view.data.hosts.filter(h=>!ids.has(h.id))]},local:local.status()};};
 const withLocal=(value: object)=>({...combined(client.view()),...value,local:local.status()});
 // p (here and in the garage and manual lap handlers): what the page sent (any: unchecked; each store checks it).
 const handlers={read:()=>combined(client.view()),
  localLibraries:()=>local.libraries(),localConnect:(p: any)=>local.connect({databaseId:p?.databaseId,via:p?.via}).then(()=>withLocal({})),localSync:()=>local.sync().then(r=>withLocal({imported:r})),
  localDisconnect:()=>{local.disconnect();return withLocal({});},localForget:()=>{local.forget();return withLocal({});},
  localRebuild:async()=>{const answer=await dialog.showMessageBox({type:'warning',title:'Rebuild races from Paddock on this computer?',message:'Archive the unreadable saved races and import them again?',detail:'The original file is kept beside the new one. Setups, manual laps and network imports are unaffected.',buttons:['Cancel','Archive and rebuild'],defaultId:0,cancelId:0});if(answer.response===1)local.rebuild();return withLocal({});},discover:()=>scanning||(scanning=scan({duration:3000}).finally(()=>scanning=null)),connect:(p: any)=>client.connect(p).then(combined),disconnect:()=>combined(client.disconnect()),forget:()=>combined(client.forget()),sync:()=>client.sync().then(combined),watch:()=>client.watch(),
  rebuild:async()=>{const answer=await dialog.showMessageBox({type:'warning',title:'Rebuild unreadable race-result cache?',message:'Archive the unreadable cache and start a fresh race-result library?',detail:'The original file will be kept beside the cache. Saved calculator setups are unaffected. Reconnect and import from Paddock afterwards.',buttons:['Cancel','Archive and rebuild'],defaultId:0,cancelId:0});return combined(answer.response===1?client.rebuild():client.view());},
  // The cache's own version (also 1) replaces version:1 in the export; Partial only tells TypeScript that this is expected.
  export:async()=>{if(client.loadError)throw Error(client.loadError);const result=await dialog.showSaveDialog({title:'Export imported race results',defaultPath:'SlotForge-race-results.json',filters:[{name:'JSON',extensions:['json']}]});if(result.canceled)return {cancelled:true};fs.writeFileSync(result.filePath,JSON.stringify({format:'slotforge-telemetry-results',version:1,exportedAt:new Date().toISOString(),...client.data as Partial<typeof client.data>},null,2));return {saved:true};}
 };
 for(const [name,fn]of Object.entries(handlers))ipcMain.handle('paddock:'+name,async(event,input)=>{
  if(!event.senderFrame||event.senderFrame!==event.sender.mainFrame||event.senderFrame.url.split('#')[0]!==pathToFileURL(path.join(import.meta.dirname,'../renderer/index.html')).href)return {ok:false,error:'Unsupported caller.'};
  try{return {ok:true,value:await fn(input)};}catch(e){return {ok:false,connection:client.view().connection,local:local.status(),...((e as Error).choices?{choices:(e as Error).choices}:{}),error:(e as Error).name==='AbortError'||(e as Error).name==='TimeoutError'?'Connection cancelled or timed out. Existing imports are unchanged.':String((e as Error).message).slice(0,2000)};}
 });
 // Garage: Telemetry's own cars and tracks, plus the read-only Paddock car catalogue.
 const garage=new GarageStore(path.join(profile,'garage-v1.json'));
 const garageView=()=>({local:garage.view(),paddock:local.carsView()});
 const garageHandlers={read:garageView,saveCar:(p: any)=>{garage.saveCar(p);return garageView();},saveTrack:(p: any)=>{garage.saveTrack(p);return garageView();},saveMotor:(p: any)=>{garage.saveMotor(p);return garageView();},
  remove:(p: any)=>{garage.remove(p?.kind,p?.id);return garageView();},photo:(hash: any)=>local.photo(hash),
  reset:async()=>{const answer=await dialog.showMessageBox({type:'warning',title:'Reset the garage?',message:'Archive the unreadable garage file and start an empty garage?',detail:'The original file is kept beside the new one. Setups, laps and Paddock cars are unaffected.',buttons:['Cancel','Archive and reset'],defaultId:0,cancelId:0});if(answer.response===1)garage.reset();return garageView();}};
 for(const [name,fn]of Object.entries(garageHandlers))ipcMain.handle('garage:'+name,async(event,input)=>{
  if(!event.senderFrame||event.senderFrame!==event.sender.mainFrame||event.senderFrame.url.split('#')[0]!==pathToFileURL(path.join(import.meta.dirname,'../renderer/index.html')).href)return {ok:false,error:'Unsupported caller.'};
  try{return {ok:true,value:await fn(input)};}catch(error){return {ok:false,error:String((error as Error).message).slice(0,2000)};}
 });
 const manual=new ManualLapsStore(path.join(profile,'manual-laps-v1.json'));
 const manualHandlers={read:()=>manual.view(),save:(p: any)=>manual.save(p),delete:(p: any)=>manual.delete(p),import:(p: any)=>manual.importBackup(p),recover:async(p: any)=>{readBackup(p);if(!manual.error)throw Error('The library is readable. Use Restore backup to merge sessions.');const answer=await dialog.showMessageBox({type:'warning',title:'Recover manual lap library?',message:'Archive the unreadable library and restore this backup?',detail:'The unreadable original will be kept beside the library. Only sessions in the selected backup will be restored. Paddock imports and calculator setups are unaffected.',buttons:['Cancel','Archive and restore'],defaultId:0,cancelId:0});return answer.response===1?manual.recoverBackup(p):{cancelled:true};},export:async()=>{const result=await dialog.showSaveDialog({title:'Export manual lap library',defaultPath:manual.error?'SlotForge-manual-laps-unreadable.json':'SlotForge-manual-laps.json',filters:[{name:'JSON',extensions:['json']}]});if(result.canceled)return {cancelled:true};if(manual.error)fs.copyFileSync(manual.file,result.filePath);else fs.writeFileSync(result.filePath,JSON.stringify(manual.data,null,2));return {saved:true};}};
 for(const [name,fn]of Object.entries(manualHandlers))ipcMain.handle('manual-laps:'+name,async(event,input)=>{
  if(!event.senderFrame||event.senderFrame!==event.sender.mainFrame||event.senderFrame.url.split('#')[0]!==pathToFileURL(path.join(import.meta.dirname,'../renderer/index.html')).href)return {ok:false,error:'Unsupported caller.'};
  try{return {ok:true,value:await fn(input)};}catch(error){return {ok:false,error:String((error as Error).message).slice(0,2000)};}
 });
 return {client,local,disconnect(){client.disconnect();local.disconnect();}};
}
export { registerPaddock };
