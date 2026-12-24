// The Laps page (Pace Wall): every run of one car on one track and lane, its record, the pace now, what was gained,
// and which setup change moved the pace. Pure functions over the runs RaceModel and ManualLapsModel build; nothing is stored.
import * as RM from './race-model.ts';
 // A run on the wall: RaceModel's, or a ManualLapsModel run (which adds entryKind).
 type WallRun=RM.Run&{entryKind?:string};
 type Line={key:string;car:string;track:string;lane:number;runs:WallRun[]};
 type Stats=(run: WallRun)=>ReturnType<typeof RM.statistics>;

 const norm=(s: unknown)=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();
 // A line is what lap times can be compared on: the same car, track and lane. Paddock races and typed-in runs share it.
 const carKey=(run: {car:string})=>norm(run.car);
 const lineKey=(run: {car:string;track:string;lane:number})=>JSON.stringify([carKey(run),norm(run.track),Number(run.lane)||0]);
 const eligible=(lap: RM.Lap)=>lap.valid&&!lap.pit&&!!(lap.trackRecordEligible??lap.recordEligible);
 const LABELS: Record<string,string>={pinion:'pinion',gear:'gear',rearDiameter:'rear tyre',rearTyreDiameter:'rear tyre',weight:'weight',totalWeight:'weight',ratedRpm:'motor',motor:'motor'};
 const UNITS: Record<string,string>={rearDiameter:' mm',rearTyreDiameter:' mm',weight:' g',totalWeight:' g'};
 function cars(runs: WallRun[]){
  const map=new Map<string,{key:string;name:string;runs:number;lines:Set<string>;latest:string}>();
  for(const run of runs){const k=carKey(run);if(!map.has(k))map.set(k,{key:k,name:run.car,runs:0,lines:new Set(),latest:run.startedAt});const c=map.get(k)!/* set just above */;c.runs++;c.lines.add(lineKey(run));if(run.startedAt>c.latest){c.latest=run.startedAt;c.name=run.car;}}
  return [...map.values()].map(c=>({...c,lines:c.lines.size})).sort((a,b)=>b.latest.localeCompare(a.latest)||a.name.localeCompare(b.name));
 }
 function lines(runs: WallRun[],car?: string){
  const map=new Map<string,Line>();
  for(const run of runs){if(car&&carKey(run)!==car)continue;const k=lineKey(run);if(!map.has(k))map.set(k,{key:k,car:run.car,track:run.track,lane:run.lane,runs:[]});map.get(k)!/* set just above */.runs.push(run);}
  for(const l of map.values())l.runs.sort((a,b)=>b.startedAt.localeCompare(a.startedAt)||a.id.localeCompare(b.id));
  return [...map.values()].sort((a,b)=>b.runs[0].startedAt.localeCompare(a.runs[0].startedAt)||a.track.localeCompare(b.track)||a.lane-b.lane);
 }
 // What changed between a run and the one before it, from the specifications each run carries.
 function changes(before: WallRun|null|undefined,after: WallRun|null|undefined){
  if(!before||!after)return [];
  const seen=new Set();
  return RM.configurationChanges(before,after).technical.filter(c=>c.before&&c.after&&Number(c.before)!==Number(c.after)/* "20.0" is 20; NaN for text never matches */).map(c=>{const name=LABELS[c.field]||c.field,unit=UNITS[c.field]||'';return {field:c.field,label:`${name} ${c.before}${unit} → ${c.after}${unit}`,name,before:c.before,after:c.after,unit:unit.trim()};}).filter(c=>!seen.has(c.name)&&seen.add(c.name));
 }
 const medianOf=(laps: RM.Lap[])=>RM.quantile(laps.filter(l=>l.valid&&!l.pit).map(l=>l.durationMs),.5);
 // The scoreboard of a line. Runs are newest first.
 function summary(line: Line,stats: Stats=RM.statistics){
  const runs=line.runs;let record: {lap:RM.Lap;run:WallRun}|null=null;
  for(const run of runs)for(const lap of run.laps)if(eligible(lap)&&(!record||lap.durationMs<record.lap.durationMs))record={lap,run};
  const last=runs.slice(0,3),paceNow=medianOf(last.flatMap(r=>r.laps));
  const first=stats(runs.at(-1)!/* a line has at least one run */),latest=stats(runs[0]),previous=runs[1]?stats(runs[1]):null;
  const gained=runs.length>1&&first.median!==null&&latest.median!==null?latest.median-first.median:null;
  return {record,paceNow,paceRuns:last.length,gained,since:runs.length>1?runs.at(-1):null,spread:latest.spread,previousSpread:previous?.spread??null};
 }
 // Every setup change on the line with the typical lap before and after it, oldest first.
 function ledger(line: Line,stats: Stats=RM.statistics){
  const out: {run:WallRun;before:WallRun;changes:ReturnType<typeof changes>;from:number|null;to:number|null;delta:number|null}[]=[],runs=[...line.runs].reverse();
  for(let i=1;i<runs.length;i++){const list=changes(runs[i-1],runs[i]);if(!list.length)continue;const a=stats(runs[i-1]).median,b=stats(runs[i]).median;out.push({run:runs[i],before:runs[i-1],changes:list,from:a,to:b,delta:a!==null&&b!==null?b-a:null});}
  return out;
 }
 // What worked: every time ONE thing changed between two runs, added up per change over all lanes of a car and track.
 // Teeth and motors are compared by value (11 against 9, whichever came first); weight and tyre size, which hardly ever
 // repeat exactly, by direction. A run needs LESSON_LAPS counted laps, and two different known drivers are not compared.
 type Lesson={key:string;name:string;field:string;unit:string;/** The quicker side, and the other one: values, or '' when compared by direction. */better:string;other:string;direction:'less'|'more'|null;tries:number;quicker:number;same:number;slower:number;typical:number};
 const LESSON_LAPS=5,BY_DIRECTION=new Set(['weight','rear tyre']);
 function lessons(lineList: Line[],stats: Stats=RM.statistics){
  const groups=new Map<string,{name:string;field:string;unit:string;low:string;high:string;deltas:{ms:number;share:number}[]}>();let several=0,few=0,drivers=0;
  const known=(run: WallRun)=>{const d=norm(run.driver);return d&&d!=='unknown driver'?d:'';};
  for(const line of lineList)for(const row of ledger(line,stats)){
   if(row.changes.length>1){several++;continue;}
   if(known(row.run)&&known(row.before)&&known(row.run)!==known(row.before)){drivers++;continue;}
   if(row.delta===null||!row.from||stats(row.run).count<LESSON_LAPS||stats(row.before).count<LESSON_LAPS){few++;continue;}
   const c=row.changes[0],a=Number(c.before),b=Number(c.after),numeric=Number.isFinite(a)&&Number.isFinite(b);
   const up=numeric?b>a:c.after.localeCompare(c.before)>0,low=up?c.before:c.after,high=up?c.after:c.before,direction=numeric&&BY_DIRECTION.has(c.name);
   const k=JSON.stringify(direction?[c.name]:[c.name,low,high]);
   if(!groups.has(k))groups.set(k,{name:c.name,field:c.field,unit:c.unit,low:direction?'':low,high:direction?'':high,deltas:[]});
   // From the low value to the high one: below zero, the high value was quicker.
   groups.get(k)!/* set just above */.deltas.push({ms:up?row.delta:-row.delta,share:(up?row.delta:-row.delta)/row.from});
  }
  const list=[...groups.entries()].map(([k,g]): Lesson=>{
   const high=g.deltas.filter(d=>d.share<-.005).length,low=g.deltas.filter(d=>d.share>.005).length,middle=RM.quantile(g.deltas.map(d=>d.ms),.5)!/* a group has at least one try */;
   const highWins=high!==low?high>low:middle<0,direction=g.low===''&&g.high==='';
   return {key:k,name:g.name,field:g.field,unit:g.unit,better:highWins?g.high:g.low,other:highWins?g.low:g.high,direction:direction?(highWins?'more':'less'):null,tries:g.deltas.length,quicker:highWins?high:low,same:g.deltas.length-high-low,slower:highWins?low:high,typical:highWins?middle:-middle};
  }).sort((a,b)=>b.tries-a.tries||a.typical-b.typical||a.key.localeCompare(b.key));
  return {list,several,few,drivers};
 }
 // How a lap reads on the wall: 0 at the reference, 1 at the end of the scale. The scale is 6% of the reference lap
 // (0.6 s on a 10 s lap) so short and long tracks read alike.
 function shade(ms: number,reference: number|null){if(!Number.isFinite(ms)||!Number.isFinite(reference)||reference!<=0)return null;return Math.max(0,Math.min(1,(ms-reference!)/(reference!*.06)));} // reference!: a null reference is not finite and returns above
 const scaleMs=(reference: number)=>reference*.06;
 // Tags: what kind of run it was. Chosen by you, or read from the session.
 const TAGS: Record<string,string>={practice:'Practice',test:'Test',club:'Club night',qualifying:'Qualifying',race:'Race',endurance:'Endurance'};
 function defaultTag(run: WallRun){return run.entryKind==='manual'&&/track day/i.test(run.sourceName||'')?'test':TAGS[run.type]?run.type:'practice';}
 export { lessons, LESSON_LAPS, carKey, lineKey, cars, lines, changes, summary, ledger, shade, scaleMs, TAGS, defaultTag, eligible };
