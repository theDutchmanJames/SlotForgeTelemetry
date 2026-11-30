// Current display units for this device, plus the Settings controls. Saved setups stay metric.
import * as UnitSystem from './units.ts';
import { esc, fillInputs } from './app.ts';
import { renderRoute } from './pages.ts';
import { performanceNumber } from './performance-view.ts';
import { SettingsUI } from './settings-sheet.ts';
export const UNITS_KEY='slotforge.telemetry.units.v1';
export let Units=UnitSystem.create(UnitSystem.PRESETS.metric);
try{Units=UnitSystem.create(JSON.parse(localStorage.getItem(UNITS_KEY)||'null')||UnitSystem.PRESETS.metric);}catch{/* Metric when storage is unavailable. */}
// "27.02 km/h" in the chosen units; ratios (":1") attach without a space.
export function unitText(n: number|null|undefined,token: string,d=2){
 if(!Number.isFinite(n))return '—';
 const label=Units.label(token);
 return performanceNumber(Units.value(n as number,token),Units.digits(token,d))+(label?(label.startsWith(':')?'':' ')+label:''); // Number.isFinite checked n above
}
export function unitValue(n: number|null|undefined,token: string,d=2){return Number.isFinite(n)?performanceNumber(Units.value(n as number,token),Units.digits(token,d)):'—';} // Number.isFinite checked n
// Input boxes show the chosen unit; the stored setup value stays metric.
// Shown rounded (e.g. 0.787 in); the exact metric value is only replaced when the field is edited.
export function displayInput<T extends string|number|null|undefined>(name: string,stored: T): T|string{const token=UnitSystem.INPUTS[name],rule=token&&Units.rule(token);if(!rule||rule.factor===1||stored===''||stored==null||!Number.isFinite(Number(stored)))return stored;return UnitSystem.inputText(Number(Units.value(Number(stored),token).toFixed((rule.extra||0)+1)));}
export function storeInput(name: string,shown: string){const token=UnitSystem.INPUTS[name],rule=token&&Units.rule(token);if(!rule||rule.factor===1||shown===''||!Number.isFinite(Number(shown)))return shown;return UnitSystem.storedText(Units.toMetric(Number(shown),token));}
export function applyUnitLabels(){
 for(const el of document.querySelectorAll('[data-unit]'))el.textContent=Units.label(el.dataset.unit as string); // the selector guarantees data-unit
 for(const [name,token] of Object.entries(UnitSystem.INPUTS))for(const input of document.querySelectorAll(`input[name="${name}"]`)){
  // Remember the metric limits once, then express them in the chosen unit (slightly widened against rounding).
  for(const k of ['min','max'])if(input.hasAttribute(k)&&!input.dataset['metric'+k])input.dataset['metric'+k]=(input.getAttribute(k) as string); // hasAttribute checked
  for(const k of ['min','max'])if(input.dataset['metric'+k]){const v=Units.value(Number(input.dataset['metric'+k]),token);input.setAttribute(k,String(Number((v*(k==='min'?1-1e-9:1+1e-9)).toPrecision(12))));}
 }
 const note=document.querySelector('#units-note');if(note)note.hidden=Units.metric();
}
export function setUnits(prefs: Record<string,string>){
 Units=UnitSystem.create(prefs);try{localStorage.setItem(UNITS_KEY,JSON.stringify(Units.prefs));}catch{/* Applies for this session. */}
 applyUnitLabels();renderUnitSettings();fillInputs();if(typeof renderRoute==='function')renderRoute();
}
export function renderUnitSettings(){
 const box=document.querySelector('#unit-settings');if(!box)return;
 const preset=Object.entries(UnitSystem.PRESETS).find(([,p])=>Object.entries(p).every(([q,k])=>Units.prefs[q]===k))?.[0]||'custom';
 // A Settings Sheet: the system as a segmented choice, then one row per quantity. Each row's drop-down stays in the
 // page, hidden, and its segments set it, so the change handler (and anything that sets the list directly) is unchanged.
 const seg=(label: string,items: string)=>`<span class="ss-seg" role="group" aria-label="${label}">${items}</span>`;
 const rows=Object.entries(UnitSystem.QUANTITIES).map(([q,{title,choices}])=>{const [name,detail]=title.split(/ \((.*)\)$/);
  return SettingsUI.row(esc(name),detail?esc(detail[0].toUpperCase()+detail.slice(1)):'',seg(name,choices.map(([k,l])=>`<button type="button" data-unit-choice="${q}" data-value="${k}" aria-pressed="${Units.prefs[q]===k}">${l}</button>`).join(''))+`<select data-unit-quantity="${q}" aria-label="${esc(name)}" hidden>${choices.map(([k,l])=>`<option value="${k}"${Units.prefs[q]===k?' selected':''}>${l}</option>`).join('')}</select>`);}).join('');
 box.innerHTML=SettingsUI.group('Unit system')+`<div class="ss-sheet">${SettingsUI.row('Units','Metric, imperial, or your own mix below.',seg('Unit system',[['metric','Metric'],['imperial','Imperial'],['custom','Custom']].map(([k,l])=>`<button type="button" data-unit-preset="${k}" aria-pressed="${preset===k}">${l}</button>`).join('')))}</div>`
  +SettingsUI.group('Each value')+`<div class="ss-sheet">${rows}</div>`;
 for(const b of box.querySelectorAll('[data-unit-preset]'))b.onclick=()=>{if(b.dataset.unitPreset!=='custom')setUnits(UnitSystem.PRESETS[(b.dataset.unitPreset as string)]);};
 for(const s of (box.querySelectorAll('[data-unit-quantity]') as NodeListOf<HTMLSelectElement>))s.onchange=()=>setUnits({...Units.prefs,[(s.dataset.unitQuantity as string)]:s.value}); // the selector guarantees data-unit-quantity
 for(const b of box.querySelectorAll('[data-unit-choice]'))b.onclick=()=>{const s=(box.querySelector(`[data-unit-quantity="${b.dataset.unitChoice}"]`) as HTMLSelectElement);if(s.value===b.dataset.value)return;s.value=(b.dataset.value as string);s.dispatchEvent(new Event('change'));}; // every unit-choice button is built above with data-value and its select
 SettingsUI.status('units',preset==='metric'?'Metric':preset==='imperial'?'Imperial':'Custom mix');
}
export function initializeUnits(){
 const appearance=(document.querySelector('#settings-appearance') as HTMLElement); // page markup
 (document.querySelector('.settings-nav') as HTMLElement).insertAdjacentHTML('beforeend','<a href="#settings/units">Units</a>'); // page markup
 appearance.insertAdjacentHTML('afterend',`<section class="panel" id="settings-units" hidden>${SettingsUI.head('units','Units','How speeds, weights, torque and lengths are shown and entered.')}<div id="unit-settings"></div><p class="ss-note">Saved setups, files and backups always store metric values, so they stay compatible with every SlotForge app. Specialist tools (chassis geometry, magnetic downforce, Testing &amp; planning, Driver Feedback) and Calculations explained stay metric for now.</p></section>`);
 (document.querySelector('.input-column') as HTMLElement).insertAdjacentHTML('afterbegin','<p class="hint units-note" id="units-note" hidden>Specialist tools below the main inputs use metric units.</p>'); // page markup
 renderUnitSettings();applyUnitLabels();
}
