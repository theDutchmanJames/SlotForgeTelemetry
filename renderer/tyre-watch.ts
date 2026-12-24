// The tyre line on Track: laps since the rear tyres were measured, and when it is time to measure them again.
import * as TyreWatchModel from './tyre-watch-model.ts';
import type { Checked } from './tyre-watch-model.ts';
import { calculationInput, esc, state as bench, toast } from './app.ts';
import { GarageUI } from './garage-view.ts';
import { focusSetupInput, navigate } from './pages.ts';
import { RaceUI } from './race-ui.ts';
import { unitText } from './units-ui.ts';
export const TyreWatchUI=(()=>{
  const KEY='slotforge.telemetry.tyrewatch.v1',CHOICES=[100,250,500,1000];
  let every=250,checked: Record<string,Checked>={},car='';
  const key=(name: string)=>name.trim().replace(/\s+/g,' ').toLowerCase();
  function read(){
    try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(CHOICES.includes(v?.every))every=v.every;
      for(const [k,c] of Object.entries((v?.checked||{}) as Record<string,Partial<Checked>>))if(typeof c?.at==='string'&&Number.isFinite(Date.parse(c.at))&&typeof c.diameter==='number'&&Number.isFinite(c.diameter))checked[k]={at:c.at,diameter:c.diameter};
    }catch{/* Defaults: remind after 250 laps, counted from the runs. */}
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify({every,checked}));}catch{/* Works for this session. */}}
  // The Bench holds one car's tyres. When it says which car, another car on Track gets no reminder from them.
  function benchIsFor(name: string){const on=bench.setup.carRef?GarageUI.byRef(bench.setup.carRef):null;return !on||key(on.name)===key(name)||GarageUI.runsOf(on).some(r=>key(r.car)===key(name));}
  const state=()=>!benchIsFor(car)?null:TyreWatchModel.watch(calculationInput(),RaceUI.runs(),car,every,Object.hasOwn(checked,key(car))?checked[key(car)]:null);
  function render(name=car){
    const box=document.querySelector('#tyre-watch');if(!box)return;car=name;const w=state();box.hidden=!w;if(!w)return;
    const laps=`${w.laps} lap${w.laps===1?'':'s'}`,size=unitText(w.diameter,'mm',2);
    const guess=w.estimate===null?'':` At the wear you measured they are now about ${unitText(w.estimate,'mm',2)}`+(w.limit===null||w.level==='limit'?'.':`, with about ${w.lapsLeft} laps to go before ${w.limitIsGear?'the gear touches the track':'your smallest size'}.`);
    const title=w.level==='limit'?`Measure the rear tyres before you drive on: ${w.limitIsGear?'the gear may touch the track':'they may be below your smallest size'}`:w.level==='measure'?'Time to measure the rear tyres':'Rear tyres';
    const html=`<div><b>${title}</b><small>${laps} since they measured ${esc(size)}.${esc(guess)}</small></div><label>Remind me after <select id="tyre-watch-every" aria-label="Remind me after this many laps">${CHOICES.map(n=>`<option value="${n}"${n===every?' selected':''}>${n} laps</option>`).join('')}</select></label><button type="button" class="btn small" id="tyre-watch-new">Enter new size</button>${w.laps?`<button type="button" class="btn small ghost" id="tyre-watch-same">Still ${esc(size)}</button>`:''}`;
    box.dataset.level=w.level;if(box.dataset.shown!==html){box.dataset.shown=html;box.innerHTML=html;}
  }
  function init(){
    read();const board=document.querySelector('#trackday-board');if(!board)return; // built by TrackdayUI just before
    board.insertAdjacentHTML('beforebegin','<section class="tyre-watch" id="tyre-watch" aria-label="Rear tyres" hidden></section>');
    const box=board.previousElementSibling as HTMLElement;
    box.addEventListener('change',e=>{every=Number((e.target as HTMLSelectElement).value);save();render();document.querySelector('#tyre-watch-every')?.focus();});
    box.addEventListener('click',e=>{const id=(e.target as HTMLElement).closest('button')?.id;
      if(id==='tyre-watch-new'){navigate('telemetry');focusSetupInput('rearDiameter');}
      else if(id==='tyre-watch-same'){const w=state();if(w){checked[key(car)]={at:new Date().toISOString(),diameter:w.diameter};save();render();toast('Noted. The laps count from now.');}}});
  }
  return {init,render};
})();
