// Extracted from SlotForge Paddock performance.js; standalone state adapter.
import * as PerformanceModel from './performance-model.ts';
import { esc } from './app.ts';
import { metricHeading, metricStyle } from './paddock-icons.ts';
import { Units, unitText, unitValue } from './units-ui.ts';
export let buildCurvePercent=50;
// app.ts changes it through this setter (an imported value cannot be assigned).
export function setBuildCurvePercent(percent: number){buildCurvePercent=percent;}
export const performanceMetrics: [key: string,label: string,unit: string,digits: number,multiplier: number][]=[
  ['ratio','Gear ratio',':1',3,1],['axleRpm','No-load rear-axle speed','RPM',0,1],
  ['speedKmh','No-load theoretical speed','km/h',2,1],['rollout','Rollout','mm/motor rev',2,1],
  ['axleTorque','Rear-axle torque from rating','gf·cm',1,1/0.0000980665],['forceN','Driving force from rating','N',2,1],
  ['peakPowerW','Estimated peak mechanical power','W',2,1],['peakMotorRpm','Motor speed at peak power','RPM',0,1]
];
// Number formatting lives in performance-format.ts (pure, so Node tests can load it); re-exported for the page.
import { performanceFormats, performanceFormat, performanceNumber } from './performance-format.ts';
export { performanceFormats, performanceFormat, performanceNumber };
export function performanceValue(m: Record<string,unknown>,key: string,d: number,multiplier=1,unit=''){return m[key]===null||m[key]===undefined?'—':unitValue((m[key] as number)*multiplier,unit,d);} // the keys asked for (performanceMetrics) are the model's number results; null and undefined are checked first
export function performanceStats(input: Record<string,string>){
  const m=PerformanceModel.calculate(input);
  return `<div class="performance-stats">${performanceMetrics.map(([key,label,unit,d,multiplier])=>`<div class="performance-stat" data-category="${metricStyle[key as keyof typeof metricStyle]/* every performanceMetrics key has a style */[0]}">${metricHeading(key,key==='forceN'?(m.torqueType==='Stall'?'Ideal stall driving force':'Ideal force at rated torque'):label)}<strong data-performance-result="${key}">${performanceValue(m,key,d,multiplier,unit)} <small>${Units.label(unit)}</small></strong></div>`).join('')}</div><p class="tiny muted">Torque and force are before drivetrain losses and grip limits. Torque basis: <strong>${esc(m.torqueType)}</strong> at ${performanceNumber(m.torqueVoltage)} V. RPM basis: ${performanceNumber(m.ratedVoltage)} V. ${m.torqueType==='Stall'?'Stall torque and force apply at zero speed, not at the no-load speed above.':m.torqueType==='Rated running'?'Rated torque and force apply at the manufacturer’s rated operating point, not at no-load RPM.':'Confirm the torque type to calculate axle torque and driving force.'}</p>`;
}
export function performanceCurve(input: Record<string,string>,kind: 'torque'|'power'){
  const m=PerformanceModel.calculate(input),torque=kind==='torque',max=torque?m.motorTorque:m.peakPowerW;
  if(!m.curveReady)return '';
  const x0=50,y0=24,w=280,h=130;
  const points=Array.from({length:41},(_,i)=>{const p=(PerformanceModel.point(input,i*2.5) as NonNullable<ReturnType<typeof PerformanceModel.point>>),v=torque?p.torqueGfCm:p.powerW;return `${x0+i/40*w},${y0+h-v/(max as number)*h}`;}).join(' '); // curveReady was checked above and 0–100 % is in range, so point() gives a value (and curveReady means max is a number)
  // The curve shape is unit-free; only the title and the top label follow the chosen torque unit.
  const title=torque?`Motor torque (${Units.label('gf·cm')})`:'Motor mechanical power (W)',cursor=x0+w*buildCurvePercent/100,top=torque?unitValue(max,'gf·cm',1):performanceNumber(max,1);
  return `<figure class="performance-curve"><figcaption>${title}</figcaption><svg viewBox="0 0 350 200" role="img" aria-label="${title} versus motor RPM. ${torque?'Torque decreases linearly from stall torque at zero RPM to zero at no-load RPM.':'Power peaks at half the no-load RPM.'}"><path class="curve-grid" d="M50 24H330M50 89H330M50 154H330"/><path class="curve-axis" d="M50 24V154H330"/><polyline class="curve-line ${torque?'torque':'power'}" points="${points}"/><line class="curve-cursor" data-curve-cursor x1="${cursor}" x2="${cursor}" y1="24" y2="154"/><text x="44" y="28" text-anchor="end">${top}</text><text x="44" y="157" text-anchor="end">0</text><text x="50" y="175">0</text><text x="190" y="175" text-anchor="middle">${performanceNumber((m.ratedRpm as number)/2,0)}</text><text x="330" y="175" text-anchor="end">${performanceNumber(m.ratedRpm,0)}</text><text x="190" y="194" text-anchor="middle">Motor RPM</text></svg></figure>`;
}
export function buildPerformanceReadout(input: Record<string,string>){
  const p=PerformanceModel.point(input,buildCurvePercent);if(!p)return '';
  return `<strong>${performanceNumber(p.rpm,0)} motor RPM</strong> · ${unitText(p.torqueGfCm,'gf·cm',1)} · ${performanceNumber(p.powerW)} W<br><span class="muted">${performanceNumber(p.axleRpm,0)} axle RPM · ${unitText(p.speedKmh,'km/h')} ·${performanceNumber(p.forceN)} N driving force (before losses / grip limits)</span>`;
}
