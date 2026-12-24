// Your motors: the list in the Garage, picking one on the Bench, and "What if I fit another motor?", which shows what
// each pinion does with the other motor before anything on the Bench changes.
import * as MotorModel from './motor-model.ts';
import type { MotorValues } from './motor-model.ts';
import { esc, fillInputs, persist, state, toast } from './app.ts';
import { GarageUI } from './garage-view.ts';
import { performanceNumber } from './performance-view.ts';
import { unitText } from './units-ui.ts';
export const MotorsUI=(()=>{
  const q=((s=>document.querySelector(s)) as (selector: string) => HTMLElement);
  const value=(s: string)=>(q(s) as HTMLInputElement|HTMLSelectElement).value;
  type Motor=MotorValues&{id:string};
  let editing: string|null=null,next='',old='',gear='',pinion: number|null=null;
  const list=(): Motor[]=>GarageUI.motors();
  const find=(id: string)=>list().find(m=>m.id===id)||null;
  const option=(v: string,label: string,chosen: string)=>`<option value="${esc(v)}"${v===chosen?' selected':''}>${esc(label)}</option>`;
  const facts=(m: MotorValues)=>[m.ratedRpm?performanceNumber(Number(m.ratedRpm),0)+' RPM':'',m.motorTorque?performanceNumber(Number(m.motorTorque),1)+' gf·cm'+(m.torqueType==='Unknown'?'':m.torqueType==='Stall'?' stall':' rated'):'',m.weight?unitText(Number(m.weight),'g',1):''].filter(Boolean);
  const label=(m: Motor)=>[m.name,...facts(m).slice(0,1)].join(' · ');
  const onBench=()=>MotorModel.fitted(list(),state.setup);
  async function save(input: unknown){const r=await window.garage?.saveMotor(input);if(!r?.ok)throw Error(r?.error||'Saving motors requires the desktop app.');GarageUI.accept(r.value);}

  function render(){
    if(!q('#bench-motors'))return;
    const motors=list(),here=onBench();
    // The Bench calls this on every keystroke: leave the controls alone unless what they show changed.
    const bench=motors.length?`<label class="field">From your motors<select id="bench-motor">${option('',here.length?'Pick another motor':'Pick a motor',here[0]?.id||'')}${motors.map(m=>option(m.id,label(m),here[0]?.id||'')).join('')}</select></label>
      <div class="actions"><button type="button" class="btn small" id="motor-swap-open">What if I fit another motor?</button>${here.length?'':'<button type="button" class="text-button" id="motor-from-bench">Add this motor to my motors</button>'}</div>`
      :'<div class="actions"><button type="button" class="btn small" id="motor-from-bench">Add this motor to my motors</button></div><p class="hint">Keep your motors in one list, then see what fitting another one does.</p>';
    if(q('#bench-motors').dataset.shown!==bench){q('#bench-motors').dataset.shown=bench;q('#bench-motors').innerHTML=bench;}
    q('#garage-motors').innerHTML=motors.length?`<ul class="garage-list motor-list">${motors.map(m=>`<li><span><b>${esc(m.name)}</b><small>${esc([m.maker,...facts(m)].filter(Boolean).join(' · ')||'No ratings yet')}</small></span><button type="button" class="btn small" data-motor-edit="${esc(m.id)}" aria-label="Edit ${esc(m.name)}">Edit</button></li>`).join('')}</ul>`:'<p class="hint">Add the motors you own. On the Bench you can then pick one, or see what fitting another one does.</p>';
  }
  /** Put a motor's ratings on the Bench. */
  function fit(m: MotorValues){for(const k of MotorModel.RATINGS)state.setup[k]=m[k];}

  function openEditor(m: Motor|null,from: Partial<MotorValues>={}){
    editing=m?.id||null;const v: Partial<MotorValues>=m||from,select=(id: string,options: string[],chosen='Unknown')=>`<select id="${id}">${options.map(o=>option(o,o,chosen)).join('')}</select>`;
    q('#motor-editor-title').textContent=m?'Edit motor':'Add motor';
    q('#motor-editor-body').innerHTML=`<label class="field">Motor name<input id="motor-f-name" maxlength="200" value="${esc(v.name||'')}"></label>
     <div class="form-grid"><label class="field">Maker · optional<input id="motor-f-maker" maxlength="200" value="${esc(v.maker||'')}"></label><label class="field">Motor weight · g · optional<input id="motor-f-weight" inputmode="decimal" maxlength="32" value="${esc(v.weight||'')}"></label>
     <label class="field">No-load speed · RPM<input id="motor-f-ratedRpm" inputmode="decimal" maxlength="32" value="${esc(v.ratedRpm||'')}"></label><label class="field">Measured at · V<input id="motor-f-ratedVoltage" inputmode="decimal" maxlength="32" value="${esc(v.ratedVoltage||'')}"></label>
     <label class="field">Motor torque · gf·cm<input id="motor-f-motorTorque" inputmode="decimal" maxlength="32" value="${esc(v.motorTorque||'')}"></label><label class="field">Measured at · V<input id="motor-f-torqueVoltage" inputmode="decimal" maxlength="32" value="${esc(v.torqueVoltage||'')}"></label>
     <label class="field">Torque rating${select('motor-f-torqueType',['Unknown','Stall','Rated running'],v.torqueType)}</label><label class="field">Motor type${select('motor-f-motorType',['Unknown','Brushed DC','Brushless'],v.motorType)}</label></div>
     <label class="field">Notes · optional<textarea id="motor-f-notes" maxlength="2000" rows="2">${esc(v.notes||'')}</textarea></label>
     <p class="hint">Use the figures from the packet or your own measurements. A shop’s “285 g” is usually torque in gf·cm, not the weight.</p>`;
    q('#motor-editor-delete').hidden=!m;q('#motor-editor-error').textContent='';(q('#motor-editor') as HTMLDialogElement).showModal();q('#motor-f-name').focus();
  }
  async function saveEditor(){
    try{
      const numeric=(k: string)=>value('#motor-f-'+k).trim().replace(',','.');
      await save({id:editing||undefined,name:value('#motor-f-name'),maker:value('#motor-f-maker'),notes:value('#motor-f-notes'),weight:numeric('weight'),ratedRpm:numeric('ratedRpm'),ratedVoltage:numeric('ratedVoltage'),motorTorque:numeric('motorTorque'),torqueVoltage:numeric('torqueVoltage'),torqueType:value('#motor-f-torqueType'),motorType:value('#motor-f-motorType')});
      (q('#motor-editor') as HTMLDialogElement).close();toast('Motor saved.');
    }catch(e){q('#motor-editor-error').textContent=(e as Error).message;}
  }
  async function removeEditing(){
    if(!editing||!confirm('Delete this motor from your motors? Setups that use its figures are not changed.'))return;
    try{const r=await window.garage.remove({kind:'motors',id:editing});if(!r?.ok)throw Error(r?.error||'The motor could not be deleted.');(q('#motor-editor') as HTMLDialogElement).close();GarageUI.accept(r.value);}catch(e){q('#motor-editor-error').textContent=(e as Error).message;}
  }

  function openSwap(){
    const motors=list();if(!motors.length)return;const here=onBench();
    old=here.length===1?here[0].id:'';next=motors.find(m=>m.id!==here[0]?.id)?.id||motors[0].id;gear=state.setup.gear;pinion=null;
    drawSwap();(q('#motor-swap') as HTMLDialogElement).showModal();q('#motor-swap-next').focus();
  }
  const change=(v: number|null)=>v===null?'—':Math.abs(v)<0.5?'<span class="motor-same">the same</span>':`<span class="${v>0?'motor-up':'motor-down'}">${v>0?'+':'−'}${performanceNumber(Math.abs(v),0)}%</span>`;
  function drawSwap(){
    const motors=list(),chosen=find(next);if(!chosen)return;
    const r=MotorModel.swap(state.setup,chosen,gear),was=find(old),grams=MotorModel.weightAfter(state.setup.totalWeight,was,chosen);
    if(r.ready&&(pinion===null||!r.rows.some(x=>x.pinion===pinion)))pinion=r.suggested;
    q('#motor-swap-next').innerHTML=motors.map(m=>option(m.id,label(m),next)).join('');
    q('#motor-swap-old').innerHTML=option('','Not in my motors',old)+motors.map(m=>option(m.id,m.name,old)).join('');
    if(document.activeElement!==q('#motor-swap-gear'))(q('#motor-swap-gear') as HTMLInputElement).value=gear;
    const tags: Record<string,string>={speed:'Same top speed',pull:'Same pull',between:'In between',now:'Fitted now'};
    const lead=!r.ready?'':r.between!==null&&r.speedPinion!==null&&r.pullPinion!==null
      ?`With <b>${esc(chosen.name)}</b>, about <b>${performanceNumber(r.speedPinion,1)} teeth</b> keeps your top speed and about <b>${performanceNumber(r.pullPinion,1)} teeth</b> keeps your pull. <b>${performanceNumber(r.between,1)}</b> shares the ${r.pullPinion>=r.speedPinion?'gain':'loss'} equally.`
      :r.speedPinion!==null?`With <b>${esc(chosen.name)}</b>, about <b>${performanceNumber(r.speedPinion,1)} teeth</b> keeps your top speed.`:`With <b>${esc(chosen.name)}</b>, about <b>${performanceNumber(r.pullPinion,1)} teeth</b> keeps your pull.`;
    q('#motor-swap-result').innerHTML=`${r.ready?`<p class="motor-lead">${lead}</p><div class="table-wrap"><table class="motor-table"><thead><tr><th>Pinion</th><th>Ratio</th><th>Top speed</th><th>Pull</th><th></th></tr></thead><tbody>${r.rows.map(x=>`<tr${x.pinion===pinion?' class="chosen"':''}><th><label><input type="radio" name="motor-swap-pinion" value="${x.pinion}"${x.pinion===pinion?' checked':''}> ${x.pinion}</label></th><td>${x.ratio.toFixed(2)}:1</td><td>${change(x.speed)}</td><td>${change(x.pull)}</td><td>${x.tags.map(t=>`<span class="motor-tag" data-tag="${t}">${tags[t]}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>${r.truncated?'<p class="hint">Only the pinions around the middle are shown.</p>':''}`:''}
     ${r.notes.map(n=>`<p class="note">${esc(n)}</p>`).join('')}
     ${grams!==null&&grams!==Number(state.setup.totalWeight)?`<p class="hint">The car goes from ${unitText(Number(state.setup.totalWeight),'g',1)} to ${unitText(grams,'g',1)} with this motor. Weigh the axles again after fitting it.</p>`:''}
     <p class="hint">Against the car as it is on the Bench. Ideal figures: more pull only helps while the tyres hold it. Check that the pinion exists for this motor and still meshes with your gear.</p>`;
    (q('#motor-swap-apply') as HTMLButtonElement).disabled=!r.ready;
    q('#motor-swap-apply').textContent=r.ready&&pinion!==null?`Put it on the Bench with ${pinion} : ${gear}`:'Put it on the Bench';
  }
  function applySwap(){
    const chosen=find(next);if(!chosen||pinion===null)return;const grams=MotorModel.weightAfter(state.setup.totalWeight,find(old),chosen);
    fit(chosen);state.setup.pinion=String(pinion);state.setup.gear=String(Number(gear));if(grams!==null)state.setup.totalWeight=String(grams);
    fillInputs();persist();(q('#motor-swap') as HTMLDialogElement).close();
    toast(`${chosen.name} is on the Bench with ${pinion} : ${gear}. Save a copy to compare it with your old setup.`);
  }

  function init(){
    document.body.insertAdjacentHTML('beforeend',`<dialog id="motor-editor" aria-labelledby="motor-editor-title"><div class="dialog-head"><h2 id="motor-editor-title"></h2></div><div class="dialog-body"><div id="motor-editor-body"></div><p id="motor-editor-error" class="note" role="alert"></p><div class="actions"><button type="button" class="btn primary" id="motor-editor-save">Save</button><button type="button" class="btn danger" id="motor-editor-delete">Delete</button><button type="button" class="btn" id="motor-editor-cancel">Cancel</button></div></div></dialog>
     <dialog id="motor-swap" class="motor-swap" aria-labelledby="motor-swap-title"><div class="dialog-head"><h2 id="motor-swap-title">What if I fit another motor?</h2></div><div class="dialog-body"><div class="form-grid"><label class="field">Fit this motor<select id="motor-swap-next"></select></label><label class="field">Motor in the car now<select id="motor-swap-old"></select></label><label class="field">Driven gear · teeth<input id="motor-swap-gear" type="number" min="1" max="999" step="1" inputmode="numeric"></label></div><div id="motor-swap-result" aria-live="polite"></div><div class="actions"><button type="button" class="btn primary" id="motor-swap-apply"></button><button type="button" class="btn" id="motor-swap-cancel">Cancel</button></div></div></dialog>`);
    q('#garage-add-motor').onclick=()=>openEditor(null);
    q('#garage-motors').onclick=e=>{const b=(e.target as HTMLElement).closest('[data-motor-edit]');if(b)openEditor(find(b.dataset.motorEdit as string/* the selector guarantees it */));};
    q('#bench-motors').onclick=e=>{const id=(e.target as HTMLElement).closest('button')?.id;if(id==='motor-swap-open')openSwap();else if(id==='motor-from-bench')openEditor(null,Object.fromEntries(MotorModel.RATINGS.map(k=>[k,state.setup[k]])));};
    q('#bench-motors').addEventListener('change',e=>{const m=find((e.target as HTMLSelectElement).value);if(!m)return;fit(m);fillInputs();persist();toast(`${m.name} is on the Bench. The gearing stays as it was.`);q('#bench-motor')?.focus();});
    q('#motor-editor-save').onclick=saveEditor;q('#motor-editor-delete').onclick=removeEditing;q('#motor-editor-cancel').onclick=()=>(q('#motor-editor') as HTMLDialogElement).close();
    q('#motor-swap-cancel').onclick=()=>(q('#motor-swap') as HTMLDialogElement).close();q('#motor-swap-apply').onclick=applySwap;
    q('#motor-swap-next').onchange=()=>{next=value('#motor-swap-next');pinion=null;drawSwap();};
    q('#motor-swap-old').onchange=()=>{old=value('#motor-swap-old');drawSwap();};
    q('#motor-swap-gear').addEventListener('input',()=>{gear=value('#motor-swap-gear');pinion=null;drawSwap();});
    q('#motor-swap-result').addEventListener('change',e=>{const at=(e.target as HTMLInputElement).value;pinion=Number(at);drawSwap();q(`#motor-swap-result input[value="${pinion}"]`)?.focus();});
    render();
  }
  return {init,render,openSwap};
})();
