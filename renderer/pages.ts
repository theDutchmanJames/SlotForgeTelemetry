// A form field the browser rejects (a pinion of 9.5, say) inside a closed section would silently block its form: the
// browser cannot show the message on a field it cannot see. Open every section around it first.
import * as CalculatorModel from './calculator-model.ts';
import * as PerformanceModel from './performance-model.ts';
import * as PredictionModel from './prediction-model.ts';
import * as TelemetryModel from './telemetry-model.ts';
import { AnalyzeNav } from './analyze-nav.ts';
import { $, esc, renderCurves, state } from './app.ts';
import { BackupsUI } from './backups-view.ts';
import { CarSwitcher } from './car-switcher.ts';
import { GarageStrip } from './garage-strip.ts';
import { ChassisUI } from './chassis-view.ts';
import { PredictionUI } from './driver-feedback-view.ts';
import { GarageUI } from './garage-view.ts';
import { renderHelp } from './help.ts';
import { LapsUI } from './laps-view.ts';
import { activeLibraryId, library, libraryError, openLibraryTask, readLibrary, renderLibrary, updateLibraryStatus } from './library.ts';
import { magneticResults } from './magnetic-view.ts';
import { metricHeading, metricStyle } from './paddock-icons.ts';
import { performanceNumber, performanceStats } from './performance-view.ts';
import { RaceUI } from './race-ui.ts';
import { ResultFolders } from './result-folders.ts';
import { SettingsUI } from './settings-sheet.ts';
import { SetupsUI } from './setups-view.ts';
import { renderTelemetry } from './telemetry-view.ts';
import { TrackdayUI } from './trackday-view.ts';
import { Units, unitText, unitValue } from './units-ui.ts';
import { UpdatesUI } from './update-view.ts';
import { WorkshopUI } from './workshop-view.ts';
document.addEventListener('invalid',e=>{for(let d=((e.target as HTMLElement).closest?.('details') as HTMLDetailsElement|null|undefined);d;d=d.parentElement?.closest('details'))d.open=true;},true);
export let analysisId: string|null=null,analysisTopic='performance',selectedLibraryId: string|null=null;
// Other modules cannot assign an imported value, so they change these through the setters.
export function setAnalysisId(id: string|null){analysisId=id;}
export function setSelectedLibraryId(id: string|null){selectedLibraryId=id;}
export function liveStats(input: Record<string,string>){
  const m=TelemetryModel.calculate(input);
  return `<div class="performance-stats">${([
    ['Gear ratio',m.motor.ratio,':1',3,'ratio'],['No-load axle speed',m.motor.axleRpm,'RPM',0,'axleRpm'],
    ['No-load speed',m.motor.speedKmh,'km/h',2,'speedKmh'],['Rollout',m.motor.rollout,'mm/motor rev',2,'rollout'],
    ['Estimated peak mechanical power',m.motor.peakPowerW,'W',2,'peakPowerW'],['Estimated peak motor power / mass',m.powerToWeight,'W/kg',2,'powerToWeight']
  ] as [label: string,value: number|null,unit: string,digits: number,key: keyof typeof metricStyle][]/* each key is a metricStyle key */).map(([label,value,unit,digits,key])=>`<div class="performance-stat" data-category="${metricStyle[key][0]}">${metricHeading(key,label)}<strong data-performance-result="${key}">${unitValue(value,unit,digits)} <small>${Units.label(unit)}</small></strong>${key==='peakPowerW'?`<small class="metric-caption">at ${performanceNumber(m.motor.peakMotorRpm,0)} RPM</small>`:key==='powerToWeight'?`<small class="metric-caption">based on ${unitText(m.massG,'g')}</small>`:''}</div>`).join('')}</div><p class="hint">${m.motor.curveReady?'Peak mechanical power uses the ideal brushed DC model, before drivetrain losses; it is not a continuous rating.':'For power estimates, confirm brushed DC, stall torque and matching test voltages.'}${m.massG===null?' Add car weight for power-to-weight.':''}</p>`;
}
// The places in the menu, and the page section each one shows. The sections keep their names (telemetry, trackday,
// laps, analyze, feedback, library, settings), and so do the routes they always had: #telemetry still opens the Bench.
// New routes: #bench, #track, #logbook (#logbook/run, #logbook/compare, #logbook/setups, #logbook/setups/compare),
// #garage (#garage/cars). Driver Feedback belongs to a run, so the menu shows Track while it is open.
const PLACE: Record<string,string>={telemetry:'bench',trackday:'track',laps:'logbook',analyze:'logbook',feedback:'track',library:'garage',settings:'settings'};
const TITLE: Record<string,string>={telemetry:'Bench',trackday:'Track',laps:'Logbook',analyze:'Setups · Logbook',feedback:'Driver Feedback',library:'Garage',settings:'Settings'};
/** The page section, sub-page and topic a hash shows: new routes are read as the section's own route. A part the hash
 *  does not have is undefined, as split() gives it (and as the page handlers have always received it). */
export function pageOf(hash: string): [page: string,sub: string,topic: string]{
  const [place,sub,topic]=hash.replace(/^#/,'').split('/'),none=(undefined as unknown as string);
  if(place==='bench')return ['telemetry',sub,topic];
  if(place==='track')return ['trackday',sub,topic];
  if(place==='garage')return ['library',sub==='cars'?'garage':sub,topic];
  if(place==='logbook')return sub==='setups'?['analyze',topic,none]:['laps',sub==='laps'?none:sub,topic];
  return [place,sub,topic];
}
// navigate() renders straight away; the hashchange that follows the same change must not render the page a second time.
export let renderedHash: string|null=null;
export function navigate(route: string){if(location.hash!=='#'+route)location.hash=route;renderRoute();renderedHash=location.hash;}
export function hashChanged(){if(location.hash===renderedHash){renderedHash=null;return;}renderedHash=null;renderRoute();}
export function renderRoute(){
  if(location.hash==='#analyze/predicted'){history.replaceState(null,'','#feedback');}
  // Laps used to live in Analyze and Library: old links land on the Laps page.
  const moved={'#analyze/races':'#laps/run','#analyze/racecompare':'#laps/compare','#analyze/progress':'#laps','#analyze/records':'#laps','#library/races':'#laps'}[location.hash];if(moved)history.replaceState(null,'',moved);
  const [requested,sub,topic]=pageOf(location.hash),page=Object.hasOwn(PLACE,requested)?requested:'telemetry';
  for(const section of document.querySelectorAll('[data-page]'))section.hidden=section.dataset.page!==page;
  for(const link of document.querySelectorAll('[data-route]')){if(link.dataset.route===PLACE[page])link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
  document.title=`${TITLE[page]} · SlotForge Telemetry`;CarSwitcher.render();
  if(page==='trackday')TrackdayUI.render();
  if(page==='library'){readLibrary();renderLibrary();updateLibraryStatus();GarageStrip.render();}
  if(page==='analyze'){
    readLibrary();renderAnalysis();const compare=sub==='compare';
    $('#analysis-overview').hidden=compare;$('#analysis-compare').hidden=!compare;SetupsUI.route(compare);
    for(const link of document.querySelectorAll('[data-analysis-mode]')){if(link.dataset.analysisMode===(sub||'overview'))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
  }
  if(page==='settings'){
    const help=sub==='calculations';SettingsUI.route(page,sub);
    for(const link of (document.querySelectorAll('.settings-nav a') as NodeListOf<HTMLAnchorElement>)){if(link.hash.split('/')[1]===(sub||'appearance'))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
    if(help)renderHelp(topic);
  }
  AnalyzeNav.route(page,sub);LapsUI.route(page,sub);RaceUI.route(page,sub);GarageUI.route(page,sub);BackupsUI.route(page,sub);UpdatesUI.route(page,sub);
  PredictionUI.route(page);
}
export function setupOptions(id: string,selected: string|null){
  const select=($('#'+id) as HTMLSelectElement);select.innerHTML=library.map(item=>`<option value="${item.id}">${esc(item.setup.name)}</option>`).join('');select.value=selected||'';
}
export function renderAnalysis(){
  const available=!libraryError&&library.length>0;
  $('#analysis-empty').hidden=available;$('#analysis-content').hidden=!available;
  if(!available)return;
  if(!library.some(e=>e.id===analysisId))analysisId=library[0].id; // so the find below always has a match (item!)
  setupOptions('analysis-setup',analysisId);
  const item=library.find(e=>e.id===analysisId)!,input=CalculatorModel.inputOf(item.setup),m=PerformanceModel.calculate(input);
  $('#analysis-stats').innerHTML=performanceStats(input);$('#analysis-stats').className='analysis-summary';
  AnalyzeNav.refresh(item.setup);renderCurves(input,m);renderTelemetry(input);$('#magnetic-results').innerHTML=magneticResults(input,true);WorkshopUI.renderSaved();ChassisUI.renderSaved();selectAnalysisTopic(analysisTopic);SetupsUI.render();
}
export function selectAnalysisTopic(topic: string){
  analysisTopic=topic;
  for(const button of document.querySelectorAll('[data-analysis-topic]')){const active=button.dataset.analysisTopic===topic;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
  for(const panel of document.querySelectorAll('[data-analysis-panel]'))panel.hidden=panel.dataset.analysisPanel!==topic;
}
export function showSavedAnalysis(id: string,compare=false){SetupsUI.select(id,compare);navigate(compare?'analyze/compare':'analyze');}
export function focusSetupInput(name: string){
  if(Object.hasOwn(PredictionModel.fields,name)){PredictionUI.focus(name);return;}
  WorkshopUI.reveal(name);
  // Follow the active tyre-entry mode rather than focusing a hidden diameter input.
  if(name==='rearDiameter'&&state.setup.tyreMode==='rim')name='rimDiameter';
  const field=$('[name="'+name+'"]');if(!field)return;
  ResultFolders.forInput(field);
  for(let parent=field.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')(parent as HTMLDetailsElement).open=true;
  field.focus({preventScroll:true});(field.closest('.panel') as HTMLElement).scrollIntoView({block:'start'}); // every setup field sits in a .panel (checked for all of them)
}
export function initializePages(){
  window.addEventListener('hashchange',hashChanged);
  $('.next-step a').onclick=event=>{event.preventDefault();if(activeLibraryId&&library.some(e=>e.id===activeLibraryId))showSavedAnalysis(activeLibraryId);else navigate('analyze');};
  $('#analysis-setup').onchange=e=>{analysisId=(e.target as HTMLSelectElement).value;renderAnalysis();};
  $('#analysis-edit').onclick=()=>openLibraryTask('load',analysisId);
  for(const button of document.querySelectorAll('[data-edit-inputs]'))button.onclick=()=>{const task=openLibraryTask('load',analysisId);if(task)task.focus=button.dataset.editInputs;};
  for(const button of document.querySelectorAll('[data-analysis-topic]'))button.onclick=()=>selectAnalysisTopic(button.dataset.analysisTopic as string); // the selector guarantees data-analysis-topic
  renderRoute();
}
