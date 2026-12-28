import { app, dialog } from 'electron';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SaveFiles } from './save-files.ts';
// The app's save windows: one memory of the last folder per profile, shared by the exports and the page's downloads.
const savers=new Map<string,SaveFiles>();
function saveFiles(profile: string){
 let saver=savers.get(profile);
 if(!saver){saver=new SaveFiles({profile,downloads:app.getPath('downloads'),ask:options=>dialog.showSaveDialog(options)});savers.set(profile,saver);}
 return saver;
}
// Setup files, setup sheets and reports are downloads of the page. They go to a temporary file first, because Electron
// would open the windows of several downloads at once, before the first folder is chosen.
function saveDownloads(session: Electron.Session,profile: string){
 const failed=(name: string,message='')=>dialog.showErrorBox('The file could not be saved',[name,message].filter(Boolean).join('\n\n'));
 session.on('will-download',(_event,item)=>{
  const name=item.getFilename(),temp=path.join(app.getPath('temp'),`slotforge-telemetry-${crypto.randomUUID()}.tmp`);item.setSavePath(temp);
  item.once('done',async(_e,state)=>{
   try{if(state==='completed')await saveFiles(profile).save(name,file=>fs.copyFileSync(temp,file));else if(state==='interrupted')failed(name);}
   catch(e){failed(name,(e as Error).message);}
   finally{fs.rmSync(temp,{force:true});}
  });
 });
}
export { saveFiles, saveDownloads };
