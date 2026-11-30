// Your note and tag on a run, kept apart from the run itself: imported Paddock races stay exactly as they were imported.
// Stored as run-notes-v1.json in Telemetry's profile and included in backups.
const MAX_NOTE=2000,MAX_RUNS=20000,TAGS=['practice','test','club','qualifying','race','endurance'];
 type RunNote={note?:string,tag?:string};
 type RunNotes={version:number,runs:Record<string,RunNote>}; // run id → its note and tag
 function empty(): RunNotes{return {version:1,runs:{}};}
 // any: an entry from the notes file or the page, checked before use.
 function clean(entry: any){
  if(!entry||typeof entry!=='object')throw Error('Invalid run note.');
  const note=typeof entry.note==='string'?entry.note.slice(0,MAX_NOTE):'';const tag=TAGS.includes(entry.tag)?entry.tag:'';
  return note.trim()||tag?{...(note.trim()?{note}:{}),...(tag?{tag}:{})}:null;
 }
 function decode(text: string|null|undefined){
  if(text===null||text===undefined||text==='')return empty();
  const data=JSON.parse(text);
  if(!data||data.version!==1||!data.runs||typeof data.runs!=='object'||Array.isArray(data.runs))throw Error('Unsupported run notes file.');
  const runs: Record<string,RunNote>={};let n=0;
  for(const [id,entry] of Object.entries(data.runs)){if(typeof id!=='string'||id.length>2000)throw Error('Invalid run in the notes file.');const c=clean(entry);if(c){runs[id]=c;if(++n>MAX_RUNS)throw Error('Too many run notes.');}}
  return {version:1,runs};
 }
 function set(data: RunNotes,id: string,changes: RunNote){
  const next: RunNotes={version:1,runs:{...data.runs}};const c=clean({...(next.runs[id]||{}),...changes});
  if(c)next.runs[id]=c;else delete next.runs[id];return next;
 }
 export { decode, set, empty, TAGS, MAX_NOTE };
