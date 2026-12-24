// "Fill in from Paddock" on the Bench: the parts Paddock has for this car next to what the Bench has. You choose which
// of them go on the Bench; nothing changes before you do.
import * as CarFillModel from './car-fill-model.ts';
import { esc, fillInputs, persist, state, toast } from './app.ts';
import { GarageUI } from './garage-view.ts';
import { performanceNumber } from './performance-view.ts';
import { Units, unitText } from './units-ui.ts';
export const CarFillUI=(()=>{
  const q=((s=>document.querySelector(s)) as (selector: string) => HTMLElement);
  let changes: CarFillModel.Fill[]=[];
  const car=()=>{const c=state.setup.carRef?GarageUI.byRef(state.setup.carRef):null;return c?.source==='paddock'?c:null;};
  const show=(v: CarFillModel.Fill,value: string)=>value===''?'—':v.unit==='mm'||v.unit==='g'||v.unit==='gf·cm'?(Units.label(v.unit)===v.unit?`${performanceNumber(Number(value),2)} ${v.unit}`:unitText(Number(value),v.unit,2)):v.unit?`${performanceNumber(Number(value),2)} ${v.unit}`:value;
  function render(){
    const button=q('#car-fill-open');if(!button)return;const c=car();
    button.hidden=!c||!CarFillModel.fill(c.technical,state.setup).values.length;
  }
  function open(){
    const c=car();if(!c)return;const r=CarFillModel.fill(c.technical,state.setup);changes=r.changes;
    q('#car-fill-title').textContent=`${c.name} in Paddock`;
    q('#car-fill-body').innerHTML=`${changes.length?`<p class="hint">Untick what you want to leave as it is.</p><div class="table-wrap"><table class="motor-table"><thead><tr><th>Part</th><th>On the Bench</th><th>In Paddock</th></tr></thead><tbody>${changes.map((v,i)=>`<tr><th><label><input type="checkbox" data-fill="${i}" checked> ${esc(v.label)}</label></th><td>${esc(show(v,v.before))}</td><td>${esc(show(v,v.after))}</td></tr>`).join('')}</tbody></table></div>`:'<p>The Bench already has everything Paddock knows about this car.</p>'}
     ${r.unread.length?`<p class="note">Not filled in, because it is not a plain number or a known choice: ${r.unread.map(u=>`${esc(u.label)} “${esc(u.value)}”`).join(', ')}.</p>`:''}`;
    q('#car-fill-apply').hidden=!changes.length;q('#car-fill-cancel').textContent=changes.length?'Cancel':'Close';
    (q('#car-fill') as HTMLDialogElement).showModal();
  }
  function apply(){
    const chosen=changes.filter((_,i)=>(q(`[data-fill="${i}"]`) as HTMLInputElement).checked);
    if(chosen.length){Object.assign(state.setup,CarFillModel.apply(state.setup,chosen));fillInputs();persist();toast(`${chosen.length} value${chosen.length===1?'':'s'} from Paddock on the Bench. Save the setup to keep them.`);}
    (q('#car-fill') as HTMLDialogElement).close();
  }
  function init(){
    q('.garage-car-field').insertAdjacentHTML('afterend','<button type="button" class="btn small" id="car-fill-open" hidden>Fill in from Paddock</button>');
    document.body.insertAdjacentHTML('beforeend','<dialog id="car-fill" class="motor-swap" aria-labelledby="car-fill-title"><div class="dialog-head"><h2 id="car-fill-title"></h2></div><div class="dialog-body"><div id="car-fill-body"></div><div class="actions"><button type="button" class="btn primary" id="car-fill-apply">Put on the Bench</button><button type="button" class="btn" id="car-fill-cancel">Cancel</button></div></div></dialog>');
    q('#car-fill-open').onclick=open;q('#car-fill-apply').onclick=apply;q('#car-fill-cancel').onclick=()=>(q('#car-fill') as HTMLDialogElement).close();
    render();
  }
  return {init,render,open};
})();
