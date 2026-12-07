// The top of the Garage: one card per car with what it has, its setups, its best lap and when it last ran, and the
// way onto the Bench. The setup list and Cars & tracks below stay as they were.
import { esc, state } from './app.ts';
import { CarSwitcher } from './car-switcher.ts';
import { GarageUI } from './garage-view.ts';
import { library } from './library.ts';
import { sfIcon } from './paddock-icons.ts';

export const GarageStrip=(()=>{
  let box: HTMLElement|null=null;
  // The year only for an earlier year, so the date stays on one line.
  const dayFormat=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short'}),yearFormat=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'});
  function init(){
    const main=document.querySelector('[data-page=library] .library-main');if(!main)return; // built by LibraryUI.build
    main.insertAdjacentHTML('afterbegin','<section id="garage-strip" class="garage-strip" aria-label="Your cars"></section>');
    box=(main.firstElementChild as HTMLElement);
    box.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest('[data-garage-open]') as HTMLElement|null;if(b)CarSwitcher.pick(b.dataset.garageOpen as string/* the selector guarantees it */,true);});
  }
  function render(){
    if(!box)return;const current=state.setup?.carRef||'',cars=GarageUI.cars().filter(c=>!c.archived||c.ref===current);
    if(!cars.length){box.innerHTML='<p class="garage-strip-empty">No cars yet. Add your first car under Cars &amp; tracks, or connect to Paddock in Settings to bring in your Paddock cars.</p>';return;}
    box.innerHTML=cars.map(c=>{
      const setups=library.filter(e=>e.setup.carRef===c.ref).length,runs=GarageUI.runsOf(c);
      let best: number|null=null,last='';
      // The best lap as RaceModel.statistics() takes it (valid, not a pit lap, record-eligible), in one pass: no full
      // statistics for each of a car's runs.
      for(const r of runs){for(const l of r.laps)if(l.valid&&!l.pit&&l.recordEligible&&(best===null||l.durationMs<best))best=l.durationMs;if(r.startedAt>last)last=r.startedAt;}
      const at=last?new Date(last):null,lastDay=at?(at.getFullYear()===new Date().getFullYear()?dayFormat:yearFormat).format(at):'';
      return `<article class="garage-card${c.ref===current?' current':''}"${c.ref===current?' aria-current="true"':''}>
        <div class="garage-card-head"><h2>${esc(c.name)}</h2><small>${esc(c.maker||(c.source==='paddock'?'From Paddock':'Your car'))}</small></div>
        <dl class="garage-card-facts"><div><dt>Setups</dt><dd>${setups}</dd></div><div><dt>Best lap</dt><dd>${best===null?'—':(best/1000).toFixed(3)}</dd></div><div><dt>Last ran</dt><dd>${lastDay?esc(lastDay):'—'}</dd></div></dl>
        <button type="button" class="btn${c.ref===current?' ghost':''}" data-garage-open="${esc(c.ref)}">${sfIcon('setup')}${c.ref===current?'On the Bench':'Open on the Bench'}</button>
      </article>`;
    }).join('');
  }
  return {init,render};
})();
