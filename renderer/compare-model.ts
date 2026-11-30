import * as C from './calculator-model.ts';
import * as T from './telemetry-model.ts';
import * as M from './magnetic-model.ts';
import * as H from './chassis-model.ts';

  const metrics: [key: string,label: string,unit: string,digits: number][]=[['speedKmh','No-load speed','km/h',2],['forceN','Ideal force at rated torque (before losses)','N',2],['rollout','Rollout','mm/motor rev',2],['ratio','Gear ratio',':1',3],['peakPowerW','Estimated peak mechanical power','W',2],['powerToWeight','Estimated peak motor power / mass','W/kg',2],['massG','Car weight','g',1],['lapSpeed','Measured average speed','km/h',2],['magneticMean','Measured magnetic pull','gf',2],['magneticPercent','Magnetic pull / car weight','%',2],['magneticClearance','Motor-to-rail clearance','mm',3]];
  type Setup=Record<string,string>; // a setup's values, as text
  /** A setup's figures, plus the magnetic results compare() adds to them. */
  type Measured=ReturnType<typeof T.calculate>&{magneticMean?:number|null,magneticPercent?:number|null,magneticClearance?:number|null};
  type Figures=Record<string,number|null|undefined>; // the figures read by metric key: every metrics key names a number or null
  function compare(a: Setup,b: Setup,goal='speed'){
    const av: Measured=T.calculate(C.inputOf(a)),bv: Measured=T.calculate(C.inputOf(b));
    for(const [v,s] of [[av,a],[bv,b]] as [Measured,Setup][]){const m=M.calculate(s,v.massG,v.rideHeightChange);v.magneticMean=m.mean??null;v.magneticPercent=m.loadPercent??null;v.magneticClearance=m.height??null;}
    const rpmBasis=a.motorType===b.motorType&&Number(a.ratedVoltage)>0&&Number(a.ratedVoltage)===Number(b.ratedVoltage);
    const torqueBasis=a.motorType===b.motorType&&a.torqueType===b.torqueType&&Number(a.torqueVoltage)>0&&Number(a.torqueVoltage)===Number(b.torqueVoltage);
    const allBasis=rpmBasis&&torqueBasis;
    const base=metrics.map(([key,label,unit,digits])=>{
      const x=(av.motor as unknown as Figures)[key]??(av as unknown as Figures)[key]??null,y=(bv.motor as unknown as Figures)[key]??(bv as unknown as Figures)[key]??null;
      const supported=x!==null&&y!==null;
      const sameBasis=['magneticMean','magneticPercent'].includes(key)?(!supported||M.sameConditions(a,b)):key==='speedKmh'?rpmBasis:key==='forceN'?torqueBasis:['peakPowerW','powerToWeight'].includes(key)?allBasis:true;
      const delta=supported&&sameBasis?y-x:null,percent=delta!==null&&x!==0?delta/(x as number/* delta is only a number when x is */)*100:null;
      const judged=goal==='speed'?['speedKmh']:goal==='force'?['forceN']:goal==='power'?['powerToWeight']:[];
      const tone=delta!==null&&judged.includes(key)&&Math.abs(delta)>1e-9?(delta>0?'good':'bad'):'neutral';
      return {key,label,unit,deltaUnit:unit==='%'?'percentage points':unit,digits,a:x,b:y,delta,percent,sameBasis,tone};
    });
    const ha=H.calculate(a),hb=H.calculate(b);
    const basis=ha.mode===hb.mode&&ha.span!==null&&ha.span===hb.span&&
      (ha.mode==='axle'||a.chassisSupportReference===b.chassisSupportReference);
    const extra=([
      ['chassisAngle','Guide triangle angle','°',h=>h.geometry?.angle,false],
      ['chassisRatio','Guide span / rear spacing',':1',h=>h.geometry?.ratio,false],
      ['chassisTrack','Rear contact centre spacing','mm',h=>h.track,false],
      ['chassisGuideSpan','Guide pivot to rear axle','mm',h=>h.geometry?.length,false],
      ['chassisFrontShare','Measured front support share','%',h=>h.baseline?.frontShare,true],
      ['chassisRearLeft','Measured left share of rear load','%',h=>h.baseline?.rearLeftShare,true],
      ['chassisCgX','Measured CG behind front support','mm',h=>h.baseline?.x,true],
      ['chassisCgY','Measured CG right of centreline','mm',h=>h.baseline?.y,true],
      ['chassisPlanMass','Planned mass (independent scenario)','g',h=>h.planned?.mass,true]
    ] as [key: string, label: string, unit: string, get: (h: any) => number|undefined, needsBasis: boolean][]).map(([key,label,unit,get,needsBasis])=>{
      const x=ha.error?null:get(ha)??null,y=hb.error?null:get(hb)??null,supported=x!==null&&y!==null,sameBasis=!supported||!needsBasis||basis;
      const delta=supported&&sameBasis?y-x:null;
      return {key,label,unit,deltaUnit:unit==='%'?'percentage points':unit,digits:2,a:x,b:y,delta,percent:null,sameBasis,tone:'neutral'};
    });
    return base.concat(extra);
  }
  export { metrics, compare };
