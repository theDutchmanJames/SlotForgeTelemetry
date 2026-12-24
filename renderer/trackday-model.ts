// Track day: the change → drive → enter laps → compare loop. Pure logic; runs in the app and in Node tests.
// Runs are saved as ordinary manual lap sessions, so Lap analysis, Progress and Compare runs see them too.
import * as RM from './race-model.ts';
import * as ML from './manual-laps-model.ts';
import * as C from './calculator-model.ts';

 /** Car, track and lane of the session being run (driver only when saving). */ type TrackContext={car:string,track:string,lane:number,driver?:string};
 /** A lap as typed in, before it is saved. */ type EnteredLap={number:number,durationMs:number,valid:boolean,pit:boolean};
 /** A saved run, only the fields read here (RaceModel runs; manual sessions also carry notes). */ type TrackRun={id:string,car:string,track:string,lane:number,startedAt:string,syncedAt?:string,notes?:string,configuration?:{technical?:Record<string,string>}|null,laps:RM.Lap[]};
 const SOURCE='Track day';
 const key=(s: unknown)=>String(s||'').trim().toLowerCase();
 const localDay=(iso: string)=>{const d=new Date(iso);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
 // A run belongs to the session when car, track and lane match (names compared without case).
 const sameContext=(run: TrackRun,ctx: TrackContext)=>key(run.car)===key(ctx.car)&&key(run.track)===key(ctx.track)&&run.lane===ctx.lane;
 // Newest first; runs saved in the same instant fall back to when they were saved.
 const newest=(a: TrackRun,b: TrackRun)=>b.startedAt.localeCompare(a.startedAt)||String(b.syncedAt||'').localeCompare(String(a.syncedAt||''));
 function previous(runs: TrackRun[],ctx: TrackContext,excludeId: string|null=null){return runs.filter(r=>sameContext(r,ctx)&&r.id!==excludeId).sort(newest)[0]||null;}
 function today(runs: TrackRun[],ctx: TrackContext,now=new Date()){const d=localDay(now.toISOString());return runs.filter(r=>sameContext(r,ctx)&&localDay(r.startedAt)===d).sort(newest);}
 // Typed laps → the same lap shape a saved manual session has, for a live preview.
 function preview(laps: EnteredLap[],sequenceConfirmed: boolean){let elapsed=0;return {laps:laps.map((l,i)=>({...l,id:'preview-'+i,stintId:'entered',heatId:'entered',endedAtMs:elapsed+=l.durationMs,recordEligible:l.valid&&!l.pit,sequenceKnown:sequenceConfirmed}))};}
 // Lower lap times are better. Differences under 0.5% of the earlier value read as "about the same".
 function compare(current: {laps:RM.Lap[]},prior: {laps:RM.Lap[]}){
  const a=RM.statistics(prior),b=RM.statistics(current);
  const row=(key: string,label: string,x: number|null,y: number|null,lowerIsBetter=true)=>{const delta=x!==null&&y!==null?y-x:null,small=delta!==null&&Math.abs(delta)<=Math.abs(x as number /* delta is only a number when x is */)*0.005;
   return {key,label,before:x,after:y,delta,verdict:delta===null?'unavailable':small?'same':(delta<0)===lowerIsBetter?'better':'worse'};};
  return [row('best','Best lap',a.best,b.best),row('median','Typical lap (median)',a.median,b.median),row('spread','Consistency (spread)',a.spread,b.spread),{key:'count',label:'Laps counted',before:a.count,after:b.count,delta:b.count-a.count,verdict:'info'}];
 }
 // One sentence a tired racer can read between runs.
 function verdict(rows: ReturnType<typeof compare>){
  const m=rows.find(r=>r.key==='median'),b=(rows.find(r=>r.key==='best') as ReturnType<typeof compare>[number]);// compare() always gives a best row
  if(!m||m.verdict==='unavailable')return 'Enter laps to compare with your last run.';
  const words: Record<string,string>={better:'faster',worse:'slower',same:'about the same'};
  return `Typical pace ${words[m.verdict]}${m.verdict==='same'?'':' by '+(Math.abs(m.delta as number)/1000).toFixed(3)+' s'}; best lap ${words[b.verdict]||'not comparable'}${b.verdict==='better'||b.verdict==='worse'?' by '+(Math.abs(b.delta as number)/1000).toFixed(3)+' s':''}.`;
 }
 const positive=(v: unknown)=>{const n=Number(v);return v!==''&&v!=null&&Number.isFinite(n)&&n>0;};
 // A manual session for ManualLapsModel.normalize: context, change note and a snapshot of the current setup.
 // laneLengthM: from the garage track when known; otherwise the setup's lap distance, if any.
 function session({ctx,setup,note='',laps,sequenceConfirmed,now=new Date(),runNumber=1,laneLengthM=null}: { ctx: TrackContext; setup?: Record<string,string>; note?: string; laps: EnteredLap[]; sequenceConfirmed: boolean; now?: Date; runNumber?: number; laneLengthM?: number|null; }){
  const s=setup||{},change=String(note).trim().slice(0,150),diameter=s.pinion!==undefined?C.diameter(s):null;
  const technical={pinion:/^\d+$/.test(String(s.pinion||''))?String(s.pinion):'',gear:/^\d+$/.test(String(s.gear||''))?String(s.gear):'',rearDiameter:diameter?String(Number(diameter.toPrecision(7))):'',weight:positive(s.totalWeight)?String(s.totalWeight):'',ratedRpm:positive(s.ratedRpm)?String(s.ratedRpm):''};
  return ML.normalize({name:`Run ${runNumber}${change?' · '+change:' · no change'}`.slice(0,200),car:ctx.car,track:ctx.track,driver:ctx.driver||'Unknown driver',source:SOURCE,
   notes:[change?'Changed: '+change:'No change noted.',s.name?'Setup: '+s.name:''].filter(Boolean).join('\n').slice(0,2000),
   startedAt:now.toISOString(),type:'practice',lane:ctx.lane,lengthM:positive(laneLengthM)?Number(laneLengthM):positive(s.trackLength)?Number(s.trackLength):null,sequenceConfirmed,technical,laps});
 }
 // "Changed: …" from a saved Track day run, for the run list and comparisons.
 const changeOf=(run: TrackRun|null|undefined)=>/^Changed: (.*)$/m.exec(run?.notes||'')?.[1]||(run?.notes?.startsWith('No change')?'No change':'');
 // SlotForge Remake (Pit Board): the change is read from the setup, not typed. Fields Track day records, as people say them.
 const FIELDS=[['pinion','pinion',''],['gear','gear',''],['rearDiameter','rear tyre',' mm'],['weight','weight',' g'],['ratedRpm','motor',' rpm']];
 const technicalOf=(setup: Record<string,string>): Record<string,string>=>session({ctx:{car:'x',track:'x',lane:1},setup,laps:[{number:1,durationMs:1,valid:true,pit:false}],sequenceConfirmed:false}).technical;
 // What changed between the last run and the setup on the workbench now: ["pinion 9 → 10", …].
 function autoChanges(prior: TrackRun|null,setup: Record<string,string>){
  if(!prior)return [];const before: Record<string,string>=prior.configuration?.technical||{},after=technicalOf(setup);
  return FIELDS.filter(([k])=>before[k]&&after[k]&&Number(before[k])!==Number(after[k])).map(([k,label,unit])=>({field:k,label,from:before[k],to:after[k],unit}));
 }
 // As saved with the run (metric, as recorded): "pinion 9 → 10", "weight 80 → 72 g".
 const autoChange=(prior: TrackRun|null,setup: Record<string,string>)=>autoChanges(prior,setup).map(c=>`${c.label} ${c.from} → ${c.to}${c.unit}`);
 // The quickest run by typical lap (median), when at least two runs can be compared.
 function quickest(runs: TrackRun[]){
  const rated=runs.map(r=>({run:r,median:RM.statistics(r).median})).filter(x=>x.median!==null);
  if(rated.length<2)return null;return rated.reduce((a,b)=>(b.median as number)<(a.median as number)?b:a).run;// the filter above dropped null medians
 }
 // The setup values of a run that differ from the workbench now, to write back with "Keep this change".
 function keepable(run: TrackRun|null|undefined,setup: Record<string,string>){
  if(!run)return [];const t: Record<string,string>=run.configuration?.technical||{},now=technicalOf(setup);
  return FIELDS.filter(([k])=>t[k]&&Number(t[k])!==Number(now[k])).map(([k,label,unit])=>({field:k,label,from:now[k]||'—',to:t[k],unit}));
 }
 function validContext(ctx: TrackContext|null|undefined){return !!(ctx&&key(ctx.car)&&key(ctx.track)&&Number.isInteger(ctx.lane)&&ctx.lane>=1&&ctx.lane<=64);}
 /** An imported run that can become today's run. */ type TimingRun=TrackRun&{entryKind?:string;dateUnknown?:boolean};
 // Today's imported runs whose laps are not a Track run yet: the chosen car, track and lane first, then the newest.
 function timingRuns<T extends TimingRun>(runs: T[],ctx: TrackContext,now=new Date()): T[]{
  const d=localDay(now.toISOString());
  return runs.filter(r=>r.entryKind!=='manual'&&!r.dateUnknown&&r.laps.length>0&&localDay(r.startedAt)===d).sort((a,b)=>Number(sameContext(b,ctx))-Number(sameContext(a,ctx))||newest(a,b));
 }
 // Its laps as a Track run keeps them. Pit and invalid laps stay marked. Several stints can repeat lap numbers: then the
 // laps are numbered again and the order is not claimed to be one unbroken stint.
 function timingLaps(run: {laps:RM.Lap[]}): {laps:EnteredLap[];sequenceConfirmed:boolean}{
  const usable=run.laps.filter(l=>Number.isSafeInteger(l.durationMs)&&l.durationMs>0),unbroken=usable.length===run.laps.length&&usable.every((l,i)=>l.sequenceKnown!==false&&Number.isSafeInteger(l.number)&&l.number>0&&(!i||l.number===usable[i-1].number+1&&l.stintId===usable[i-1].stintId));
  return {laps:usable.map((l,i)=>({number:unbroken?l.number:i+1,durationMs:l.durationMs,valid:l.valid,pit:l.pit})),sequenceConfirmed:unbroken};
 }
 export { timingRuns, timingLaps, SOURCE, sameContext, previous, today, preview, compare, verdict, session, changeOf, validContext, autoChange, autoChanges, quickest, keepable, technicalOf };
