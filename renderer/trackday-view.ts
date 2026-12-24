// SlotForge Remake (Pit Board): Track day. One session (car, track, lane, driver from your garage), today's runs as
// columns side by side with the verdict against the run before and the quickest marked, and the next run as the last
// column: change the setup with steppers, type laps one box at a time (or paste), see the verdict as you type.
// When a change wins, "Keep this change" writes it to the workbench setup.
import * as ManualLapsModel from './manual-laps-model.ts';
import * as RaceModel from './race-model.ts';
import * as SetupSheet from './setup-sheet.ts';
import * as TelemetryModel from './telemetry-model.ts';
import * as TrackdayModel from './trackday-model.ts';
import * as UnitSystem from './units.ts';
import { calculationInput, esc, fillInputs, persist, schedulePersist, state, toast } from './app.ts';
import { GarageUI } from './garage-view.ts';
import { updateLibraryStatus } from './library.ts';
import { ManualLapsUI } from './manual-laps-ui.ts';
import { TyreWatchUI } from './tyre-watch.ts';
import { PredictionUI } from './driver-feedback-view.ts';
import { RaceUI } from './race-ui.ts';
import type { UiRun } from './race-ui.ts';
import { Units, displayInput, unitText } from './units-ui.ts';
export const TrackdayUI=(()=>{
  const KEY='slotforge.telemetry.trackday.v1',q=((s=>document.querySelector(s)) as (selector: string) => HTMLElement),M=()=>TrackdayModel;
  let ctx={car:'',track:'',lane:1,driver:'',sequence:false},busy=false,laps: string[]=[],dismissed='',extra='',pasteOpen=false,/* The imported run whose laps are used, and the one picked in the list. */timing='',picked='';
  /** A setup change Track day reads from the last run (TrackdayModel.autoChanges). */ type AutoChange = ReturnType<typeof TrackdayModel.autoChanges>[number];
  const time=(ms: number|null)=>Number.isFinite(ms)?((ms as number/* finite */)/1000).toFixed(3):'—';
  const clock=(iso: string)=>new Date(iso).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  function save(){try{localStorage.setItem(KEY,JSON.stringify(ctx));}catch{/* Works for this session. */}}
  // Steppers for the setup fields a run records. Weight and tyre in their display units; stored metric.
  const STEPS: [field: string,label: string,step: number,digits: number][]=[['pinion','Pinion',1,0],['gear','Gear',1,0],['totalWeight','Weight',1,1],['rearDiameter','Rear tyre',0.1,2]];
  function init(){
    try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v)ctx={car:String(v.car||''),track:String(v.track||''),lane:Number.isInteger(v.lane)&&v.lane>=1&&v.lane<=64?v.lane:1,driver:String(v.driver||''),sequence:v.sequence===true};}catch{/* Defaults. */}
    q('[data-route=telemetry]').insertAdjacentHTML('afterend','<a href="#trackday" data-route="trackday">Track day</a>');
    q('[data-page=telemetry]').insertAdjacentHTML('afterend',`<section data-page="trackday" hidden><div class="page-head"><div><p class="eyebrow" id="trackday-eyebrow">AT THE TRACK</p><h1>Today at the track</h1></div><div class="actions"><button type="button" class="btn ghost" id="trackday-sheet">Setup sheet</button><a class="btn" href="#laps" id="trackday-wall">Open in the Logbook</a></div></div>
    <section class="panel td-session" aria-label="Session">
     <label class="td-pick"><span>Car</span><input id="trackday-car" maxlength="200" autocomplete="off" list="trackday-car-list" placeholder="Choose a car"></label>
     <label class="td-pick"><span>Track</span><input id="trackday-track" maxlength="200" autocomplete="off" list="trackday-track-list" placeholder="Choose a track"></label>
     <datalist id="trackday-car-list"></datalist><datalist id="trackday-track-list"></datalist>
     <div class="td-pick"><span>Lane</span><div class="td-lanes" id="trackday-lanes" role="group" aria-label="Lane"></div><input id="trackday-lane" type="number" min="1" max="64" step="1" inputmode="numeric" aria-label="Lane number"></div>
     <label class="td-pick"><span>Driver</span><input id="trackday-driver" maxlength="200" autocomplete="off" placeholder="optional"></label>
     <span class="td-grow"></span><span class="td-setup" id="trackday-setup"></span>
     <p class="hint td-lane-info" id="trackday-lane-info"></p></section>
    <div class="td-board td-slot" id="trackday-board" aria-live="polite"></div>
    <div class="td-keep" id="trackday-keep" hidden></div></section>`);
    (q('#trackday-car') as HTMLInputElement).value=ctx.car;(q('#trackday-track') as HTMLInputElement).value=ctx.track;(q('#trackday-lane') as HTMLInputElement).value=String(ctx.lane);(q('#trackday-driver') as HTMLInputElement).value=ctx.driver;
    for(const id of ['car','track','lane','driver'])q('#trackday-'+id).addEventListener('input',()=>{if(id==='lane')timing='';/* another heat */ctx={...ctx,car:(q('#trackday-car') as HTMLInputElement).value,track:(q('#trackday-track') as HTMLInputElement).value,lane:Number((q('#trackday-lane') as HTMLInputElement).value),driver:(q('#trackday-driver') as HTMLInputElement).value};save();render();});
    q('#trackday-lanes').onclick=e=>{const b=(e.target as HTMLElement).closest('[data-lane]');if(!b)return;timing='';ctx.lane=Number(b.dataset.lane);(q('#trackday-lane') as HTMLInputElement).value=String(ctx.lane);save();render();};
    q('#trackday-sheet').onclick=()=>{try{SetupSheet.download(state.setup,{units:Units.prefs});toast('Setup sheet downloaded.');}catch(e){toast('Could not create setup sheet: '+(e as Error).message);}};
    q('#trackday-wall').onclick=e=>{const last=valid()?M().previous(RaceUI.runs(),context()):null;if(last){e.preventDefault();RaceUI.openRun(last.id);}};
    // The board is rebuilt often; its controls are handled here once.
    const board=q('#trackday-board');
    board.addEventListener('click',e=>{
      const step=(e.target as HTMLElement).closest('[data-step]');if(step){stepField(step.dataset.step as string/* selected by [data-step] */,Number(step.dataset.dir));return;}
      const feel=(e.target as HTMLElement).closest('[data-trackday-feel]') as HTMLElement|null;
      if(feel){const run=RaceUI.runs().find(r=>r.id===feel.dataset.trackdayFeel);if(run)PredictionUI.fromRun({name:run.sessionName.split(' · ')[0],change:M().changeOf(run)||'',typical:time(RaceModel.statistics(run).median)});return;}
      const open=(e.target as HTMLElement).closest('[data-trackday-open]');if(open){RaceUI.openRun(open.dataset.trackdayOpen as string/* selected by [data-trackday-open] */);return;}
      if((e.target as HTMLElement).closest('#trackday-timing-use')){useTiming(picked);return;}
      if((e.target as HTMLElement).closest('#trackday-timing-off')){timing='';render();focusLap(0);return;}
      if((e.target as HTMLElement).closest('#trackday-timing-refresh')){RaceUI.refreshLocal().then(render);return;}
      if((e.target as HTMLElement).closest('#trackday-save'))saveRun();
      if((e.target as HTMLElement).closest('#trackday-paste-toggle')){pasteOpen=!pasteOpen;const box=q('#trackday-paste');box.hidden=!pasteOpen;if(pasteOpen)q('#trackday-laps').focus();}
    });
    board.addEventListener('input',e=>{
      const box=((e.target as HTMLElement).closest('[data-lap]') as HTMLInputElement|null);
      if(box){const i=Number(box.dataset.lap),parts=box.value.split(/[\s;]+/).filter(Boolean);
        if(parts.length>1){laps.splice(i,parts.length,...parts);render();focusLap(i+parts.length);return;}
        laps[i]=box.value;while(laps.length&&!String(laps.at(-1)).trim())laps.pop();(q('#trackday-laps') as HTMLTextAreaElement).value=laps.join('\n');live();return;}
      if((e.target as HTMLElement).id==='trackday-laps'){const area=(e.target as HTMLTextAreaElement),caret=area.selectionEnd,text=area.value;laps=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);render();const again=(q('#trackday-laps') as HTMLTextAreaElement);if(again){again.value=text;again.focus();again.setSelectionRange(caret,caret);}return;}
      if((e.target as HTMLElement).id==='trackday-change'){extra=(e.target as HTMLInputElement).value;live();}
    });
    board.addEventListener('change',e=>{if((e.target as HTMLElement).id==='trackday-timing')picked=(e.target as HTMLSelectElement).value;if((e.target as HTMLElement).id==='trackday-sequence'){ctx.sequence=(e.target as HTMLInputElement).checked;save();live();}});
    board.addEventListener('keydown',e=>{const box=((e.target as HTMLElement).closest('[data-lap]') as HTMLInputElement|null);if(!box)return;const i=Number(box.dataset.lap);
      if(e.key==='Enter'){e.preventDefault();if(!q(`[data-lap="${i+1}"]`))render();focusLap(i+1);}
      else if(e.key==='Backspace'&&!box.value&&i>0){e.preventDefault();focusLap(i-1);}});
    q('#trackday-keep').addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('button');if(!b)return;if(b.dataset.keep==='no'){dismissed=(b.dataset.run as string);render();}else keepChange(b.dataset.run);});
  }
  const context=()=>({car:ctx.car.trim(),track:ctx.track.trim(),lane:ctx.lane,driver:ctx.driver.trim()});
  const valid=()=>M().validContext(context());
  const garageTrack=()=>typeof GarageUI==='undefined'?null:GarageUI.tracks().find(t=>t.name.trim().toLowerCase()===ctx.track.trim().toLowerCase())||null;
  const laneLength=()=>garageTrack()?.lanes.find(l=>l.lane===ctx.lane)?.lengthM??null;
  function suggest(){
    if(!q('#trackday-car-list')||typeof GarageUI==='undefined')return;
    const opt=(v: string)=>`<option value="${esc(v)}"></option>`;
    q('#trackday-car-list').innerHTML=GarageUI.cars().filter(c=>!c.archived).map(c=>opt(c.name)).join('');q('#trackday-track-list').innerHTML=GarageUI.tracks().map(t=>opt(t.name)).join('');
    const car=GarageUI.byRef(state.setup.carRef||'');if(!ctx.car.trim()&&car){ctx.car=car.name;(q('#trackday-car') as HTMLInputElement).value=car.name;save();}
    render();
  }
  function useCar(name: string){timing='';ctx.car=name;(q('#trackday-car') as HTMLInputElement).value=name;save();render();}
  function focusLap(i: number){const box=(q(`[data-lap="${i}"]`) as HTMLInputElement);if(box){box.focus();box.select?.();}}
  // Typed laps, or null with a message when they cannot be read yet.
  function typed(){const text=laps.map(s=>String(s).trim()).filter(Boolean).join('\n');if(!text)return {laps:null,error:''};try{return {laps:ManualLapsModel.parse(text),error:''};}catch(e){return {laps:null,error:(e as Error).message};}}
  // Laps from Timing: the chosen imported run, or null while the laps are typed.
  const timingRun=()=>timing?RaceUI.runs().find(r=>r.id===timing&&r.entryKind!=='manual')||null:null;
  // What the next run will hold: the laps of the chosen Timing run, or the typed ones.
  function entered(){const run=timingRun();if(!run)return {...typed(),sequence:ctx.sequence,run:null};const t=M().timingLaps(run);return {laps:t.laps.length?t.laps:null,error:'',sequence:t.sequenceConfirmed,run};}
  // The run to compare with: the one before now, or before the chosen Timing run was driven.
  function priorOf(run: UiRun|null){const runs=RaceUI.runs();return valid()?M().previous(run?runs.filter(r=>r.startedAt<run.startedAt):runs,context()) as UiRun|null/* one of the runs passed in */:null;}
  const same=(a: string,b: string)=>a.trim().toLowerCase()===b.trim().toLowerCase();
  function useTiming(id: string){
    const run=RaceUI.runs().find(r=>r.id===id);if(!run)return;timing=id;
    // Whose laps these are is Timing's to say: car, track and lane come from the run. The names can still be changed.
    const now=context();if(run.lane>=1&&run.lane<=64)ctx.lane=run.lane;ctx.car=run.car;ctx.track=run.track;
    const moved=(!!now.car&&!same(now.car,run.car))||(!!now.track&&!same(now.track,run.track))||now.lane!==ctx.lane;
    (q('#trackday-car') as HTMLInputElement).value=ctx.car;(q('#trackday-track') as HTMLInputElement).value=ctx.track;(q('#trackday-lane') as HTMLInputElement).value=String(ctx.lane);save();render();if(moved)toast(`${run.car}, ${run.track}, lane ${ctx.lane}, as Timing recorded it. Check that the Bench has this car's setup.`);
  }
  const timingLabel=(r: UiRun)=>`${clock(r.startedAt)} · ${r.car} · lane ${r.lane} · ${r.driver} · ${r.laps.length} lap${r.laps.length===1?'':'s'}`;
  function timingPicker(){
    const list=M().timingRuns(RaceUI.runs(),context()) as UiRun[],refresh=RaceUI.localConnected()?`<button type="button" class="text-button" id="trackday-timing-refresh"${RaceUI.localBusy()?' disabled':''}>Look for new runs</button>`:'';
    if(!list.length)return refresh?`<p class="td-timing-none">No new runs from Timing today. Timing passes a run on once you end it. ${refresh}</p>`:'<p class="td-timing-none">Timing on this computer? <a href="#settings/paddock">Read the shared library</a> and use its laps here.</p>';
    if(!list.some(r=>r.id===picked))picked=list[0].id;
    return `<div class="td-timing"><label class="td-label" for="trackday-timing">From Timing, today</label><select id="trackday-timing">${list.slice(0,20).map(r=>`<option value="${esc(r.id)}"${r.id===picked?' selected':''}>${esc(timingLabel(r))}</option>`).join('')}</select><div class="td-timing-actions"><button type="button" class="btn small" id="trackday-timing-use">Use these laps</button>${refresh}</div></div>`;
  }
  // A stepper writes to the workbench setup, exactly as typing in its field would.
  // A recorded setup value in the chosen units: tyre and weight convert, teeth and RPM do not.
  const shown=(field: string,v: string)=>field==='rearDiameter'?unitText(+v,'mm',2):field==='weight'?unitText(+v,'g',1):String(v)+(field==='ratedRpm'?' rpm':'');
  const changeText=(c: AutoChange)=>`${c.label} ${shown(c.field,c.from)} → ${shown(c.field,c.to)}`;
  function stepField(field: string,dir: number){
    const rule=STEPS.find(s=>s[0]===field);if(!rule)return;
    if(field==='rearDiameter'&&state.setup.tyreMode==='rim')return;
    const now=Number(state.setup[field])||0,next=Math.max(rule[0]==='pinion'||rule[0]==='gear'?1:0,Number((now+dir*rule[2]).toFixed(rule[3])));
    state.setup[field]=String(next);fillInputs();schedulePersist();updateLibraryStatus();render();
  }
  function keepChange(id: string|undefined){
    const run=RaceUI.runs().find(r=>r.id===id),changes=M().keepable(run,state.setup);if(!changes.length)return;
    const map: Record<string,string>={pinion:'pinion',gear:'gear',weight:'totalWeight',rearDiameter:'rearDiameter',ratedRpm:'ratedRpm'};
    for(const c of changes){state.setup[map[c.field]]=String(c.to);if(c.field==='rearDiameter')state.setup.tyreMode='diameter';}
    fillInputs();persist();updateLibraryStatus();toast(`Kept on the workbench: ${changes.map(c=>`${c.label} ${shown(c.field,c.to)}`).join(', ')}. Save the setup to keep it in the library.`);render();
  }
  function bars(run: UiRun){
    const st=RaceModel.statistics(run),inc=run.laps.filter(l=>l.valid&&!l.pit).map(l=>l.durationMs);if(!inc.length)return '';
    const lo=Math.min(...inc),cap=(st.median??lo)*1.03;
    return `<div class="td-bars" aria-hidden="true">${run.laps.slice(0,40).map(l=>{const ok=l.valid&&!l.pit,slow=!ok||l.durationMs>cap,h=slow?100:Math.round(18+82*(l.durationMs-lo)/((cap-lo)||1));return `<i class="${!ok?'out':l.durationMs===st.best?'best':slow?'slow':''}" data-h="${h}"></i>`;}).join('')}</div>`;
  }
  function verdictChip(run: UiRun,before: UiRun|null){
    if(!before)return '<div class="td-verdict base">The baseline</div>';
    const m=(M().compare(run,before).find(r=>r.key==='median') as ReturnType<typeof TrackdayModel.compare>[number]); // compare() always has a median row
    if(m.verdict==='unavailable')return '<div class="td-verdict base">No typical lap to compare</div>';
    if(m.verdict==='same')return `<div class="td-verdict base">About the same as ${esc(before.sessionName.split(' · ')[0])}</div>`;
    return `<div class="td-verdict ${m.verdict==='better'?'good':'bad'}">${m.verdict==='better'?'▲':'▼'} ${time(Math.abs((m.delta as number)))} s ${m.verdict==='better'?'quicker':'slower'} than ${esc(before.sessionName.split(' · ')[0].toLowerCase())}</div>`;
  }
  function runColumn(run: UiRun,before: UiRun|null,best: UiRun|null,label?: string){
    const st=RaceModel.statistics(run),change=M().changeOf(run),tone=before?(M().compare(run,before).find(r=>r.key==='median') as {verdict:string}).verdict:''; // compare() always has a median row
    return `<section class="panel td-run${run===best?' quickest':''}" data-run="${esc(run.id)}">${run===best?'<span class="td-crown">Quickest</span>':''}
     <div class="td-run-head"><b>${esc(label||run.sessionName.split(' · ')[0])}</b><small>${esc(label?new Date(run.startedAt).toLocaleDateString():clock(run.startedAt))} · ${st.count} lap${st.count===1?'':'s'}</small></div>
     <span class="${change&&change!=='No change'?'td-chg':'td-chg none'}">${esc(change||'no change noted')}</span>
     <div><span class="td-label">Typical lap</span><strong class="td-big${tone==='better'?' good':tone==='worse'?' bad':''}">${time(st.median)}</strong></div>
     <div class="td-pair"><span>Best<b>${time(st.best)}</b></span><span>Spread<b>${time(st.spread)}</b></span></div>
     ${bars(run)}${verdictChip(run,before)}<div class="td-run-actions"><button type="button" class="btn small ghost" data-trackday-open="${esc(run.id)}">Analyze</button><a class="btn small ghost" href="#feedback" data-trackday-feel="${esc(run.id)}">How did it feel?</a></div></section>`;
  }
  function nextColumn(number: number,prior: UiRun|null){
    const s=state.setup,autoParts=M().autoChanges(prior,s),auto=autoParts.map(changeText),rim=s.tyreMode==='rim';
    const steppers=STEPS.filter(([f])=>!(f==='rearDiameter'&&rim)).map(([field,label])=>{const token=UnitSystem.INPUTS[field],unit=token?Units.label(token):'',v=s[field];const changed=auto.some(a=>a.startsWith({pinion:'pinion',gear:'gear',totalWeight:'weight',rearDiameter:'rear tyre'}[field]+' '));
      return `<div class="td-step${changed?' changed':''}"><span>${label}</span><span class="td-ctl"><button type="button" data-step="${field}" data-dir="-1" aria-label="${label} down">−</button><output>${v===''||v==null?'—':esc(displayInput(field,v))+(unit&&field!=='pinion'&&field!=='gear'?' '+esc(unit):'')}</output><button type="button" data-step="${field}" data-dir="1" aria-label="${label} up">+</button></span></div>`;}).join('');
    const count=Math.max(10,laps.length+1),chosen=timingRun();
    return `<section class="panel td-run td-next" aria-label="Next run"><div class="td-run-head"><b>Run ${number}</b><small>next${laps.length?` · ${laps.filter(x=>String(x).trim()).length} laps`:''}</small></div>
     <span class="td-label">What you change · on the workbench</span><div class="td-steps">${steppers}</div>
     <p class="td-auto" id="trackday-auto">${prior?auto.length?'Change: '+auto.map(a=>`<span class="td-chg">${esc(a)}</span>`).join(' '):'No change from the last run yet.':'This run becomes your baseline.'}</p>
     <label class="td-note">Anything else? <input id="trackday-change" maxlength="120" autocomplete="off" value="${esc(extra)}"></label>
     ${chosen?`<div class="td-timing chosen"><span class="td-label">Laps from Timing</span><b>${esc(chosen.sessionName)}</b><small>${esc(timingLabel(chosen))}</small>${same(chosen.car,ctx.car)&&same(chosen.track,ctx.track)?'':`<small>Timing recorded ${esc(chosen.car)} on ${esc(chosen.track)}. The run is saved with the names above.</small>`}<button type="button" class="text-button" id="trackday-timing-off">Type the laps instead</button></div>`:`${timingPicker()}
     <span class="td-label">Laps · Enter for the next box, or paste</span>
     <div class="td-laps">${Array.from({length:count},(_,i)=>`<input data-lap="${i}" inputmode="decimal" autocomplete="off" aria-label="Lap ${i+1}" value="${esc(laps[i]||'')}">`).join('')}</div>
     <button type="button" class="text-button" id="trackday-paste-toggle">Paste a list instead</button>
     <div id="trackday-paste"${pasteOpen?'':' hidden'}><textarea id="trackday-laps" rows="5" spellcheck="false" aria-label="Lap times, one per line">${esc(laps.join('\n'))}</textarea></div>
     <label class="trackday-check"><input type="checkbox" id="trackday-sequence"${ctx.sequence?' checked':''}> In the order driven, no laps missing</label>`}
     <p id="trackday-preview" class="td-live" aria-live="polite"></p><p id="trackday-error" class="note" role="alert" hidden></p>
     <button type="button" class="btn primary" id="trackday-save">Save run ${number}</button></section>`;
  }
  // The live line under the lap boxes: laps so far and the verdict against the last run.
  function live(){
    if(!q('#trackday-preview'))return;
    const entry=entered(),prior=priorOf(entry.run);
    q('#trackday-error').textContent=entry.error;q('#trackday-error').hidden=!entry.error;
    (q('#trackday-save') as HTMLButtonElement).disabled=busy||!valid()||!entry.laps;
    const live=q('#trackday-preview');live.className='td-live';
    if(!entry.laps){live.textContent=valid()?'Type or paste this run’s lap times.':'Choose the car, track and lane above.';return;}
    const cur=M().preview(entry.laps,entry.sequence),st=RaceModel.statistics(cur);
    let text=`So far: ${entry.laps.length} lap${entry.laps.length===1?'':'s'} · typical ${time(st.median)} · best ${time(st.best)}`;
    if(prior){const m=(M().compare(cur,prior).find(r=>r.key==='median') as ReturnType<typeof TrackdayModel.compare>[number]);if(m.verdict==='better'||m.verdict==='worse'){text+=` · ${m.verdict==='better'?'▲':'▼'} ${time(Math.abs((m.delta as number)))} s vs ${prior.sessionName.split(' · ')[0].toLowerCase()}`;live.classList.add(m.verdict==='better'?'good':'bad');}else if(m.verdict==='same')text+=' · about the same as the last run';}
    live.textContent=text;
  }
  function render(){
    if(!q('#trackday-board'))return;
    const s=state.setup,m=TelemetryModel.calculate(calculationInput());
    q('#trackday-setup').innerHTML=`Setup: <b>${esc(s.name||'Untitled setup')}</b> · ${s.pinion&&s.gear?`${esc(s.pinion)} : ${esc(s.gear)}`:'—'} · ${unitText(m.massG,'g',1)}`;
    q('#trackday-eyebrow').textContent='AT THE TRACK · '+new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'}).toUpperCase();
    // Lanes: the garage track's lanes as buttons with their length; otherwise a number box.
    const track=garageTrack(),length=laneLength();
    q('#trackday-lanes').innerHTML=track?track.lanes.map(l=>`<button type="button" data-lane="${l.lane}" aria-pressed="${l.lane===ctx.lane}">${l.lane}${l.lengthM!==null?` · ${unitText(l.lengthM,'m',1)}`:''}</button>`).join(''):'';
    q('#trackday-lane').hidden=!!track&&track.lanes.some(l=>l.lane===ctx.lane);
    q('#trackday-lane-info').textContent=track?(track.lanes.some(l=>l.lane===ctx.lane)?`${track.name}, lane ${ctx.lane}: ${length===null?'length not set in the garage':unitText(length,'m',2)+' per lap'}.`:`${track.name} has lanes ${track.lanes.map(l=>l.lane).join(', ')} in the garage.`):'Runs with the same car, track and lane are compared. Pick them from your garage, or type a name.';
    TyreWatchUI.render(ctx.car.trim());
    const board=q('#trackday-board'),active=(document.activeElement as HTMLElement|null)?.dataset?.lap;
    if(!valid()){board.innerHTML=`<p class="hint td-empty">Choose the car, track and lane above to start the session.</p>`+nextColumn(1,null);live();return;}
    const c=context(),runs=RaceUI.runs(),list=(M().today(runs,c) as UiRun[]/* the runs passed in, filtered */).slice().reverse(),prior=M().previous(runs,c) as UiRun|null;/* one of the runs passed in */
    const before=list.length?null:prior,best=M().quickest(list) as UiRun|null;/* one of the runs passed in */
    const cols: string[]=[];if(before)cols.push(runColumn(before,null,null,'Last time'));
    list.forEach((r,i)=>cols.push(runColumn(r,i?list[i-1]:before,best)));
    board.innerHTML=cols.join('')+nextColumn(list.filter(r=>r.id!==timing).length+1,priorOf(timingRun()));
    for(const i of board.querySelectorAll('[data-h]'))i.style.height=i.dataset.h+'%';
    if(active!==undefined)focusLap(Number(active));
    live();
    // Keep this change: the quickest run today has setup values the workbench no longer has.
    const keep=q('#trackday-keep'),changes=best?M().keepable(best,s):[];
    keep.hidden=!changes.length||dismissed===best?.id;
    if(!keep.hidden){const st=RaceModel.statistics(best!/* shown only with changes, which need a best run */),first=list[0],firstMedian=first&&first!==best?RaceModel.statistics(first).median:null,gain=firstMedian!==null&&st.median!==null?firstMedian-st.median:null;
      keep.innerHTML=`<span class="td-keep-tick">✓</span><div><b>${esc(best!.sessionName.split(' · ')[0])} is your quickest today</b><small>Typical ${time(st.median)} s${gain!==null&&gain>0?`, ${time(gain)} s quicker than ${esc(first.sessionName.split(' · ')[0].toLowerCase())}`:''}. The workbench has ${changes.map(c=>`${c.label} ${esc(c.from==='—'?'—':shown(c.field,c.from))}`).join(', ')}; that run had ${changes.map(c=>`${c.label} ${esc(shown(c.field,c.to))}`).join(', ')}.</small></div><span class="td-grow"></span><button type="button" class="btn" data-keep="no" data-run="${esc(best!.id)}">Not now</button><button type="button" class="btn primary" data-keep="yes" data-run="${esc(best!.id)}">Keep this change</button>`;}
  }
  async function saveRun(){
    const c=context(),entry=entered(),from=entry.run;if(busy||!M().validContext(c)||!entry.laps)return;
    if(!window.manualLaps){q('#trackday-error').textContent='Saving runs requires the desktop app.';q('#trackday-error').hidden=false;return;}
    busy=true;(q('#trackday-save') as HTMLButtonElement).disabled=true;
    try{
      const runs=RaceUI.runs(),runNumber=M().today(runs,c).filter(r=>r.id!==from?.id).length+1,prior=priorOf(from);
      const note=[...M().autoChange(prior,state.setup),extra.trim()].filter(Boolean).join(', ');
      const values=M().session({ctx:from?.driver&&from.driver!=='Unknown driver'?{...c,driver:from.driver}:c,setup:state.setup,note,laps:entry.laps,sequenceConfirmed:entry.sequence,runNumber,laneLengthM:laneLength()??from?.laneLengthM??null,...(from?{now:new Date(from.startedAt)}:{})});
      if(from)values.notes=`${values.notes}\n${ManualLapsModel.NOTE}${from.sessionName}`.slice(0,2000);
      const response=await window.manualLaps.save({values,...(from?{fromRun:from.id}:{})});if(!response?.ok)throw Error(response?.error||'The run could not be saved.');
      if(from)timing='';else laps=[];extra='';busy=false;ManualLapsUI.apply(response.value);toast(`Run ${runNumber} saved. It is also in the Logbook.`);
    }catch(e){busy=false;q('#trackday-error').textContent=(e as Error).message;q('#trackday-error').hidden=false;(q('#trackday-save') as HTMLButtonElement).disabled=false;return;}
    render();focusLap(0);
  }
  // From Driver Feedback: the suggestion to test becomes the note of the next run.
  function note(text: string){if(!extra.trim())extra=String(text||'').slice(0,120);render();}
  return {init,render,suggest,useCar,note};
})();
