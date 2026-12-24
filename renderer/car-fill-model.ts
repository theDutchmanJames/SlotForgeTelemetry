// A Paddock car's motor, gears, tyre and weight as Bench values. Paddock keeps them as text, so a value is only used
// when it can be read without guessing; anything else is named instead of filled in.
import * as Fit from './fit-model.ts';
import * as P from './performance-model.ts';

  type Setup=Record<string,string>;
  /** One value to fill in: the Bench field, what the Bench has and what Paddock has, metric. */
  export type Fill={field:string;label:string;unit:string;before:string;after:string};
  // "20.5", "20,5", "20.5 mm", "21,500 rpm", "25k": a number with, at most, its own unit.
  function read(raw: unknown,units: string[],thousands=false): number|null{
    let s=String(raw??'').trim().toLowerCase();if(!s)return null;
    const unit=units.find(u=>s.endsWith(u));if(unit)s=s.slice(0,-unit.length).trim();
    let factor=1;if(thousands&&/^\d+(?:[.,]\d+)?\s*k$/.test(s)){factor=1000;s=s.slice(0,-1).trim();}
    else if(thousands&&/^\d{1,3}(?:[., ]\d{3})+$/.test(s))s=s.replace(/[., ]/g,'');
    if(!/^\d+(?:[.,]\d+)?$/.test(s))return null;
    const n=Number(s.replace(',','.'))*factor;return Number.isFinite(n)&&n>0?n:null;
  }
  function fill(technical: Record<string,string>|null|undefined,setup: Setup){
    const t=technical||{},values: Fill[]=[],unread: {label:string;value:string}[]=[];
    const add=(field: string,label: string,unit: string,after: string,before=setup[field]||'')=>values.push({field,label,unit,before,after});
    const number=(source: string,field: string,label: string,unit: string,units: string[],ok: (n: number)=>boolean,thousands=false)=>{
      const raw=String(t[source]??'').trim();if(!raw)return false;const n=read(raw,units,thousands);
      if(n===null||!ok(n)){unread.push({label,value:raw});return false;}
      add(field,label,unit,String(Number(n.toPrecision(9))));return true;
    };
    const teeth=(n: number)=>P.teeth(String(n))!==null,max=(limit: number)=>(n: number)=>n<=limit;
    number('pinion','pinion','Pinion','teeth',['teeth','t'],teeth);
    number('gear','gear','Driven gear','teeth',['teeth','t'],teeth);
    // Another speed or torque than the Bench has: the Bench's voltage and kind of torque belong to the old figure, so they
    // are emptied when Paddock does not say.
    const isOther=()=>{const v=values[values.length-1];return Number(v.before)!==Number(v.after);};let otherTorque=false;
    // The motor's rating; your own measurement when Paddock has no rating.
    const rated=String(t.ratedRpm??'').trim()!=='',rpm=rated?'ratedRpm':'measuredRpm',volt=rated?'ratedVoltage':'measuredVoltage';
    if(number(rpm,'ratedRpm',rated?'Motor speed':'Motor speed, measured','RPM',['rpm'],max(P.numbers.ratedRpm[1]),true)){const other=isOther();if(!number(volt,'ratedVoltage','Speed measured at','V',['volts','volt','v'],max(1000))&&other)add('ratedVoltage','Speed measured at','V','');}
    if(number('motorTorque','motorTorque','Motor torque','gf·cm',['gf·cm','gf.cm','gfcm','g·cm','g.cm','gcm','g'],max(P.numbers.motorTorque[1]))){otherTorque=isOther();if(!number('torqueVoltage','torqueVoltage','Torque measured at','V',['volts','volt','v'],max(1000))&&otherTorque)add('torqueVoltage','Torque measured at','V','');}
    for(const [field,label] of [['torqueType','Torque rating'],['motorType','Motor type']]){const v=String(t[field]??'').trim(),known=P.choices[field].find(c=>c.toLowerCase()===v.toLowerCase());if(known&&known!=='Unknown')add(field,label,'',known);else{if(v&&!known)unread.push({label,value:v});if(field==='torqueType'&&otherTorque)add(field,label,'','Unknown');}}
    const tyreNow=setup.tyreMode==='rim'?String(rimDiameter(setup)??''):setup.rearDiameter||'';
    const at=values.length;if(number('rearDiameter','rearDiameter','Rear tyre','mm',['mm'],n=>Fit.diameter(n)!==null))values[at].before=tyreNow;
    number('weight','totalWeight','Car weight','g',['grams','gram','g'],max(100000));
    const differs=(v: Fill)=>v.before!==v.after&&!(v.before!==''&&Number(v.before)===Number(v.after));
    return {values,changes:values.filter(differs),unread};
  }
  function rimDiameter(setup: Setup){const rim=P.positive(setup.rimDiameter,1000),rubber=P.positive(setup.tyreThickness,500);return rim===null||rubber===null?null:rim+2*rubber;}
  /** The chosen values written into a copy of the setup. A measured tyre replaces rim + thickness entry. */
  function apply(setup: Setup,values: Fill[]): Setup{
    const out={...setup};for(const v of values){out[v.field]=v.after;if(v.field==='rearDiameter')out.tyreMode='diameter';}return out;
  }
  export { read, fill, apply };
