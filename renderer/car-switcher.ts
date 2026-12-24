// The car in the header: the car of the setup on the Bench (its carRef). The menu picks another car, whose most
// recently saved setup is loaded (Telemetry asks first, as for any load), or a new setup is started for a car that has
// none yet. "All cars and setups" opens the Garage, with the library count.
import * as CalculatorModel from './calculator-model.ts';
import { esc, replaceWorkbench, state } from './app.ts';
import { GarageUI } from './garage-view.ts';
import { library, openLibraryTask } from './library.ts';
import { navigate } from './pages.ts';
import { sfIcon } from './paddock-icons.ts';

export const CarSwitcher=(()=>{
  let button: HTMLButtonElement|null=null,menu: HTMLElement|null=null,list: HTMLElement|null=null;
  const current=()=>{const ref=state.setup?.carRef||'';return ref?GarageUI.byRef(ref):null;};
  const setupsOf=(ref: string)=>library.filter(e=>e.setup.carRef===ref);
  function close(focus=false){if(!menu||!button||menu.hidden)return;menu.hidden=true;button.setAttribute('aria-expanded','false');if(focus)button.focus();}
  function open(){
    if(!menu||!button)return;renderMenu();menu.hidden=false;button.setAttribute('aria-expanded','true');
    ((menu.querySelector('[aria-checked=true]')||menu.querySelector('[role=menuitemradio],[role=menuitem]')) as HTMLElement|null)?.focus();
  }
  // Built once by pitWall() after the brand; the menu's last link keeps the ids the library uses (#library-button,
  // #library-count), so its count and click handler work as they did on the old Library tab.
  function build(after: Element){
    after.insertAdjacentHTML('afterend',`<div class="car-switch"><button type="button" id="car-switcher" class="car-switcher" aria-haspopup="menu" aria-expanded="false" aria-controls="car-menu"><span class="car-switcher-text"><span class="car-switcher-name"></span><small class="car-switcher-meta"></small></span><svg class="car-switcher-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div id="car-menu" class="car-menu" role="menu" aria-label="Cars" hidden><div class="car-menu-list"></div><a role="menuitem" href="#garage" id="library-button" class="car-menu-all">${sfIcon('library')}<span>All cars and setups</span><small id="library-count">0</small></a></div></div>`);
    const box=(after.nextElementSibling as HTMLElement);button=(box.querySelector('#car-switcher') as HTMLButtonElement);menu=(box.querySelector('#car-menu') as HTMLElement);list=(box.querySelector('.car-menu-list') as HTMLElement);
    button.onclick=()=>menu!.hidden?open():close(); /* menu!: set just above */
    menu.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();close(true);return;}
      if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();
      const items=[...menu!.querySelectorAll('[role^=menuitem]')] as HTMLElement[],at=items.indexOf(document.activeElement as HTMLElement);
      items[(at+(e.key==='ArrowDown'?1:items.length-1))%items.length]?.focus();
    });
    menu.addEventListener('click',e=>{const item=(e.target as HTMLElement).closest('[data-car-ref]') as HTMLElement|null;if(item){pick(item.dataset.carRef as string/* the selector guarantees it */);}else if((e.target as HTMLElement).closest('a'))close();});
    document.addEventListener('pointerdown',e=>{if(!box.contains(e.target as Node))close();});
    render();
  }
  function render(){
    if(!button)return;const car=current();
    (button.querySelector('.car-switcher-name') as HTMLElement).textContent=car?car.name:'No car chosen';
    (button.querySelector('.car-switcher-meta') as HTMLElement).textContent=car?(car.maker||(car.source==='paddock'?'From Paddock':'Your car')):'Pick a car';
    button.title=car?'Car: '+car.name+'. Pick another car':'Pick the car for this setup';
    if(menu&&!menu.hidden)renderMenu();
  }
  function renderMenu(){
    if(!list)return;const ref=state.setup?.carRef||'',cars=GarageUI.cars().filter(c=>!c.archived||c.ref===ref);
    list.innerHTML=cars.length?cars.map(c=>{const n=setupsOf(c.ref).length;return `<button type="button" role="menuitemradio" aria-checked="${c.ref===ref}" data-car-ref="${esc(c.ref)}"><span class="car-menu-name">${esc(c.name)}</span><small>${n?n+' setup'+(n===1?'':'s'):'No setups yet'}${c.source==='paddock'?' · Paddock':''}</small></button>`;}).join(''):'<p class="car-menu-empty">No cars yet. Add one in the Garage.</p>';
  }
  // From the header (stays on the page) or the Garage (bench: opens the Bench too). Loading asks first, as always.
  function pick(ref: string,bench=false){
    close(!bench);if(ref===(state.setup?.carRef||'')){if(bench)navigate('telemetry');return;}
    const latest=setupsOf(ref).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];
    if(latest){openLibraryTask('load',latest.id);return;}
    const car=GarageUI.byRef(ref);
    if(bench)navigate('telemetry');
    replaceWorkbench({setup:car?GarageUI.startSetup(car):{...CalculatorModel.blank(),carRef:ref},reference:null},`Start a new setup for ${car?car.name:'this car'}?`);
  }
  return {build,render,close,pick};
})();
