import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('paddock',Object.fromEntries(['read','discover','connect','disconnect','forget','sync','watch','rebuild','export','localLibraries','localConnect','localSync','localDisconnect','localForget','localRebuild'].map(name=>[name,(input: unknown)=>ipcRenderer.invoke('paddock:'+name,input)])));

// Setup library and draft files: synchronous, so the library's save rules stay exactly as they were.
contextBridge.exposeInMainWorld('dataFiles',{get:(key: string)=>ipcRenderer.sendSync('data:get',key),set:(key: string,text: string)=>ipcRenderer.sendSync('data:set',{key,text}),remove:(key: string)=>ipcRenderer.sendSync('data:remove',key)});
contextBridge.exposeInMainWorld('backups',Object.fromEntries(['status','now','export','restoreSaved','restoreFile','chooseFolder','clearFolder','openFolder'].map(name=>[name,(input: unknown)=>ipcRenderer.invoke('backups:'+name,input)])));

// Update check (Settings → Updates and the update window); resolves to { ok, value } or { error }.
// Named like every SlotForge app, so renderer/update-ui.ts is the same file as in Circuit.
contextBridge.exposeInMainWorld('slotforgeDesktop',{
  updateCheck:(action: string,payload?: unknown)=>ipcRenderer.invoke('update:action',String(action),payload),
  onUpdateChange:(callback: ()=>void)=>ipcRenderer.on('update:changed',()=>callback())});

contextBridge.exposeInMainWorld('garage',Object.fromEntries(['read','saveCar','saveTrack','saveMotor','remove','photo','reset'].map(name=>[name,(input: unknown)=>ipcRenderer.invoke('garage:'+name,input)])));

contextBridge.exposeInMainWorld('manualLaps',Object.fromEntries(['read','save','delete','import','recover','export'].map(name=>[name,(input: unknown)=>ipcRenderer.invoke('manual-laps:'+name,input)])));
