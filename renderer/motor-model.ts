// Your motors, and what fitting another one does: which pinion keeps the top speed, which keeps the pull, and which
// sits between the two. Pure functions; the main process checks the stored list with the same motor() (garage-store.ts).
import * as P from './performance-model.ts';

  /** A motor's ratings as the Bench holds them: text, metric, blank or "Unknown" when not known. */
  export const RATINGS=['ratedRpm','ratedVoltage','motorTorque','torqueVoltage','torqueType','motorType'] as const;
  /** The parts of a motor you enter. weight is in grams, as text. */
  export type MotorValues={name:string;maker:string;weight:string;notes:string}&Record<typeof RATINGS[number],string>;
  function text(value: unknown,label: string,max: number){if(typeof value!=='string'||value.length>max)throw Error(`${label} must be text of at most ${max} characters.`);return value.trim();}
  // any: what the page sent, or a record from a file; every field is checked here.
  function motor(input: any): MotorValues{
    if(!input||typeof input!=='object')throw Error('Enter a motor.');
    const name=text(input.name??'','Motor name',200);if(!name)throw Error('Enter a motor name.');
    const ratings=P.clean(Object.fromEntries(RATINGS.filter(k=>input[k]!==undefined).map(k=>[k,input[k]])));
    const weight=text(input.weight??'','Motor weight',32),grams=P.positive(weight,1000);
    if(weight!==''&&grams===null)throw Error('Enter a motor weight between 0 and 1,000 g, or leave it blank.');
    return {name,maker:text(input.maker??'','Maker',200),...Object.fromEntries(RATINGS.map(k=>[k,ratings[k]])),weight:weight===''?'':String(grams),notes:text(input.notes??'','Notes',2000)} as MotorValues; // RATINGS gives every rating key
  }
  const same=(a: string|undefined,b: string|undefined)=>{const x=String(a??''),y=String(b??'');return x===y||(x!==''&&y!==''&&Number(x)===Number(y));};
  /** The listed motors whose ratings are exactly the ones on the Bench. A motor without a speed never matches. */
  function fitted<T extends MotorValues>(list: T[],setup: Record<string,string>): T[]{
    return list.filter(m=>m.ratedRpm!==''&&RATINGS.every(k=>same(m[k],setup[k])));
  }
  const percent=(now: number|null,before: number|null)=>now!==null&&before!==null&&before>0?(now/before-1)*100:null;
  /** One pinion of the swap table, against the car as it is on the Bench. */
  export type SwapRow={pinion:number;ratio:number;speedKmh:number|null;speed:number|null;pull:number|null;tags:('speed'|'pull'|'between'|'now')[]};
  /**
   * What another motor does to the car on the Bench. The driven gear is yours to choose; the table varies the pinion.
   * Speeds are only compared at the same test voltage, and pull only for the same kind of torque figure: nothing is scaled.
   */
  function swap(setup: Record<string,string>,next: MotorValues,gear=setup.gear){
    const before=P.calculate(setup),pinionNow=P.teeth(setup.pinion),gearNow=P.teeth(gear),gearBefore=P.teeth(setup.gear),notes: string[]=[];
    const fit=(pinion: number)=>P.calculate({...setup,...Object.fromEntries(RATINGS.map(k=>[k,next[k]])),gear:String(gearNow),pinion:String(pinion)});
    if(!pinionNow||!gearNow||!gearBefore)return {ready:false as const,notes:['Enter the pinion and driven gear on the Bench first.']};
    const nextRpm=P.positive(next.ratedRpm,P.numbers.ratedRpm[1]),nextTorque=P.positive(next.motorTorque,P.numbers.motorTorque[1]);
    const volts=(a: string|undefined,b: string|undefined)=>!a||!b||Number(a)===Number(b);
    const speedOk=before.ratedRpm!==null&&nextRpm!==null&&volts(setup.ratedVoltage,next.ratedVoltage);
    const kinds=setup.torqueType===next.torqueType&&next.torqueType!=='Unknown'&&setup.torqueType!==undefined;
    const pullOk=before.motorTorque!==null&&nextTorque!==null&&kinds&&volts(setup.torqueVoltage,next.torqueVoltage);
    if(before.ratedRpm===null||nextRpm===null)notes.push('Both motors need a no-load speed to compare top speed.');
    else if(!speedOk)notes.push('The two speeds were measured at different voltages, so top speed cannot be compared.');
    else if(!setup.ratedVoltage||!next.ratedVoltage)notes.push('A test voltage is missing; the comparison assumes both speeds were measured at the same voltage.');
    if(before.motorTorque===null||nextTorque===null)notes.push('Both motors need a torque figure to compare pull.');
    else if(!kinds)notes.push('Both torque figures must be of the same known kind (stall or rated running) to compare pull.');
    else if(!pullOk)notes.push('The two torque figures were measured at different voltages, so pull cannot be compared.');
    if(!speedOk&&!pullOk)return {ready:false as const,notes};
    // Speed goes with pinion ÷ gear × RPM, pull with torque × gear ÷ pinion: solve each for the pinion that changes nothing.
    const scale=pinionNow*gearNow/gearBefore;
    const speedPinion=speedOk?scale*before.ratedRpm!/nextRpm!:null,pullPinion=pullOk?scale*nextTorque!/before.motorTorque!:null; // speedOk and pullOk need these numbers
    // Between the two, speed and pull change by the same share.
    const between=speedPinion!==null&&pullPinion!==null?Math.sqrt(speedPinion*pullPinion):null;
    const whole=(v: number|null)=>v===null?null:Math.max(1,Math.round(v));
    const marks={speed:whole(speedPinion),pull:whole(pullPinion),between:whole(between)};
    const wanted=[pinionNow,...Object.values(marks).filter((v): v is number=>v!==null)];
    let from=Math.max(1,Math.min(...wanted)-1),to=Math.max(...wanted)+1;
    const truncated=to-from>19;if(truncated){const middle=marks.between??pinionNow;from=Math.max(1,middle-9);to=from+19;}
    const rows: SwapRow[]=Array.from({length:to-from+1},(_,i)=>{const pinion=from+i,after=fit(pinion);
      return {pinion,ratio:gearNow/pinion,speedKmh:speedOk?after.speedKmh:null,speed:speedOk?percent(after.speedKmh===null?nextRpm!*pinion/gearNow:after.speedKmh,after.speedKmh===null?before.ratedRpm!*pinionNow/gearBefore:before.speedKmh):null,
        pull:pullOk?percent(nextTorque!*gearNow/pinion,before.motorTorque!*gearBefore/pinionNow):null,
        tags:[...(marks.speed===pinion?['speed' as const]:[]),...(marks.pull===pinion?['pull' as const]:[]),...(marks.between===pinion?['between' as const]:[]),...(pinionNow===pinion&&gearNow===gearBefore?['now' as const]:[])]};
    });
    return {ready:true as const,notes,rows,speedPinion,pullPinion,between,suggested:marks.between??marks.speed??marks.pull??pinionNow,truncated};
  }
  /** The car's weight after the swap: only when it and both motors' weights are known. */
  function weightAfter(total: string|undefined,old: MotorValues|null,next: MotorValues){
    const car=P.positive(total,100000),a=P.positive(old?.weight,1000),b=P.positive(next.weight,1000);
    if(car===null||a===null||b===null)return null;const after=Number((car-a+b).toFixed(2));return after>0?after:null;
  }
  export { motor, fitted, swap, weightAfter };
