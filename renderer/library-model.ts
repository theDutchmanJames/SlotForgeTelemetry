import * as C from './calculator-model.ts';

  const LIMIT=500,MAX_BYTES=4000000;
  // Checking a setup runs every workshop and chassis calculation, and the library checks all its setups on every read and
  // save. Setups that were already checked are remembered by their exact contents (values are plain text and numbers).
  type Setup=ReturnType<typeof C.cleanSetup>;
  /** One saved setup in the library, as entry() returns it. */
  type LibraryEntry={id:string;setup:Setup;notes:string;createdAt:string;updatedAt:string;favourite?:boolean};
  const checked=new Map<string,Setup>();
  function cleanSetup(setup: unknown){
    let key: string;try{key=JSON.stringify(setup);}catch{return C.cleanSetup(setup);}
    const hit=checked.get(key);if(hit)return {...hit};
    const out=C.cleanSetup(setup);if(checked.size>=2000)checked.clear();checked.set(key,{...out});
    // A checked setup is already clean, so it reads back the same when the saved file is opened again.
    checked.set(JSON.stringify(out),{...out});return out;
  }
  function name(value: unknown) {
    if(typeof value!=='string'||!value.trim()||value.trim().length>100)throw Error('Give the setup a name (1–100 characters).');
    return value.trim();
  }
  // any: an entry from a backup file or the page, checked field by field below.
  function entry(value: any): LibraryEntry {
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid library entry.');
    if(typeof value.id!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(value.id))throw Error('Invalid library identifier.');
    for(const key of ['createdAt','updatedAt'])if(typeof value[key]!=='string'||!Number.isFinite(Date.parse(value[key])))throw Error('Invalid library date.');
    if(typeof value.notes!=='string'||value.notes.length>2000)throw Error('Notes must be at most 2,000 characters.');
    const setup=cleanSetup(value.setup);setup.name=name(setup.name);
    if(value.favourite!==undefined&&typeof value.favourite!=='boolean')throw Error('Invalid favourite mark.');
    return {id:value.id,setup,notes:value.notes,createdAt:value.createdAt,updatedAt:value.updatedAt,...(value.favourite?{favourite:true}:{})};
  }
  function clean(entries: unknown) {
    if(!Array.isArray(entries)||entries.length>LIMIT)throw Error('The library can hold up to 500 setups.');
    const result=entries.map(entry);
    if(new Set(result.map(e=>e.id)).size!==result.length)throw Error('Duplicate library identifiers.');
    return result;
  }
  function decode(text: unknown) {
    if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)throw Error('Choose a library backup smaller than 4 MB.');
    const data=JSON.parse(text);
    if(data?.format!=='slotforge-telemetry-library'||data.version!==1)throw Error('This is not a SlotForge Telemetry library backup.');
    return clean(data.entries);
  }
  function encode(entries: LibraryEntry[]) {
    // Compact: indented, a setup takes half as much room again, and 500 of them would not fit.
    const text=JSON.stringify({format:'slotforge-telemetry-library',version:1,entries:clean(entries)});
    if(new TextEncoder().encode(text).length>MAX_BYTES)throw Error('The library exceeds 4 MB. Shorten notes or export and remove entries before adding more.');
    return text;
  }
  /**
   * Adds a setup, or replaces the one with this id.
   * @param entries The library as it is.
   * @param change id to replace an entry, newId for a new one.*/
  function save(entries: any[],{id,setup,notes='',now,newId}: { id?: string|null; setup: Record<string,any>; notes?: string; now: string; newId?: string; }) {
    const list=clean(entries),existing=id?list.find(e=>e.id===id):null;
    if(id&&!existing)throw Error('This saved setup no longer exists. Save a new copy instead.');
    const next=entry({id:existing?.id||newId,setup,notes,createdAt:existing?.createdAt||now,updatedAt:now,favourite:existing?.favourite});
    return clean(existing?list.map(e=>e.id===id?next:e):[next,...list]);
  }
  function rename(entries: LibraryEntry[],id: string,label: string,now: string) {
    const item=entries.find(e=>e.id===id);if(!item)throw Error('This saved setup no longer exists.');
    return save(entries,{id,setup:{...item.setup,name:name(label)},notes:item.notes,now});
  }
  function duplicate(entries: LibraryEntry[],id: string,newId: string,now: string) {
    const item=entries.find(e=>e.id===id);if(!item)throw Error('This saved setup no longer exists.');
    return save(entries,{setup:{...item.setup,name:item.setup.name.slice(0,93)+' (copy)'},notes:item.notes,newId,now});
  }
  function remove(entries: LibraryEntry[],id: string) {
    const list=clean(entries);if(!list.some(e=>e.id===id))throw Error('This saved setup no longer exists.');
    return list.filter(e=>e.id!==id);
  }
  // A favourite star: not an edit, so the saved date stays.
  function star(entries: LibraryEntry[],id: string,on: boolean){const list=clean(entries);if(!list.some(e=>e.id===id))throw Error('This saved setup no longer exists.');return clean(list.map(e=>e.id===id?{...e,favourite:!!on}:e));}
  function merge(entries: LibraryEntry[],incoming: LibraryEntry[],makeId: ()=>string) {return clean([...clean(incoming).map(e=>({...e,id:makeId()})),...clean(entries)]);}
  function search(entries: LibraryEntry[],query='',sort='recent') {
    const q=query.trim().toLocaleLowerCase();
    return entries.filter(e=>(e.setup.name+' '+e.notes).toLocaleLowerCase().includes(q)).sort(sort==='name'?(a,b)=>a.setup.name.localeCompare(b.setup.name):(a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)||a.setup.name.localeCompare(b.setup.name));
  }
  export { LIMIT, MAX_BYTES, name, entry, clean, decode, encode, save, rename, duplicate, remove, star, merge, search };
  export type { LibraryEntry };
