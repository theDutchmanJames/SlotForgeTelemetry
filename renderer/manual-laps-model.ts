const MAX_LAPS=10000,MAX_TEXT=1024*1024;
 type ManualLap={number:number;durationMs:number;valid:boolean;pit:boolean};
 function check(ok: unknown,message: string): asserts ok{if(!ok)throw Error(message);}
 function text(value: unknown,name: string,max=200,required=true){check(typeof value==='string'&&value.length<=max,`${name} must be text of at most ${max} characters.`);const result=value.trim();check(!required||result,`Enter ${name.toLowerCase()}.`);return result;}
 function duration(value: unknown,unit='seconds'){
  const s=String(value).trim();let ms: number;
  if(unit==='milliseconds'){check(/^\d+$/.test(s),'Use whole milliseconds, for example 10235.');ms=Number(s);}
  else{check(unit==='seconds','Choose seconds or milliseconds.');const match=/^(?:(\d+):)?(\d+)(?:[.,](\d{1,3}))?$/.exec(s);check(match,'Use seconds (10.235) or minutes:seconds (1:02.345), with at most three decimals.');check(!match[1]||Number(match[2])<60,'Seconds after a colon must be below 60.');ms=(Number(match[1]||0)*60+Number(match[2]))*1000+Number((match[3]||'').padEnd(3,'0'));}
  check(Number.isSafeInteger(ms)&&ms>0&&ms<=86400000,'A lap must be greater than zero and at most 24 hours.');return ms;
 }
 function parse(raw: unknown,{unit='seconds',format='times'}: {unit?: string; format?: string}={}){
  check(typeof raw==='string'&&raw.length<=MAX_TEXT,'Paste no more than 1 MiB of lap text.');check(['times','numbered'].includes(format),'Choose a supported column format.');
  const laps: ManualLap[]=[];let previous=0,total=0;
  for(const [index,line]of raw.replace(/^\uFEFF/,'').split(/\r?\n/).entries()){
   const s=line.trim();if(!s)continue;
   try{let number=laps.length+1,value=s;
    if(format==='numbered'){const columns=s.split(/[\t;]/).map(v=>v.trim());if(!laps.length&&columns.length===2&&/^lap(?: number)?$/i.test(columns[0])&&/^(?:time|lap time)$/i.test(columns[1]))continue;check(columns.length===2,'Use two columns separated by a tab or semicolon: lap number;time.');check(/^\d+$/.test(columns[0]),'Lap numbers must be positive whole numbers.');number=Number(columns[0]);value=columns[1];}
    else if(!laps.length&&/^(?:time|lap time)$/i.test(s))continue;
    check(Number.isSafeInteger(number)&&number>previous&&number<=1000000,'Lap numbers must increase, without duplicates (maximum 1,000,000).');
    const durationMs=duration(value,unit);total+=durationMs;check(total<=604800000,'The sum of lap durations cannot exceed seven days.');check(laps.length<MAX_LAPS,'Maximum 10,000 laps per manual session.');
    laps.push({number,durationMs,valid:true,pit:false});previous=number;
   }catch(error){throw Error(`Line ${index+1}: ${(error as Error).message}`);}
  }
  check(laps.length>0,'Enter at least one lap time.');return laps;
 }
 // any: a session from the page or from a saved file, checked field by field below.
 function normalize(input: any){
  check(input&&typeof input==='object','Enter a manual session.');
  const startedAt=text(input.startedAt,'Session date',24);check(Number.isFinite(Date.parse(startedAt))&&new Date(startedAt).toISOString()===startedAt,'Choose a valid session date and time.');
  check(['practice','qualifying','race','endurance'].includes(input.type),'Choose a session type.');check(Number.isInteger(input.lane)&&input.lane>=1&&input.lane<=64,'Lane must be between 1 and 64.');
  check(input.lengthM===null||Number.isFinite(input.lengthM)&&input.lengthM>0&&input.lengthM<=100000,'Track lane length must be positive, or left blank.');check(typeof input.sequenceConfirmed==='boolean','Specify whether the lap sequence is confirmed.');
  check(Array.isArray(input.laps)&&input.laps.length>0&&input.laps.length<=MAX_LAPS,'Enter between 1 and 10,000 laps.');
  let previous=0,total=0;const laps: ManualLap[]=input.laps.map((l: any/* a lap before its checks */)=>{check(l&&Number.isSafeInteger(l.number)&&l.number>previous&&l.number<=1000000,'Lap numbers must increase without duplicates.');check(Number.isSafeInteger(l.durationMs)&&l.durationMs>0&&l.durationMs<=86400000,'Invalid lap duration.');check(typeof l.valid==='boolean'&&typeof l.pit==='boolean','Invalid lap inclusion flags.');total+=l.durationMs;previous=l.number;return {number:l.number,durationMs:l.durationMs,valid:l.valid,pit:l.pit};});check(total<=604800000,'Total lap duration cannot exceed seven days.');
  const technical: Record<string,string>={};for(const key of ['pinion','gear','rearDiameter','weight','ratedRpm']){const value=input.technical?.[key]??'';technical[key]=text(value,key,100,false);if(technical[key]){const n=Number(technical[key]);check(/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(technical[key])&&Number.isFinite(n)&&n>0,`${key} must be a positive number, or left blank.`);if(key==='pinion'||key==='gear')check(Number.isInteger(n)&&n<=999999,`${key} must be a whole tooth count from 1 to 999999.`);}}
  return {name:text(input.name,'Session name'),car:text(input.car,'Car name'),track:text(input.track,'Track name'),driver:text(input.driver||'Unknown driver','Driver'),source:text(input.source||'Manual entry','Data source'),notes:text(input.notes||'','Notes',2000,false),startedAt,type:input.type,lane:input.lane,lengthM:input.lengthM,sequenceConfirmed:input.sequenceConfirmed,technical,laps};
 }
 /** One saved manual session (src/manual-laps-store.ts, ManualSession). */
 type ManualRecord={id:string;carId:string;trackId:string;revision:number;createdAt:string;updatedAt:string;contentHash:string;fromRun?:string;values:ReturnType<typeof normalize>};
 // library! below: sessions is empty unless there is a library.
 function runs(library: {id:string;sessions:ManualRecord[]}|null|undefined){
  return (library?.sessions||[]).map(record=>{
   const v=record.values,id=JSON.stringify(['manual',library!.id,record.id]);let elapsed=0;
   const laps=v.laps.map((l,i)=>({...l,id:'lap-'+i,stintId:'entered',heatId:'entered',endedAtMs:elapsed+=l.durationMs,recordEligible:l.valid&&!l.pit,reason:l.pit?'Marked as pit by user':l.valid?'':'Excluded by user',sequenceKnown:v.sequenceConfirmed}));
   return {id,entryKind:'manual',manualId:record.id,fromRun:record.fromRun||'',hostId:'manual-'+library!.id,hostName:'Manual lap library',sourceId:'manual',sourceName:v.source,sessionId:record.id,sessionName:v.name,participantId:'entered',carId:record.carId,car:v.car,trackId:record.trackId,track:v.track,lane:v.lane,laneLengthM:v.lengthM,driverId:'entered',driver:v.driver,type:v.type,startedAt:v.startedAt,syncedAt:record.updatedAt,revision:record.revision,contentHash:record.contentHash,sequenceConfirmed:v.sequenceConfirmed,notes:v.notes,configuration:{capturedAt:record.updatedAt,technical:v.technical,components:[]},adjustments:[],standing:null,stints:[{id:'entered',heatId:'entered',heatName:'Entered sequence',startedAtMs:0,endedAtMs:elapsed}],laps};
  }).sort((a,b)=>b.startedAt.localeCompare(a.startedAt));
 }
 /** The parts of a run linkImported() reads. */
 type LinkLap={durationMs:number;valid:boolean;pit:boolean;recordEligible?:boolean;trackRecordEligible?:boolean};
 type LinkRun={id:string;entryKind?:string;fromRun?:string;revision:number;startedAt:string;lane:number;car:string;hostId:string;carId:string;notes?:string;laps:LinkLap[];stints:unknown[];/** The Paddock car the laps were driven with. */ importedCar?:{hostId:string;carId:string}};
 const NOTE='Laps from Timing: ';
 // Track runs made from an imported run read its laps as long as it is here: they keep the marks a manual lap has no place
 // for (not for records, pauses between laps), and follow a correction made in Timing. Once edited, a run keeps your laps.
 function linkImported<T extends LinkRun>(runs: T[]): T[]{
  const imported=new Map(runs.filter(r=>r.entryKind!=='manual').map(r=>[r.id,r])),sameName=(a: string,b: string)=>a.trim().toLowerCase()===b.trim().toLowerCase();
  const usable=(r: T)=>r.laps.filter(l=>Number.isSafeInteger(l.durationMs)&&l.durationMs>0).map(l=>l.durationMs).join();
  // Telemetry 0.17 and older drop the link when they save the library: then the start, lane and laps still tell.
  const find=(r: T)=>imported.get(r.fromRun||'')||(!r.fromRun&&r.notes?.includes(NOTE)?[...imported.values()].find(i=>i.startedAt===r.startedAt&&i.lane===r.lane&&usable(i)===usable(r)):undefined);
  return runs.map(r=>{
   if(r.entryKind!=='manual')return r;const from=find(r);if(!from)return r;
   const linked={...r,fromRun:from.id,...(sameName(r.car,from.car)?{importedCar:{hostId:from.hostId,carId:from.carId}}:{})};
   if(r.revision===1)return {...linked,laps:from.laps,stints:from.stints};
   const out=new Set(from.laps.filter(l=>l.valid&&!l.pit&&!(l.trackRecordEligible??l.recordEligible)).map(l=>l.durationMs));
   return {...linked,laps:r.laps.map(l=>out.has(l.durationMs)?{...l,recordEligible:false}:l)};
  });
 }
 export { parse, duration, normalize, runs, linkImported, NOTE, MAX_LAPS };
