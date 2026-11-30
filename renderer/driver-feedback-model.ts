import * as A from './prediction-model.ts';
import * as P from './performance-model.ts';
import * as M from './magnetic-model.ts';
import * as H from './chassis-model.ts';
import * as T from './telemetry-model.ts';
import * as Engine from './feedback-engine.ts';
import * as Routes from './feedback-routes.ts';

  const steps=[['experience','Your experience','No measurements'],['checks','First checks','Something to try'],['setup','Your setup','Use what you know'],['measure','Look deeper','Optional measurements'],['test','Try & learn','Keep what works']];
  const descriptions={unknown:'Watch one familiar corner at a comfortable speed. Notice which part of the car moves first.',tip:'The car lifts onto its outside wheels or rolls onto its side.',slide:'The rear steps out more than you want while the guide stays in the slot.',snap:'The rear slides, then suddenly grips or snaps back.',guide:'The front leaves the slot or goes straight on without first rolling over.',hop:'The car bounces, shakes or chatters instead of running smoothly.',slow:'It feels weak or struggles to accelerate. Note whether the tyres spin.',brake:'It slows too abruptly, too little or turns sideways while braking.',fade:'The behaviour gets worse as the run continues.',consistent:'You want repeatable laps and fewer incidents, not just one fast lap.'};
  function context(input: Record<string,any>){
    // Preserve the recorded experiment's scope without recursive outcome records.
    const omitted=new Set(['name','adviceStep','adviceMeasurement','adviceResultContext','chassisRunSnapshots','adviceCheckLog','adviceRouteSkipped','adviceUnavailable','adviceSecondary']);
    const values={...A.defaults(),...input};
    return JSON.stringify(Object.fromEntries(Object.keys(values).sort().filter(k=>!omitted.has(k)&&typeof values[k]==='string').map(k=>[k,values[k]])));
  }
  function matchesRecorded(raw: string,input: Record<string,any>){try{return context(JSON.parse(raw))===context(input);}catch{return false;}}
  function record(input: Record<string,any>){
    if(!['better','same','worse','clear','fault','different','unable','uncertain'].includes(input.adviceOutcome))throw Error('Choose an observed result before recording it.');
    if(input.adviceTestKind==='inspection'&&['better','same','worse'].includes(input.adviceOutcome))throw Error('For an inspection, record a fault, no fault, or an uncertain result. Choose a change if you tested an adjustment.');
    if(input.adviceTestKind==='change'&&['clear','fault'].includes(input.adviceOutcome))throw Error('For a change, record whether it helped. Choose an inspection if you were checking for a fault.');
    if(!input.adviceTestChange?.trim())throw Error('Describe the one check or change you tested first.');
    const value=context(input);if(value.length>30000)throw Error('This investigation is too large to record. Export it and start a separate test setup.');
    return value;
  }
  function newInvestigation(input: Record<string,any>,symptom: string,allowUnknown=false){
    if(!Object.hasOwn(descriptions,symptom)||(symptom==='unknown'&&!allowUnknown))throw Error('Choose the new behaviour first.');
    const next={...input},defaults=A.defaults();
    const reset=[...Object.keys(Routes.fields).filter(k=>k!=='adviceSystem'),'adviceSymptom','advicePhase','advicePower','adviceDirection','adviceRecentChange','adviceWheelspin','adviceBrakeFeel','adviceGoal','adviceNotes','adviceStep','adviceMeasurement','adviceProposal','adviceTestChange','adviceTestObservations','adviceTestKind','adviceTestId','adviceTestAction','adviceOutcome','adviceResultContext'];
    for(const k of reset)next[k]=defaults[k];next.adviceSymptom=symptom;return next;
  }
  function resetInvestigation(input: Record<string,any>){
    const next=newInvestigation(input,'unknown',true),defaults=A.defaults();
    for(const k of ['adviceUseSetup','adviceCheckLog','adviceChecks','adviceBody','adviceTrack','adviceTyres','adviceController','adviceRules','adviceParts','adviceSystem'])next[k]=defaults[k];
    return next;
  }
  /** @param input The setup's values. */
  function analyze(input: Record<string,any>={}){
    const route=Routes.resolve(input),effective={...input};
    // Stored answers remain editable; inactive branches do not steer the current investigation.
    for(const k of Object.keys(Routes.fields))if(Routes.fields[k as keyof typeof Routes.fields].type==='select'&&!route.active.includes(k)&&!['adviceTestKind','adviceSecondary'].includes(k))effective[k]='unknown';
    if(!route.active.includes('adviceWheelspin'))effective.adviceWheelspin='unknown';
    if(route.symptom!=='brake')effective.adviceBrakeFeel='unknown';
    Object.assign(effective,route.overrides,{adviceSymptom:route.symptom});
    const r=A.analyze(effective),use=input.adviceUseSetup==='yes',mass=use?T.calculate(input).massG:null;
    const body=P.positive(input.adviceBodyMass,100000),issues: string[]=[];
    const bodyShare=mass!==null&&body!==null&&body<mass?body/mass*100:null;
    if(body!==null&&mass!==null&&body>=mass)issues.push('Body assembly mass must be less than the ready-to-drive car mass. Check both weighings.');
    const magnetic: Partial<ReturnType<typeof M.calculate>>=use?M.calculate(input,mass):{},chassis=use?H.calculate(input):{};
    const net=use&&input.advicePullMethod==='net'&&input.adviceRails==='yes'&&!magnetic.error;
    const resultState=input.adviceOutcome&&input.adviceOutcome!=='unknown'?(input.adviceResultContext?(matchesRecorded(input.adviceResultContext,input)?'recorded':'changed'):'draft'):'none';
    const d={base:r,usingSetup:use,mass,body,bodyShare,issues:[...r.issues,...issues],magnetic,net,chassis,resultState,route,originalInput:input};
    const result=Engine.interpret(effective,d);
    return {...d,...result,next:result.questions};
  }
  export { steps, descriptions, context, record, newInvestigation, resetInvestigation, analyze };
