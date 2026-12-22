// A test's own folder goes when the test ends, also when it failed (after SlotForge Timing's tests/tidy.cts):
//   const profile=tidy(fs.mkdtempSync(path.join(output,'garage-ui-')));
// In Electron, Windows holds the browser's files until the whole app has gone. What is still there when the test ends is
// left to a small process of its own, which waits for that and then removes the folder.
const fs: typeof import('node:fs')=require('node:fs'),path: typeof import('node:path')=require('node:path'),os: typeof import('node:os')=require('node:os'),{spawn}: typeof import('node:child_process')=require('node:child_process');
const results=path.join(__dirname,'../test-results');
const inside=(parent: string,dir: string)=>{const rel=path.relative(fs.realpathSync(parent),fs.realpathSync(dir));return !!rel&&!rel.startsWith('..')&&!path.isAbsolute(rel);};
const REMOVE=`const fs=require('node:fs'),dir=process.argv[1];let left=120;(function again(){try{fs.rmSync(dir,{recursive:true,force:true});}catch{}if(fs.existsSync(dir)&&left-->0)setTimeout(again,250);})();`;
function tidy(dir: string): string{
 // Only a test's own folder: in test-results or the system's temporary folder, never one of those two itself.
 if(!(fs.existsSync(results)&&inside(results,dir))&&!inside(os.tmpdir(),dir))throw Error('tidy() only removes folders in test-results or the temporary folder: '+dir);
 process.on('exit',()=>{
  try{fs.rmSync(dir,{recursive:true,force:true});}catch{/* Still in use: the process below finishes it. */}
  if(fs.existsSync(dir))try{spawn(process.execPath,['-e',REMOVE,dir],{detached:true,stdio:'ignore',windowsHide:true,cwd:os.tmpdir(),env:{...process.env,ELECTRON_RUN_AS_NODE:'1'}}).unref();}catch{/* A folder left behind is no test failure. */}
 });
 return dir;
}
module.exports=tidy;
export type Exports=typeof tidy;
