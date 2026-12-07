// The top of the Bench: what the setup on the Bench does, against the saved setup it came from. The two figures that
// trade against each other (top speed and pull out of a corner), the plain verdict of the change, where the gearing sits
// between the two, and steppers for the four things people change most. A stepper changes the setup value itself, so
// saving, undo and every result work exactly as when the field below is typed in.
import * as ChangeSheetModel from './change-sheet-model.ts';
import { esc, fillInputs, schedulePersist, state } from './app.ts';
import { activeLibraryId, library } from './library.ts';
import { unitText, unitValue, Units } from './units-ui.ts';

export const BenchSummary=(()=>{
  let box: HTMLElement|null=null;
  // The quick steppers: field, label, step (metric), digits, unit token, and the smallest value it may step to.
  const STEPS: [field: string,label: string,step: number,digits: number,unit: string,min: number][]=[
    ['pinion','Pinion',1,0,'',4],['gear','Driven gear',1,0,'',8],['rearDiameter','Rear tyre',0.1,1,'mm',5],['totalWeight','Weight',1,0,'g',1]];
  const num=(v: unknown)=>{const n=Number(String(v??'').trim());return String(v??'').trim()!==''&&Number.isFinite(n)?n:null;};
  const saved=()=>library.find(e=>e.id===activeLibraryId)||null;
  function init(){
    const head=document.querySelector('[data-page=telemetry] .page-head');if(!head)return; // page markup
    head.insertAdjacentHTML('afterend','<section id="bench-summary" class="bench-summary" aria-label="What this setup does"></section>');
    box=(head.nextElementSibling as HTMLElement);
    box.addEventListener('click',e=>{
      const b=(e.target as HTMLElement).closest('[data-bench-step]') as HTMLButtonElement|null;if(!b||b.disabled)return;
      const [field,dir]=(b.dataset.benchStep as string/* the selector guarantees it */).split(':'),spec=STEPS.find(s=>s[0]===field);if(!spec)return;
      const now=num(state.setup[field]);if(now===null)return;
      const next=Math.max(spec[5],+(now+(dir==='+'?spec[2]:-spec[2])).toFixed(spec[3]));
      state.setup[field]=String(next);fillInputs();schedulePersist();
      (box?.querySelector(`[data-bench-step="${field}:${dir}"]`) as HTMLButtonElement|null)?.focus();
    });
    render();
  }
  function figure(row: {a:number|null,b:number|null,delta:number|null,moved:boolean}|undefined,unit: string,digits: number,hasBase: boolean){
    const value=row?.b??null,delta=row?.delta??null;
    const change=!hasBase?'':!row?.moved||delta===null?'<span class="bench-delta">same as saved</span>':`<span class="bench-delta moved">${delta>0?'▲':'▼'} ${unitValue(Math.abs(delta),unit,digits)} ${esc(Units.label(unit))} vs saved</span>`;
    return `<strong class="bench-figure-value">${unitValue(value,unit,digits)}<small>${esc(Units.label(unit))}</small></strong>${change}`;
  }
  function render(){
    if(!box)return;const base=saved(),now=state.setup,ref=base?base.setup:now;
    let rows: ReturnType<typeof ChangeSheetModel.rows>=[],words='';
    try{
      rows=ChangeSheetModel.rows(ref,now);
      if(base){const sheet=ChangeSheetModel.sheet(base.setup,[now]),v=ChangeSheetModel.verdict(sheet.pairs[0]);
        words=v.quiet?(v.inputs?`${v.inputs} input${v.inputs===1?'':'s'} changed since ${esc(base.setup.name)}; the main results are the same.`:`Same as the saved setup ${esc(base.setup.name)}.`)
          :`Against ${esc(base.setup.name)}: ${v.parts.map(p=>`<span class="tone-${esc(p.tone)}">${esc(p.text)}</span>`).join(', ')}.`;}
      else words='Not saved yet. Save this setup to see what each change does against it.';
    }catch{words='Some inputs are not valid yet; the results update once they are.';}
    const r=(k: string)=>rows.find(x=>x.key===k),ratio=r('ratio'),pos=(v: number|null)=>v===null?null:Math.min(100,Math.max(0,(v-2)/(5-2)*100));
    const nowPos=pos(ratio?.b??null),wasPos=base?pos(ratio?.a??null):null;
    const steppers=STEPS.filter(([f])=>f!=='rearDiameter'||now.tyreMode!=='rim').map(([field,label,,digits,unit])=>{
      const v=num(now[field]),was=base?num(base.setup[field]):null,moved=base!==null&&was!==v;
      const shown=v===null?'—':unit?unitText(v,unit,digits):String(v);
      return `<div class="bench-step${moved?' moved':''}"><span class="bench-step-label">${label}${moved&&was!==null?`<small>was ${unit?esc(unitText(was,unit,digits)):was}</small>`:''}</span><span class="bench-step-control"><button type="button" class="btn icon" data-bench-step="${field}:-" aria-label="${label}: less"${v===null?' disabled':''}>−</button><output>${esc(shown)}</output><button type="button" class="btn icon" data-bench-step="${field}:+" aria-label="${label}: more"${v===null?' disabled':''}>+</button></span></div>`;
    }).join('');
    box.innerHTML=`<div class="bench-figures">
      <div class="bench-figure"><span class="eyebrow">Top speed</span>${figure(r('speedKmh'),'km/h',2,!!base)}</div>
      <div class="bench-figure"><span class="eyebrow">Pull out of a corner</span>${figure(r('forceN'),'N',2,!!base)}</div>
      <div class="bench-trade" aria-label="Where the gearing sits">${nowPos===null?'':`<div class="bench-trade-ends"><span>Longer gearing: faster on the straight</span><span>Shorter: stronger out of corners</span></div><div class="bench-trade-bar">${wasPos===null?'':`<i class="was" data-pos="${wasPos}" title="Saved"></i>`}<i class="now" data-pos="${nowPos}"></i></div><small>Ratio ${(ratio?.b as number).toFixed(2)}:1${wasPos!==null&&ratio?.moved?`, saved ${(ratio?.a as number).toFixed(2)}:1`:''}</small>`}</div>
    </div>
    <p class="bench-verdict">${words}</p>
    <div class="bench-steps" role="group" aria-label="Quick changes">${steppers}</div>`;
    // The page allows no inline style in markup (its CSP); a position set from code is allowed.
    for(const mark of box.querySelectorAll<HTMLElement>('[data-pos]'))mark.style.left=mark.dataset.pos+'%';
  }
  return {init,render};
})();
