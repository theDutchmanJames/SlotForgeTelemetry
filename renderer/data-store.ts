// Where the setup library, active setup and workbench draft live.
// Desktop app: plain files in Telemetry's profile (backed up with everything else).
// Browser preview or older test harness without the bridge: the window's localStorage, as before.
export const DataStore=(()=>{
  const FILES: Record<string,string>={'slotforge.telemetry.library.v1':'library','slotforge.telemetry.library.active.v1':'active','slotforge.calculator.workspace.v1':'workspace','slotforge.telemetry.runnotes.v1':'runnotes'};
  const bridge=typeof window!=='undefined'&&window.dataFiles?window.dataFiles:null;
  let migrated=false;
  function call(name: keyof Window['dataFiles'],...args: string[]){const r=((bridge as NonNullable<typeof bridge>)[name] as (...args: string[])=>any)(...args);if(!r?.ok){const e=Error(r?.error||'Could not use the data file.');e.name='DataFileError';throw e;}return r.value;} // only called once bridge is checked
  // One-time copy from localStorage. Copied as-is (even unreadable data, so recovery can still offer it);
  // the localStorage copy is left in place as a safety net for older Telemetry versions.
  const MIGRATED='slotforge.telemetry.files-migrated.v1';
  function migrate(){
    if(migrated||!bridge)return;migrated=true;
    try{if(localStorage.getItem(MIGRATED)==='1')return;}catch{/* Then migrate as before. */}
    let ok=true;
    for(const [key,file] of Object.entries(FILES)){try{if(call('get',file)===null){const old=localStorage.getItem(key);if(old!==null)call('set',file,old);}}catch{ok=false;/* Reported on first real use; tried again next time. */}}
    if(ok)try{localStorage.setItem(MIGRATED,'1');}catch{/* Harmless: the copy only fills missing files. */}
  }
  return {
    fileBacked:!!bridge,
    getItem(key: string): string|null{if(!bridge||!FILES[key])return localStorage.getItem(key);migrate();return call('get',FILES[key]);},
    setItem(key: string,value: string){if(!bridge||!FILES[key])return localStorage.setItem(key,value);migrate();call('set',FILES[key],String(value));},
    removeItem(key: string){if(!bridge||!FILES[key])return localStorage.removeItem(key);migrate();call('remove',FILES[key]);}
  };
})();
