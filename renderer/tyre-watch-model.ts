// When to measure the rear tyres again: the laps driven since the size on the Bench was measured and, with a wear
// history (Testing & planning → Tyre preparation & life), what is probably left of them. Pure functions.
import * as Fit from './fit-model.ts';
import * as P from './performance-model.ts';

  type WatchRun={entryKind?:string;car:string;startedAt:string;laps:unknown[];configuration?:{technical?:Record<string,string>}|null};
  /** The last time you said the size was still right (per car). */
  export type Checked={at:string;diameter:number};
  const norm=(s: unknown)=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();
  const sizeOf=(run: WatchRun)=>{const t=run.configuration?.technical||{};return P.positive(t.rearDiameter||t.rearTyreDiameter,1000);};
  const same=(a: number,b: number)=>Math.abs(a-b)<0.005;
  // Laps since this size came on the car. A run with another size ends the count; runs without a size are counted once
  // the size has been seen, because the car drove them all the same; so is an imported race with another size, which is
  // what the car's page in Paddock says and not a measurement. Every lap wears a tyre, so pit and invalid laps count.
  function lapsSince(runs: WatchRun[],car: string,diameter: number,checked: Checked|null=null): number|null{
    const own=runs.filter(r=>norm(r.car)===norm(car)&&Number.isFinite(Date.parse(r.startedAt))).sort((a,b)=>b.startedAt.localeCompare(a.startedAt));
    let start=-1;for(const [i,r] of own.entries()){const size=sizeOf(r);if(size===null)continue;if(same(size,diameter))start=i;else if(r.entryKind==='manual')break;}
    const since=start<0?[]:own.slice(0,start+1),mark=checked&&same(checked.diameter,diameter)?checked.at:null;
    if(!mark)return start<0?null:since.reduce((n,r)=>n+r.laps.length,0);
    // Said to be right later than the first of those runs: count from then.
    return (start<0?own:since).filter(r=>r.startedAt>mark).reduce((n,r)=>n+r.laps.length,0);
  }
  /** Millimetres of diameter per lap from the wear history's rows ("laps, diameter"), or null without two of them. */
  function wearRate(history: string|undefined): number|null{
    const rows=String(history||'').split(/\r?\n/).map(l=>l.split(/[,;\t]/).map(v=>Number(v.trim()))).filter(r=>r.length===2&&r.every(Number.isFinite));
    if(rows.length<2)return null;const [a,b]=[rows[0],rows.at(-1)!/* two rows at least */],laps=b[0]-a[0],loss=a[1]-b[1];
    return laps>0&&loss>0?loss/laps:null;
  }
  function watch(setup: Record<string,string>,runs: WatchRun[],car: string,every: number,checked: Checked|null=null){
    const diameter=Fit.diameter(P.positive(setup.rearDiameter,1000));if(diameter===null||!norm(car))return null;
    const laps=lapsSince(runs,car,diameter,checked);if(laps===null)return null;
    const gear=P.positive(setup.gearDiameter,1000),rate=wearRate(setup.tyreHistory),now=rate===null?null:Math.max(0,diameter-rate*laps);
    const plan=Fit.tyrePlan({fitted:diameter,gear,requiredGap:P.number(setup.tyreRequiredGap,3,true),minimum:P.positive(setup.tyreMinimum,1000),targetDiameter:null});
    // The smallest size it may reach: your own limit, or where the gear touches the track.
    const limit=plan.limit??Fit.gearDiameter(gear),left=now===null||limit===null?null:now-limit;
    const lapsLeft=left===null||rate===null?null:Math.max(0,Math.floor(left/rate));
    const level=left!==null&&left<=0?'limit' as const:laps>=every||(lapsLeft!==null&&laps>0&&lapsLeft<every)?'measure' as const:'fine' as const;
    return {diameter,laps,estimate:laps?now:null,limit,limitIsGear:plan.limit===null&&limit!==null,lapsLeft,level};
  }
  export { lapsSince, wearRate, watch };
