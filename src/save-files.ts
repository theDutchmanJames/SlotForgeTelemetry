import fs from 'node:fs';
import path from 'node:path';
import type { SaveDialogOptions, SaveDialogReturnValue } from 'electron';
// Every "save as" window starts in the folder that was used last, also after a restart. The same way as SlotForge
// Frame. The page only offers a file; it never learns the folder.

const NAMES: Record<string,string>={'.json':'JSON','.html':'Web page'};
const isFolder=(dir: unknown): dir is string=>{try{return typeof dir==='string'&&path.isAbsolute(dir)&&fs.statSync(dir).isDirectory();}catch{return false;}};
interface SaveOptions{
 /** Telemetry's data folder, where the last folder is kept. */ profile:string;
 /** Where to start when there is no last folder, or it is gone. */ downloads:string;
 ask(options: SaveDialogOptions): Promise<SaveDialogReturnValue>;
}
class SaveFiles{
 declare file:string;declare options:SaveOptions;declare last:unknown;
 /** One window at a time: exporting several setups asks for each in turn. */
 declare queue:Promise<unknown>;
 constructor(options: SaveOptions){
  this.options=options;this.file=path.join(options.profile,'save-folder.json');this.queue=Promise.resolve();
  try{this.last=JSON.parse(fs.readFileSync(this.file,'utf8'))?.folder;}catch{/* No folder yet: Downloads. */}
 }
 folder(){return isFolder(this.last)?this.last:this.options.downloads;}
 remember(folder: string){
  if(folder===this.last)return;this.last=folder;
  // Not being able to keep it only means that the next start begins in Downloads.
  try{fs.writeFileSync(this.file,JSON.stringify({folder}));}catch{/* See above. */}
 }
 /** Asks where a file goes and lets write() put it there. The path, or null when cancelled; the folder is kept only after a save. */
 save(name: string,write: (file: string)=>void,options: Omit<SaveDialogOptions,'defaultPath'>={}): Promise<string|null>{
  const ext=path.extname(name).toLowerCase();
  const turn=this.queue.then(async()=>{
   const {canceled,filePath}=await this.options.ask({...(NAMES[ext]?{filters:[{name:NAMES[ext],extensions:[ext.slice(1)]},{name:'All files',extensions:['*']}]}:{}),properties:['showOverwriteConfirmation'],...options,defaultPath:path.join(this.folder(),name)});
   if(canceled||!filePath)return null;
   write(filePath);this.remember(path.dirname(filePath));return filePath;
  });
  this.queue=turn.catch(()=>{});return turn;
 }
}
export { SaveFiles };
