(function(root){
  const Fit=typeof module==='object'&&module.exports?require('./fit-model.js'):root.FitModel;
  const numbers={ratedRpm:['No-load motor RPM',10000000],ratedVoltage:['RPM measured at (V)',1000],motorTorque:['Motor torque (gf·cm)',1000000],torqueVoltage:['Torque measured at (V)',1000],rearDiameter:['Rear tyre diameter (mm)',1000]};
  const choices={motorType:['Unknown','Brushed DC','Brushless'],torqueType:['Unknown','Stall','Rated running']};
  const keys=[...Object.keys(numbers),...Object.keys(choices)];
  const blank=()=>Object.fromEntries(keys.map(k=>[k,choices[k]?'Unknown':'']));
  // Match numeric inputs (including exponent notation), with the same bounds
  // for typing, imported files and calculations. Never coerce blanks to zero.
  function number(value,max=Number.MAX_VALUE,zero=false){
    if(typeof value!=='string'||value.length>32||! /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()))return null;
    const n=Number(value);return Number.isFinite(n)&&n<=max&&(zero?n>=0:n>=0.000001)?n:null;
  }
  const positive=(value,max)=>number(value,max);
  function teeth(value){const n=number(value,999999);return Number.isInteger(n)?n:null;}
  function clean(input){
    if(input===undefined)return blank();
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid performance inputs.');
    const out=blank();
    for(const key of keys){const value=input[key]===undefined?out[key]:input[key];if(typeof value!=='string'||value.length>32)throw Error('Invalid '+(numbers[key]?.[0]||key)+'.');out[key]=value.trim();
      if(numbers[key]&&out[key]!==''&&positive(out[key],numbers[key][1])===null)throw Error('Enter a positive number for '+numbers[key][0]+'.');
      if(numbers[key]&&out[key]!=='')out[key]=String(Number(out[key]));
      if(choices[key]&&!choices[key].includes(out[key]))throw Error('Choose a valid '+(key==='motorType'?'motor type.':'torque type.'));
    }
    return out;
  }
  function baseline(input){
    if(input==null)return null;
    const out=clean(input);
    for(const key of ['pinion','gear']){const v=input[key];if(typeof v!=='string'||v.length>32||(v!==''&&teeth(v)===null))throw Error('Enter a whole tooth count from 1 to 999,999 for '+key+'.');out[key]=v===''?'':String(teeth(v));}
    return out;
  }
  const finite=value=>Number.isFinite(value)?value:null;
  /**
   * The motor and tyre figures as numbers: null when blank or not accepted.
   * @typedef {{ratedRpm: number|null, ratedVoltage: number|null, motorTorque: number|null, torqueVoltage: number|null, rearDiameter: number|null}} MotorNumbers
   */
  /** @param {Record<string,string>} [input] The setup's values, as text. */
  function calculate(input={}){
    const v=/** @type {MotorNumbers} */(Object.fromEntries(Object.entries(numbers).map(([k,[,max]])=>[k,positive(input[k],max)])));
    v.rearDiameter=Fit.diameter(v.rearDiameter);
    const p=teeth(input.pinion),g=teeth(input.gear),ratio=p&&g?g/p:null;
    const rpm=v.ratedRpm,torqueNm=v.motorTorque===null?null:v.motorTorque*0.0000980665,radius=v.rearDiameter===null?null:v.rearDiameter/2000;
    const knownTorque=['Stall','Rated running'].includes(input.torqueType),axleRpm=rpm&&ratio?finite(rpm/ratio):null;
    const axleTorque=knownTorque&&torqueNm&&ratio?finite(torqueNm*ratio):null;
    const rollout=radius&&ratio?finite(2*Math.PI*radius*1000/ratio):null;
    const speedKmh=axleRpm&&radius?finite(axleRpm*2*Math.PI*radius*60/1000):null;
    const forceN=axleTorque&&radius?finite(axleTorque/radius):null;
    const reasons=[];
    if(input.motorType!=='Brushed DC')reasons.push('Choose Brushed DC to use the linear motor model.');
    if(input.torqueType!=='Stall')reasons.push('Confirm that the torque figure is stall torque.');
    if(!rpm||!torqueNm)reasons.push('Enter no-load RPM and motor torque.');
    if(!v.ratedVoltage||!v.torqueVoltage)reasons.push('Enter the test voltage for both RPM and torque.');
    else if(Math.abs(v.ratedVoltage-v.torqueVoltage)>1e-9)reasons.push('RPM and torque test voltages must match; no voltage scaling is assumed.');
    const potentialPower=torqueNm!==null&&rpm!==null?finite(torqueNm*rpm*2*Math.PI/60/4):null;
    if(!reasons.length&&!(potentialPower>0))reasons.push('These ratings are too small to calculate a usable power curve.');
    const curveReady=!reasons.length;
    const peakPowerW=curveReady?potentialPower:null;
    // curveReady implies rpm was entered: an empty RPM adds a reason above.
    return {...v,ratio,axleRpm,rollout,speedKmh,torqueNm,axleTorque,forceN,curveReady,reasons,peakPowerW,peakMotorRpm:curveReady?/** @type {number} */(rpm)/2:null,torqueType:input.torqueType||'Unknown'};
  }
  function point(input,percent){
    const m=calculate(input);if(!m.curveReady||!Number.isFinite(percent)||percent<0||percent>100)return null;
    // curveReady is only true when no-load RPM and torque are both entered (see the reasons above).
    const rpm=/** @type {number} */(m.ratedRpm)*percent/100,torqueNm=/** @type {number} */(m.torqueNm)*(1-percent/100);
    return {rpm,torqueGfCm:torqueNm/0.0000980665,powerW:torqueNm*rpm*2*Math.PI/60,axleRpm:m.ratio?rpm/m.ratio:null,forceN:m.ratio&&m.rearDiameter?finite(torqueNm*m.ratio/(m.rearDiameter/2000)):null,speedKmh:m.ratio&&m.rearDiameter?rpm/m.ratio*Math.PI*m.rearDiameter*60/1000000:null};
  }
  const api={numbers,choices,keys,blank,number,positive,teeth,clean,baseline,calculate,point};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.PerformanceModel=api;
})(globalThis);

