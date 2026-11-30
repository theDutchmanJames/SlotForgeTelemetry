// SlotForge Remake (Setup Binder): the Library as one list of every setup, in a section per car.
// Pure functions: grouping by car, the best lap driven with a setup's gearing, and the filters.
type BinderCar={ref:string;name:string;archived?:boolean;maker?:string;source?:string}; // a garage car (GarageUI.cars())
 type BinderEntry={setup:Record<string,string>;updatedAt:string;favourite?:boolean}; // what a library entry needs here
 type BinderLap={durationMs:number;valid?:boolean;pit?:boolean;trackRecordEligible?:boolean;recordEligible?:boolean};
 type BinderRun={car:string;configuration?:{technical?:Record<string,string>}|null;laps:BinderLap[]}; // a race or manual run
 type RunIndex<R>=Map<string,{best:{ms:number,run:R}|null,count:number}>; // keyOf(car, pinion, gear) → best lap and run count
const norm=(s: unknown)=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();
 const eligible=(l: BinderLap)=>l.valid&&!l.pit&&!!(l.trackRecordEligible??l.recordEligible);
 // Sections: cars with setups (most recently saved first), then cars without setups, then setups without a known car.
 // The ! marks below: a section is set just before it is read, and only the '' section has no car.
 function groups<E extends BinderEntry>(entries: E[],cars: BinderCar[]){
  type Group={car:BinderCar|null,entries:E[]};
  const byRef=new Map<string,BinderCar>(cars.map(c=>[c.ref,c])),map=new Map<string,Group>();
  for(const e of entries){const car=byRef.get(e.setup.carRef)||null,key=car?car.ref:'';if(!map.has(key))map.set(key,{car,entries:[]});map.get(key)!.entries.push(e);}
  const latest=(g: Group)=>Math.max(...g.entries.map(e=>Date.parse(e.updatedAt)||0));
  const withSetups=[...map.entries()].filter(([k])=>k).map(([,g])=>g).sort((a,b)=>latest(b)-latest(a)||a.car!.name.localeCompare(b.car!.name));
  const empty=cars.filter(c=>!map.has(c.ref)&&!c.archived).map(car=>({car,entries:[]})).sort((a,b)=>a.car.name.localeCompare(b.car.name));
  const loose=map.has('')?[{car:null,entries:map.get('')!.entries}]:[];
  return [...withSetups,...empty,...loose];
 }
 // The best lap of runs driven with this car and this setup's pinion and gear (as the run recorded them).
 // One pass over the runs: the best lap and the number of runs per car, pinion and gear. A list of hundreds of setups
 // then looks each one up instead of scanning every run again.
 const keyOf=(car: unknown,pinion: unknown,gear: unknown)=>JSON.stringify([norm(car),String(pinion??'').trim(),String(gear??'').trim()]);
 function index<R extends BinderRun>(runs: R[]){
  const map: RunIndex<R>=new Map();
  for(const r of runs){const t=(r.configuration?.technical||{}) as Record<string,string>/* a run without a technical record reads as empty */;if(!t.pinion||!t.gear)continue;const k=keyOf(r.car,t.pinion,t.gear);let e=map.get(k);if(!e)map.set(k,e={best:null,count:0});e.count++;
   for(const lap of r.laps)if(eligible(lap)&&(!e.best||lap.durationMs<e.best.ms))e.best={ms:lap.durationMs,run:r};}
  return map;
 }
 function lookup<R>(map: RunIndex<R>,setup: Record<string,string>,carName: string){if(!carName||!setup.pinion||!setup.gear)return null;const e=map.get(keyOf(carName,setup.pinion,setup.gear));return e&&e.best?{...e.best,count:e.count}:null;}
 const driven=<R extends BinderRun>(setup: Record<string,string>,carName: string,runs: R[])=>lookup(index(runs),setup,carName);
 function filter<E extends {favourite?:boolean}>(entries: E[],mode: string,isDriven: (e: NoInfer<E>)=>boolean){
  if(mode==='favourites')return entries.filter(e=>e.favourite);
  if(mode==='driven')return entries.filter(e=>isDriven(e));
  if(mode==='new')return entries.filter(e=>!isDriven(e));
  return entries;
 }
 export { groups, driven, index, lookup, filter };
 export type { BinderCar, BinderEntry, BinderRun, RunIndex };
