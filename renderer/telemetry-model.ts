

  // Label, upper bound, zero allowed, default. Units are explicit in labels.
import * as Fit from './fit-model.ts';
import * as P from './performance-model.ts';
  const fields = {
    totalWeight:['Total car weight (g)',100000,false,''], ballast:['Added ballast (g)',100000,true,'0'],
    frontWeight:['Front scale reading (g)',100000,true,''], rearWeight:['Rear scale reading (g)',100000,true,''],
    wheelbase:['Wheelbase (mm)',1000,false,''], ballastPosition:['Ballast distance behind front axle (mm)',1000,true,''],
    gearDiameter:['Driven gear outside diameter (mm)',1000,false,''],
    efficiency:['Drivetrain efficiency (%)',100,true,'100'], motorPercent:['Motor speed (% of no-load RPM)',100,true,'50'],
    wornDiameter:['Worn tyre diameter (mm)',1000,false,''], targetRollout:['Target rollout (mm / motor rev)',10000,false,''],
    pinionMin:['Pinion range · from',100,false,'8'], pinionMax:['Pinion range · to',100,false,'12'],
    gearMin:['Driven gear range · from',200,false,'24'], gearMax:['Driven gear range · to',200,false,'36'],
    trackLength:['Lap distance (m)',100000,false,''], lapTime:['Lap time (s)',100000,false,''], scaleFactor:['Scale denominator (e.g. 32)',1000,false,'']
  } satisfies Record<string,[label:string,max:number,zero:boolean,fallback:string]>;
  const defaults = () => Object.fromEntries(Object.entries(fields).map(([k,s])=>[k,s[3]]));
  const number=P.number;
  const isInt=(v: number|null): v is number=>Number.isInteger(v);
  function clean(input: Record<string,unknown>) {
    const out: Record<string,string>={};
    for(const [key,[label,max,zero,fallback]] of Object.entries(fields)) {
      const value=input[key]===undefined?fallback:input[key],n=number(value,max,zero);
      if(typeof value!=='string'||value.length>32||(value!==''&&(n===null||(/^(pinion|gear)(Min|Max)$/.test(key)&&!Number.isInteger(n)))))throw Error('Check '+label+'.');
      out[key]=value===''?'':String(n);
    }
    for(const key of ['pinion','gear'])if(out[key+'Min']&&out[key+'Max']&&+out[key+'Min']>+out[key+'Max'])throw Error(key+' range must run from low to high.');
    if(out.wheelbase&&out.ballastPosition!==''&&+out.ballastPosition>+out.wheelbase)throw Error('Ballast position must be between the front and rear axles (0 to wheelbase).');
    return out;
  }
  function calculate(input: Record<string,string>) {
    const n=(Object.fromEntries(Object.entries(fields).map(([k,[,max,zero]])=>[k,number(input[k],max,zero)])) as {readonly [K in keyof typeof fields]: number|null});
    const motor=P.calculate(input),point=P.point(input,n.motorPercent as number); // point() turns a null percent away (Number.isFinite)
    const axleTotal=n.frontWeight!==null&&n.rearWeight!==null&&n.frontWeight+n.rearWeight>0?n.frontWeight+n.rearWeight:null;
    const massG=n.totalWeight??axleTotal,loadedG=massG!==null&&n.ballast!==null?massG+n.ballast:null;
    const force=point?.forceN!=null&&n.efficiency!==null?point.forceN*n.efficiency/100:null;
    const perMass=(v: number|null,g: number|null)=>v!==null&&(g as number)>0?v/((g as number)/1000):null; // a null mass is not > 0, so no result
    // Fit.diameter returns the diameter itself when it is accepted, so wornDiameter is the same number as n.wornDiameter.
    const wornDiameter=Fit.diameter(n.wornDiameter),wornFits=wornDiameter!==null&&motor.rearDiameter!==null&&wornDiameter<=motor.rearDiameter;
    const worn=wornFits?P.calculate({...input,rearDiameter:String(wornDiameter)}):null;
    const lapSpeed=n.trackLength!==null&&n.lapTime!==null?n.trackLength/n.lapTime*3.6:null;
    // Static two-support balance: x is measured behind the front axle.
    // axleTotal is only a number when both scale readings are, so the readings below are cast to number wherever axleTotal is known.
    const positionValid=n.wheelbase!==null&&n.ballastPosition!==null&&n.ballastPosition<=n.wheelbase;
    const cg=axleTotal!==null&&n.wheelbase!==null?n.wheelbase*(n.rearWeight as number)/axleTotal:null;
    // cg is a number exactly when axleTotal and the wheelbase are.
    const placementReady=axleTotal!==null&&n.wheelbase!==null&&n.ballast!==null&&(n.ballast===0||positionValid);
    const rearAdded=placementReady?(n.ballast===0?0:n.ballast*(n.ballastPosition as number)/n.wheelbase):null; // a non-zero ballast is only ready with positionValid, which needs a ballast position
    // rearAdded is a number whenever placementReady is.
    const ballastFront=placementReady?(n.frontWeight as number)+n.ballast-(rearAdded as number):null,ballastRear=placementReady?(n.rearWeight as number)+(rearAdded as number):null;
    const balanceMass=placementReady?axleTotal+n.ballast:null;
    const gearFit=Fit.clearance(motor.rearDiameter,n.gearDiameter),wornGearFit=Fit.clearance(worn?.rearDiameter,n.gearDiameter);
    const clearance=gearFit.gap,wornClearance=wornGearFit.gap;
    // wornFits is only true when motor.rearDiameter is a number, so the cast in rideHeightChange holds.
    return {...n,motor,point,massG,loadedG,axleTotal,massMismatch:axleTotal!==null&&n.totalWeight!==null&&Math.abs(axleTotal-n.totalWeight)>0.01,
      cg,ballastFront,ballastRear,ballastFrontPercent:ballastFront!==null&&balanceMass!==null?ballastFront/balanceMass*100:null,ballastRearPercent:ballastRear!==null&&balanceMass!==null?ballastRear/balanceMass*100:null,
      ballastCg:placementReady&&ballastRear!==null&&balanceMass!==null?n.wheelbase*ballastRear/balanceMass:null,positionInvalid:n.wheelbase!==null&&n.ballastPosition!==null&&!positionValid,
      clearance,wornClearance,gearFit,wornGearFit,wheelForce:force,wheelPower:point?.powerW!=null&&n.efficiency!==null?point.powerW*n.efficiency/100:null,
      frontPercent:axleTotal!==null?(n.frontWeight as number)/axleTotal*100:null,rearPercent:axleTotal!==null?(n.rearWeight as number)/axleTotal*100:null,
      powerToWeight:perMass(motor.peakPowerW,massG),loadedPowerToWeight:perMass(motor.peakPowerW,loadedG),
      acceleration:perMass(force,massG),loadedAcceleration:perMass(force,loadedG),worn,rideHeightChange:wornFits?((wornDiameter as number)-(motor.rearDiameter as number))/2:null,
      lapSpeed,scaleSpeed:lapSpeed!==null&&n.scaleFactor!==null?lapSpeed*n.scaleFactor:null};
  }
  function gears(input: Record<string,string>) {
    const m=calculate(input),target=m.targetRollout??m.motor.rollout;
    if(!(isInt(m.pinionMin)&&isInt(m.pinionMax)&&isInt(m.gearMin)&&isInt(m.gearMax))||m.pinionMin>m.pinionMax||m.gearMin>m.gearMax)return {rows:[],count:0,target};
    const rows: (Omit<ReturnType<typeof P.calculate>,'error'>&{pinion:number,gear:number,error:number|null})[]=[];
    for(let p=m.pinionMin;p<=m.pinionMax;p++)for(let g=m.gearMin;g<=m.gearMax;g++) {
      const result=P.calculate({...input,pinion:String(p),gear:String(g)});
      rows.push({pinion:p,gear:g,...result,error:target!==null&&result.rollout!==null?result.rollout-target:null});
    }
    // Every row has whole positive pinion and gear counts from the checked ranges, so its ratio is a number.
    rows.sort((a,b)=>(a.error!==null&&b.error!==null?Math.abs(a.error)-Math.abs(b.error):(a.ratio as number)-(b.ratio as number))||a.pinion-b.pinion||a.gear-b.gear);
    return {rows:rows.slice(0,20),count:rows.length,target};
  }
  // Full pinion × driven-gear grid over the Gear finder ranges. Large ranges are capped, never silently.
  const CHART_LIMIT={pinions:30,gears:60};
  function gearChart(input: Record<string,string>) {
    const m=calculate(input),target=m.targetRollout??m.motor.rollout;
    const current={pinion:P.number(input.pinion,999999,false),gear:P.number(input.gear,999999,false)};
    if(!(isInt(m.pinionMin)&&isInt(m.pinionMax)&&isInt(m.gearMin)&&isInt(m.gearMax))||m.pinionMin>m.pinionMax||m.gearMin>m.gearMax)return {pinions:[],gears:[],cells:[],target,current,truncated:false};
    // The current gearing is always on the chart: the ranges widen to include it.
    const has=(v: number|null): v is number=>isInt(v)&&v>0,extended=(has(current.pinion)&&(current.pinion<m.pinionMin||current.pinion>m.pinionMax))||(has(current.gear)&&(current.gear<m.gearMin||current.gear>m.gearMax));
    const pMin=has(current.pinion)?Math.min(m.pinionMin,current.pinion):m.pinionMin,pMax=has(current.pinion)?Math.max(m.pinionMax,current.pinion):m.pinionMax;
    const gMin=has(current.gear)?Math.min(m.gearMin,current.gear):m.gearMin,gMax=has(current.gear)?Math.max(m.gearMax,current.gear):m.gearMax;
    const span=(a: number,b: number,limit: number,keep: number|null)=>{let start=a;if(has(keep)&&keep-a+1>limit)start=Math.min(keep,b)-limit+1;return Array.from({length:Math.min(b-a+1,limit)},(_,i)=>start+i);};
    const pinions=span(pMin,pMax,CHART_LIMIT.pinions,current.pinion),gearList=span(gMin,gMax,CHART_LIMIT.gears,current.gear);
    const cells=pinions.map(p=>gearList.map(g=>{
      const r=P.calculate({...input,pinion:String(p),gear:String(g)});
      return {pinion:p,gear:g,ratio:r.ratio,rollout:r.rollout,speedKmh:r.speedKmh,errorPercent:target&&r.rollout!==null?(r.rollout-target)/target*100:null};
    }));
    return {pinions,gears:gearList,cells,target,current,extended,truncated:pinions.length<pMax-pMin+1||gearList.length<gMax-gMin+1};
  }
  export { fields, defaults, number, clean, calculate, gears, gearChart, CHART_LIMIT };
