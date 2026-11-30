// One lap as the models read it (Timing history payload, or a manual entry).
 type Lap={id?:string;number:number;durationMs:number;endedAtMs?:number;valid:boolean;pit:boolean;stintId:string;heatId?:string;sequenceKnown?:boolean;recordEligible?:boolean;trackRecordEligible?:boolean;reason?:string};
 // A stint of the payload (only the fields read here; the rest is passed through).
 type PayloadStint={id:string;lane:number;driverId:string;heatId:string;startedAtMs?:number};
 // The Paddock collection as the main process sends it (PaddockCache in src/paddock-client.ts; each payload is Timing's
 // timing-v1 JSON or a projected history-v1 session). Only the fields read here; a withdrawn session carries no race.
 type Participant={id:string;kind:string;carId:string|null;displayName:string;configuration:any;drivers:{id:string;name:string}[];stints:PayloadStint[];laps:Lap[]}; // configuration: passed through to Run unchanged
 type ActivePayload={state:'active';source:{id:string;name:string};sessionId:string;name:string;startedAt:string;type:string;revision:number;dateUnknown?:boolean;provenance?:string;track:{id:string;name:string;lanes:{lane:number;lengthM:number|null}[]};heats:{id:string;name:string}[];participants:Participant[];adjustments:{participantId:string}[];standings:{participantId:string}[]};
 type Payload=ActivePayload|{state:'withdrawn';source:{id:string};sessionId:string;revision:number};
 type RaceResult={payload:Payload;receipt?:{contentHash?:string;warnings:{code:string}[];summaries:{participantId:string;included?:boolean}[]}|null;format?:string};
 type RaceData={hosts:{id:string;name:string;syncedAt:string;kind?:string;results:RaceResult[]}[]};
 type StintGroup={id:string;heatId?:string;heatName?:string;startedAtMs?:number;laps:Lap[]};
 // One run: the laps of one car, lane and driver in one session. configuration/adjustments/standing come from the payload unchanged and have no described type.
 type Run={participantId:string;lane:number;driverId:string;driver:string;stints:(PayloadStint&{heatName:string})[];id:string;hostId:string;hostName:string;syncedAt:string;sourceId:string;sourceName:string;sessionId:string;sessionName:string;startedAt:string;type:string;revision:number;contentHash?:string;laneLengthM:number|null;trackId:string;track:string;carId:string;car:string;configuration:any;adjustments:any[];standing:any;format:string;provenance:string;hostKind:string;dateUnknown:boolean;laps:Lap[]};
 const key=(...parts: unknown[])=>JSON.stringify(parts);
 const quantile=(values: number[],p: number): number|null=>{if(!values.length)return null;const a=[...values].sort((a,b)=>a-b),i=(a.length-1)*p,l=Math.floor(i);return a[l]+(a[Math.ceil(i)]-a[l])*(i-l);};
 // Timestamp gaps/overlaps interrupt a sequence even if lap numbers are adjacent.
 const consecutive=(a: Lap|null|undefined,b: Lap|null|undefined)=>!!(a&&b&&a.sequenceKnown!==false&&b.sequenceKnown!==false&&a.valid&&!a.pit&&b.valid&&!b.pit&&a.stintId===b.stintId&&a.heatId===b.heatId&&b.number===a.number+1&&Number.isFinite(a.endedAtMs)&&Number.isFinite(b.endedAtMs)&&Number.isFinite(b.durationMs)&&b.endedAtMs!-b.durationMs===a.endedAtMs)/* endedAtMs: checked finite just before */;
 // Historical history-v1 laps can lack a crossing time: keep recorded order for those.
 const byCrossing=(a: Lap,b: Lap)=>(a.endedAtMs??Number.MAX_SAFE_INTEGER)-(b.endedAtMs??Number.MAX_SAFE_INTEGER)||a.number-b.number;
 // history-v1 separates personal and track record eligibility; Records use the track flag.
 const trackEligible=(l: Lap)=>l.trackRecordEligible??l.recordEligible;
 function unsafe(p: Payload){if(p.state!=='active')return false;return p.participants.some(entry=>{let end=-1;return entry.laps.filter(l=>Number.isFinite(l.endedAtMs)&&Number.isFinite(l.durationMs)).sort(byCrossing).some(l=>{const overlap=l.endedAtMs!-l.durationMs<end;end=l.endedAtMs!;/* endedAtMs: filtered to finite above */return overlap;});});}
 function quarantined(result: RaceResult){return result.payload.state==='active'&&(unsafe(result.payload)||result.receipt?.warnings.some(w=>w.code==='SESSION_REQUIRES_CORRECTION'));}
 function runs(data: RaceData){const output: Run[]=[];for(const host of data.hosts)for(const result of host.results){const p=result.payload;if(p.state!=='active'||quarantined(result))continue;for(const entry of p.participants){if(entry.kind!=='physical'||!entry.carId||result.receipt?.summaries.find(s=>s.participantId===entry.id)?.included===false)continue;const groups=new Map<string,{participantId:string;lane:number;driverId:string;driver:string;laps:Lap[]}>(),stints=new Map<string,PayloadStint>(entry.stints.map(s=>[s.id,s])),drivers=new Map<string,string>(entry.drivers.map(d=>[d.id,d.name]));for(const lap of entry.laps){const stint=stints.get(lap.stintId);if(!stint)continue;const groupKey=key(stint.lane,stint.driverId);if(!groups.has(groupKey))groups.set(groupKey,{participantId:entry.id,lane:stint.lane,driverId:stint.driverId,driver:drivers.get(stint.driverId)||'Unknown driver',laps:[]});groups.get(groupKey)!/* set just above */.laps.push({...lap,heatId:stint.heatId});}
  for(const g of groups.values())output.push({...g,stints:entry.stints.filter(s=>s.lane===g.lane&&s.driverId===g.driverId).map(s=>({...s,heatName:p.heats.find(h=>h.id===s.heatId)?.name||s.heatId})),id:key(host.id,p.source.id,p.sessionId,entry.id,g.lane,g.driverId),hostId:host.id,hostName:host.name,syncedAt:host.syncedAt,sourceId:p.source.id,sourceName:p.source.name,sessionId:p.sessionId,sessionName:p.name,startedAt:p.startedAt,type:p.type,revision:p.revision,contentHash:result.receipt?.contentHash,laneLengthM:p.track.lanes.find(l=>l.lane===g.lane)?.lengthM??null,trackId:p.track.id,track:p.track.name,carId:entry.carId,car:entry.displayName,configuration:entry.configuration,adjustments:p.adjustments.filter(a=>a.participantId===entry.id),standing:p.standings.find(s=>s.participantId===entry.id)||null,format:result.format||'timing-v1',provenance:p.provenance||'measured',hostKind:host.kind||'network',dateUnknown:!!p.dateUnknown,laps:g.laps.sort(byCrossing)});
 }}return output.sort((a,b)=>b.startedAt.localeCompare(a.startedAt));}
 function statistics(run: {laps:Lap[]}){const all=run.laps,valid=all.filter(l=>l.valid&&!l.pit),eligible=valid.filter(l=>l.recordEligible),times=valid.map(l=>l.durationMs);let bestRun: {mean:number;laps:Lap[]}|null=null;
  for(let i=0;i<=all.length-5;i++){const set=all.slice(i,i+5);if(set.some((l,j)=>l.sequenceKnown===false||!l.valid||l.pit||j&&!consecutive(set[j-1],l)))continue;const mean=set.reduce((s,l)=>s+l.durationMs,0)/5;if(!bestRun||mean<bestRun.mean)bestRun={mean,laps:set};}
  return {count:valid.length,excluded:all.length-valid.length,best:eligible.length?Math.min(...eligible.map(l=>l.durationMs)):null,median:quantile(times,.5),mean:times.length?times.reduce((a,b)=>a+b,0)/times.length:null,q1:quantile(times,.25),q3:quantile(times,.75),spread:times.length>1?quantile(times,.75)!-quantile(times,.25)!/* not null: times is not empty */:null,bestRun};
 }
 function records(allRuns: Run[]){const groups=new Map<string,{run:Run;lap:Lap;ties:number}>();for(const run of allRuns)for(const lap of run.laps){if(!lap.valid||lap.pit||!trackEligible(lap))continue;const id=key(run.hostId,run.sourceId,run.trackId,run.lane,run.carId);const current=groups.get(id);if(!current||lap.durationMs<current.lap.durationMs)groups.set(id,{run,lap,ties:1});else if(lap.durationMs===current.lap.durationMs)current.ties++;}return [...groups.values()].sort((a,b)=>a.run.track.localeCompare(b.run.track)||a.run.lane-b.run.lane||a.lap.durationMs-b.lap.durationMs);}
 function comparable(a: Run,b: Run){return a&&b&&a.id!==b.id&&a.hostId===b.hostId&&a.sourceId===b.sourceId&&a.trackId===b.trackId&&a.lane===b.lane;}
 function sameDriver(a: Run,b: Run){return !!(a&&b&&a.hostId===b.hostId&&a.sourceId===b.sourceId&&a.sessionId===b.sessionId&&a.participantId===b.participantId&&a.driverId===b.driverId);}
 function chartPoints(rows: Lap[],selected: string|undefined,showExcluded: boolean){
  const valid=(l: Lap)=>l.valid&&!l.pit,continuous=consecutive;
  let segment=0,medianSegment=0,previousMedian=false;
  const points=rows.map((lap,index)=>{
   if(!continuous(rows[index-1],lap))segment++;
   const group=rows.slice(Math.max(0,index-4),index+1),ready=group.length===5&&group.every((l,j)=>valid(l)&&(!j||continuous(group[j-1],l)));
   if(!ready||!previousMedian||!continuous(rows[index-1],lap))medianSegment++;
   previousMedian=ready;return {index,lap,segment,medianSegment,median:ready?quantile(group.map(l=>l.durationMs),.5):null};
  });
  const keep=new Set([0,rows.length-1,rows.findIndex(l=>l.id===selected)]),step=Math.max(1,Math.ceil(rows.length/250));
  for(let start=0;start<rows.length;start+=step){const bin=points.slice(start,start+step);for(const eligible of [true,false]){const subset=bin.filter(p=>valid(p.lap)===eligible&&(eligible||showExcluded));if(!subset.length)continue;let low=subset[0],high=subset[0];for(const p of subset){if(p.lap.durationMs<low.lap.durationMs)low=p;if(p.lap.durationMs>high.lap.durationMs)high=p;}keep.add(subset[0].index);keep.add(low.index);keep.add(high.index);}}
  return [...keep].filter(i=>i>=0&&Number.isFinite(rows[i].durationMs)&&(showExcluded||valid(rows[i]))).sort((a,b)=>a-b).map(i=>points[i]);
 }
 // Keep pauses and excluded/missing laps as boundaries, rather than compressing them away.
 function continuousSections(laps: Lap[]){
  const sections: Lap[][]=[];let current: Lap[]|null=null,previous: Lap|null=null;
  for(const lap of laps){
   if(!lap.valid||lap.pit){current=null;previous=null;continue;}
   if(!current||!consecutive(previous,lap)){current=[];sections.push(current);}
   current.push(lap);previous=lap;
  }
  return sections;
 }
 function stintAnalysis(run: {stints?:Run['stints'];laps:Lap[]}){
  const groups=new Map<string,StintGroup>((run.stints||[]).map(s=>[s.id,{...s,laps:[]}]));
  for(const lap of run.laps){if(!groups.has(lap.stintId))groups.set(lap.stintId,{id:lap.stintId,heatId:lap.heatId,heatName:lap.heatId,laps:[]});groups.get(lap.stintId)!/* set just above */.laps.push(lap);}
  return [...groups.values()].map(stint=>{
   const laps=[...stint.laps].sort(byCrossing),sections=continuousSections(laps);
   const longest=sections.reduce<Lap[]>((best,section)=>section.length>best.length?section:best,[]);
   // Five laps at each end, without overlap, within ONE uninterrupted sequence.
   const pace: {first:number;last:number;count:number;from:number;to:number;change?:number}|null=longest.length>=10?{first:quantile(longest.slice(0,5).map(l=>l.durationMs),.5)!,last:quantile(longest.slice(-5).map(l=>l.durationMs),.5)!,count:longest.length,from:longest[0].number,to:longest.at(-1)!.number}:null; // at(-1) and both quantiles exist: length>=10
   if(pace)pace.change=pace.last-pace.first;
   return {...stint,laps,statistics:statistics({laps}),sections:sections.length,longest:longest.length,pit: laps.filter(l=>l.pit).length,invalid:laps.filter(l=>!l.valid&&!l.pit).length,pace};
  }).sort((a,b)=>(a.startedAtMs??a.laps[0]?.endedAtMs??0)-(b.startedAtMs??b.laps[0]?.endedAtMs??0));
 }
 function progressKey(run: Run){return key(run.hostId,run.sourceId,run.carId,run.trackId,run.lane,run.type,run.laneLengthM??null);}
 function progressGroups(runs: Run[]){
  const groups=new Map<string,{id:string;run:Run;runs:Run[]}>();
  for(const run of runs){const id=progressKey(run);if(!groups.has(id))groups.set(id,{id,run,runs:[]});const group=groups.get(id)!/* set just above */;group.runs.push(run);if(run.startedAt>group.run.startedAt)group.run=run;}
  return [...groups.values()].sort((a,b)=>a.run.car.localeCompare(b.run.car)||b.run.startedAt.localeCompare(a.run.startedAt)||a.id.localeCompare(b.id));
 }
 function progressEntries(runs: Run[],minimum=5,readStatistics=statistics){
  return runs.map(run=>({run,statistics:readStatistics(run)})).filter(e=>e.statistics.count>=minimum).sort((a,b)=>a.run.startedAt.localeCompare(b.run.startedAt)||a.run.id.localeCompare(b.run.id));
 }
 function configurationChanges(a: Pick<Run,'configuration'>|null|undefined,b: Pick<Run,'configuration'>|null|undefined){
  const before=a?.configuration?.technical||{},after=b?.configuration?.technical||{};
  const technical=[...new Set([...Object.keys(before),...Object.keys(after)])].sort().filter(k=>(before[k]||'')!==(after[k]||'')).map(field=>({field,before:before[field]||null,after:after[field]||null}));
  const components=(r: Pick<Run,'configuration'>|null|undefined)=>(r?.configuration?.components||[]).map((c: {partId?:string;name:string;quantity:number;field:string;position:string;assemblyId?:string})=>JSON.stringify([c.partId,c.name,c.quantity,c.field,c.position,c.assemblyId])).sort();
  return {technical,componentsChanged:JSON.stringify(components(a))!==JSON.stringify(components(b))};
 }
 export type { Lap, Run, RaceData, RaceResult };
 export { runs, statistics, records, comparable, sameDriver, quantile, unsafe, quarantined, chartPoints, continuousSections, stintAnalysis, progressKey, progressGroups, progressEntries, configurationChanges };
