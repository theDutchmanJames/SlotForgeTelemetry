// Shared presentation only; calculation and saved-setup behaviour live elsewhere.
// SlotForge Restyle (Pit Wall): the main menu is one slim bar: the car, its three places on a dark track, the
// connection and save status as small lights on the right, the colour mode and the Settings cog. The old grey line
// under it is gone (a new version opens its own window).
import { CarSwitcher } from './car-switcher.ts';
import { sfIcon, topicStyle } from './paddock-icons.ts';
import { focusSetupInput } from './pages.ts';
// The menu is one car's places: Bench (change the car), Track (today's runs), Logbook (everything it has done) and
// Driver Feedback (start from a problem and work through the steps; a run's "How did it feel?" opens it for that run).
// The car switcher before it leads to the other cars and the Garage; Settings is the cog at the end. The old pages'
// links are replaced, and their routes still work (pages.ts).
const PLACES: [route: string,label: string,icon: string][]=[['bench','Bench','setup'],['track','Track','history'],['logbook','Logbook','timer'],['feedback','Driver Feedback','list']];
export function pitWall(){
  const nav=(document.querySelector('.main-nav') as HTMLElement),header=(document.querySelector('.app-header') as HTMLElement),bar=document.querySelector('.workspace-bar'); // page markup
  const settings=(nav.querySelector('[data-route="settings"]') as HTMLAnchorElement); // page markup
  const group=document.createElement('div');group.className='nav-group';group.setAttribute('role','group');group.setAttribute('aria-label','This car');
  group.innerHTML=PLACES.map(([route,label,icon])=>`<a href="#${route}" data-route="${route}" title="${label}">${sfIcon(icon)}<span class="nav-word">${label}</span></a>`).join('');
  nav.replaceChildren(group);
  const brand=(header.querySelector('.brand') as HTMLAnchorElement);brand.href='#bench';CarSwitcher.build(brand); // page markup
  const lights=document.createElement('div');lights.className='status-lights';
  for(const id of ['paddock-global-status','save-state']){const el=document.getElementById(id);if(!el)continue;lights.append(el);
    const tip=()=>{el.title=el.textContent.trim();};tip();new MutationObserver(tip).observe(el,{childList:true,characterData:true,subtree:true});}
  const tone=(header.querySelector('.theme-switch') as HTMLElement);tone.before(lights); // page markup
  // Settings: the cog after the colour mode; the link (and its route) stays the same.
  settings.className='settings-cog';settings.setAttribute('aria-label','Settings');settings.title='Settings';
  settings.querySelector('svg')?.remove();(settings.querySelector('.nav-word') as HTMLElement|null)?.remove();
  for(const node of [...settings.childNodes])if(node.nodeType===3)node.remove();
  settings.insertAdjacentHTML('afterbegin',sfIcon('settings'));tone.after(settings);
  // Everything in the old grey line under the menu now lives in the bar (the version is in the footer).
  bar?.remove();
}
// The Logbook is the Laps page and the Setups page; one row of tabs on both says where you are. Added once every page
// has its final layout (startApp), so the Setups shell (AnalyzeNav) does not carry the tabs into its main column.
export const LOGBOOK_TABS: [route: string,label: string,page: string][]=[['logbook','Laps','laps'],['logbook/setups','Setups','analyze']];
export function logbookTabs(){
  for(const page of ['laps','analyze']){
    const section=document.querySelector(`[data-page="${page}"]`);if(!section)continue;
    section.insertAdjacentHTML('afterbegin',`<nav class="logbook-tabs" aria-label="Logbook">${LOGBOOK_TABS.map(([route,label,p])=>`<a href="#${route}" data-logbook-tab="${p}"${p===page?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`);
  }
}
export function initializeDesign(){
  const homeHead=(document.querySelector('[data-page=telemetry] .page-head') as HTMLElement),setupPanel=(document.querySelector('.setup-panel') as HTMLElement); // page markup
  homeHead.classList.add('workbench-toolbar');(homeHead.firstElementChild as Element).replaceChildren(setupPanel); // page markup
  // SlotForge Restyle (Pit Board): the name reads as an editable title, the car sits under it, the saved state
  // top right, and one row of tools below with Save as the one main action. Elements move, so ids and handlers stay.
  const tools=homeHead.querySelector('.actions'),saved=document.querySelector('#library-workspace-status'),name=(document.querySelector('#name') as HTMLInputElement);
  const nameField=(name.closest('label') as HTMLLabelElement),carField=document.querySelector('.garage-car-field'),example=(document.querySelector('#load-example') as HTMLElement); // page markup
  (setupPanel.querySelector('.section-heading') as HTMLElement).classList.add('sr-only'); // page markup
  nameField.classList.add('setup-name-field');const edit=document.createElement('span');edit.className='setup-name-edit';name.replaceWith(edit);edit.append(name);
  edit.insertAdjacentHTML('beforeend',sfIcon('edit'));name.placeholder='Name this setup';
  if(saved){saved.classList.add('save-state');setupPanel.prepend(saved);}
  if(carField){
    const row=document.createElement('div');row.className='setup-car-row';carField.replaceWith(row);row.append(carField);
    const hint=carField.querySelector('small');if(hint)hint.remove();
    row.insertAdjacentHTML('beforeend','<a class="text-button setup-car-link" href="#garage/cars" title="Paddock cars and cars added in Garage → Cars &amp; tracks">Manage cars</a>');
  }
  if(tools){
    example.className='btn ghost';
    const left=document.createElement('div'),right=document.createElement('div');left.className='pit-tools';right.className='pit-save';
    for(const id of ['new-setup','load-example','open-setup','save-setup','setup-sheet'])left.append((document.getElementById(id) as HTMLElement)); // page markup
    for(const id of ['save-copy','save-library'])right.append((document.getElementById(id) as HTMLElement)); // page markup
    tools.classList.add('pit-actions');tools.replaceChildren(left,right);
  }
  for(const id of ['new-setup','open-setup','save-setup','setup-sheet'])document.getElementById(id)?.classList.add('ghost');
  const decorate=(selector: string,name: string)=>{for(const el of document.querySelectorAll(selector))el.insertAdjacentHTML('afterbegin',sfIcon(name));};
  (document.querySelector('.brand-mark') as HTMLElement).innerHTML='<img src="../assets/icon.svg" alt="" width="42" height="42">'; // page markup
  for(const [route,name] of Object.entries({telemetry:'setup',trackday:'history',laps:'timer',analyze:'gear',feedback:'list',library:'library',settings:'settings'})){
    const link=(document.querySelector(`[data-route="${route}"]`) as HTMLElement);link.querySelector('svg')?.remove();link.insertAdjacentHTML('afterbegin',sfIcon(name)); // page markup
  }
  for(const [field,tone,name] of [['pinion','gearing','spur-gear'],['ratedRpm','motor','short-can-motor'],['tyreMode','tyres','wheel-tyre-set'],['totalWeight','weight','scales']]){
    const panel=((document.querySelector(`[name="${field}"]`) as HTMLElement).closest('.panel') as HTMLElement);panel.dataset.category=tone; // page markup
    panel.querySelector('.step')?.remove();(panel.querySelector('h2') as HTMLElement).insertAdjacentHTML('afterbegin',`<i class="icon-tile">${sfIcon(name)}</i>`); // page markup
  }
  (document.querySelector('.motor-details') as HTMLDetailsElement).open=true;
  const inputSections=[['pinion','Gearing','gearing'],['ratedRpm','Motor','motor'],['tyreMode','Tyres & clearance','tyres'],['totalWeight','Weight & ballast','weight'],['chassisGuideSpan','Chassis geometry & balance','chassis'],['targetRollout','Gear finder','gears'],['trackLength','Lap speed','laps'],['magneticReadings','Magnetic downforce','magnetic'],['workshop-tool','Testing & planning','workshop']];
  (document.querySelector('#setup-sections') as HTMLElement).innerHTML='<span class="input-nav-label">Setup inputs</span>'+inputSections.map(([field,label,topic])=>`<button type="button" data-input-jump="${field}" data-category="${(topicStyle as Record<string,string[]>)[topic][0]}">${sfIcon((topicStyle as Record<string,string[]>)[topic][1])}${label}</button>`).join(''); // page markup; chassis and workshop are added to topicStyle at start by chassis-view.ts and workshop-view.ts
  for(const button of document.querySelectorAll('[data-input-jump]'))button.onclick=()=>{if(button.dataset.inputJump==='workshop-tool'){(document.querySelector('#workshop-tool') as HTMLElement).focus();(document.querySelector('.workshop-inputs') as HTMLElement).scrollIntoView({block:'start'});}else focusSetupInput(button.dataset.inputJump as string/* the selector guarantees it */);}; // built at start by workshop-view.js
  for(const [topic,field,label] of [['performance','ratedRpm','Motor & gearing'],['weight','totalWeight','Weight & ballast'],['wear','wornDiameter','Tyre wear & clearance'],['gears','targetRollout','Gear finder'],['laps','trackLength','Lap speed'],['magnetic','magneticReadings','Magnetic downforce']]){
    const panel=(document.querySelector('[data-analysis-panel="'+topic+'"]') as HTMLElement); // page markup (magnetic: built at start by magnetic-view.js)
    panel.insertAdjacentHTML('afterbegin',`<div class="analysis-input-link"><span>${label} · inputs saved with this setup</span><button class="btn small" data-edit-inputs="${field}">${sfIcon('edit')}Edit these inputs</button></div>`);
  }
  const flow=(document.querySelector('.drive-flow') as HTMLElement); // page markup
  flow.innerHTML=`<div data-category="motor"><div class="part-illustration" role="img" aria-label="Motor">${sfIcon('short-can-motor')}</div><span>Motor</span><strong id="flow-rpm"></strong></div><span class="flow-link">${sfIcon('next')}</span><div data-category="gearing"><div class="part-illustration gear-pair" role="img" aria-label="Pinion and driven gear">${sfIcon('motor-pinion')}${sfIcon('spur-gear')}</div><span>Gearing</span><strong id="flow-gearing"></strong></div><span class="flow-link">${sfIcon('next')}</span><div data-category="tyres"><div class="part-illustration" role="img" aria-label="Rear wheel and tyre">${sfIcon('wheel-tyre-set')}</div><span>Rear tyre</span><strong id="flow-tyre"></strong></div>`;
  for(const [id,name] of Object.entries({'new-setup':'plus','open-setup':'download','save-setup':'upload','setup-sheet':'list','save-copy':'plus','save-library':'check','library-import':'download','library-backup':'upload','analysis-edit':'edit','library-undo':'history','load-example':'car'}))decorate('#'+id,name);
  decorate('.setup-panel h2','setup');decorate('.next-step h3','timer');decorate('.help-link','list');
  for(const button of document.querySelectorAll('[data-analysis-topic]')){
    const [tone,name]=topicStyle[button.dataset.analysisTopic as keyof typeof topicStyle];button.dataset.category=tone;button.insertAdjacentHTML('afterbegin',sfIcon(name)); // page markup: every data-analysis-topic has a style
  }
  for(const link of document.querySelectorAll('[data-analysis-mode]')){const mode=(link.dataset.analysisMode as string);link.dataset.category=['compare','racecompare'].includes(mode)?'tyres':mode==='overview'?'gearing':mode==='records'?'speed':mode==='progress'?'weight':'motor';link.insertAdjacentHTML('afterbegin',sfIcon(['compare','racecompare'].includes(mode)?'transfer':mode==='records'?'list':mode==='progress'?'history':'timer'));} // the selector guarantees data-analysis-mode
  pitWall();
  for(const link of (document.querySelectorAll('.settings-nav a') as NodeListOf<HTMLAnchorElement>)){const help=link.hash.includes('calculations'),paddock=link.hash.includes('paddock'),backups=link.hash.includes('backups'),updates=link.hash.includes('updates');link.dataset.category=paddock?'weight':help?'motor':backups?'speed':updates?'gearing':'tyres';link.insertAdjacentHTML('afterbegin',sfIcon(paddock?'transfer':help?'list':backups?'history':updates?'download':'palette'));}
  for(const panel of document.querySelectorAll('[data-analysis-panel]'))panel.dataset.category=topicStyle[panel.dataset.analysisPanel as keyof typeof topicStyle][0]; // page markup: every data-analysis-panel has a style
  (document.querySelector('#settings-appearance') as HTMLElement).dataset.category='tyres'; // page markup
  for(const button of document.querySelectorAll('[data-tone-choice]'))button.textContent=button.dataset.toneChoice==='light'?'Light':'Dark';
}
