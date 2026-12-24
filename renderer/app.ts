import * as CalculatorModel from './calculator-model.ts';
import * as PerformanceModel from './performance-model.ts';
import * as SetupSheet from './setup-sheet.ts';
import * as Theme from './theme.ts';
import { AnalyzeNav } from './analyze-nav.ts';
import { BackupsUI } from './backups-view.ts';
import { CalcMapUI } from './calc-map.ts';
import { ChassisTestUI } from './chassis-test-view.ts';
import { ChassisUI } from './chassis-view.ts';
import { DataStore } from './data-store.ts';
import { initializeDesign, logbookTabs } from './design.ts';
import { PredictionUI } from './driver-feedback-view.ts';
import { GarageUI } from './garage-view.ts';
import { CarFillUI } from './car-fill-view.ts';
import { MotorsUI } from './motors-view.ts';
import { InputHelp } from './input-help.ts';
import { LapsUI } from './laps-view.ts';
import { activeLibraryId, bindLibrary, initializeLibrary, library, openLibraryTask, updateLibraryStatus } from './library.ts';
import { LibraryUI } from './library-shell.ts';
import { initializeMagnetic, refreshMagneticInputs } from './magnetic-view.ts';
import { analysisId, initializePages } from './pages.ts';
import { CarSwitcher } from './car-switcher.ts';
import { BenchSummary } from './bench-summary.ts';
import { GarageStrip } from './garage-strip.ts';
import { HelpGuides } from './help-guides.ts';
import { buildCurvePercent, buildPerformanceReadout, performanceCurve, performanceNumber, setBuildCurvePercent } from './performance-view.ts';
import { RaceUI } from './race-ui.ts';
import { ResultFolders } from './result-folders.ts';
import { SettingsUI } from './settings-sheet.ts';
import { TrackdayUI } from './trackday-view.ts';
import { TyreWatchUI } from './tyre-watch.ts';
import { Units, displayInput, initializeUnits, storeInput, unitText } from './units-ui.ts';
import { UpdatesUI } from './update-view.ts';
import { WorkbenchLevels } from './workbench-levels.ts';
import { WorkbenchPairs } from './workbench-pairs.ts';
import { WorkbenchUI } from './workbench-view.ts';
import { WorkshopUI } from './workshop-view.ts';

export const $ = ((selector => document.querySelector(selector)) as (selector: string) => HTMLElement);
export const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]); // the pattern only matches these five keys
export const STORAGE = 'slotforge.calculator.workspace.v1';
export const APPEARANCE = 'slotforge.calculator.appearance.v1';
/**
 * The workbench: the setup being edited (every value as text, metric), the setup it is compared with, and the look.
 * */
export const state: { setup: Record<string,string>; reference: Record<string,string>|null; theme: string; customColors: Record<string,string>; } = { setup: { ...CalculatorModel.EXAMPLE }, reference: null, theme: 'dark', customColors: { ...Theme.DEFAULT } };
export let toastTimer: ReturnType<typeof setTimeout> | undefined;
export let preferredThemes: Record<string,string>={light:'light',dark:'dark'}; // tone (light/dark) → the theme last chosen for it
export const themeTone=(theme: string)=>(theme==='custom'?Theme.isLight(state.customColors.panel):['light','ocean'].includes(theme))?'light':'dark';
export function toast(message: string) {
  $('#toast').textContent = message; $('#toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 4500);
}
export function calculationInput() { return CalculatorModel.inputOf(state.setup); }
// Typing saves the draft shortly after the last keystroke instead of writing the file on every key.
// Pending changes are written before the page unloads or loses focus, and before backups are made or restored.
export let persistTimer: ReturnType<typeof setTimeout> | -1 | null = null, persistSuspended = false; // -1: pending while suspended
export function schedulePersist() { clearTimeout(persistTimer as ReturnType<typeof setTimeout>); persistTimer = setTimeout(persist, 400); }
export function flushPersist() { if (persistTimer !== null) persist(); }
export function suspendPersist(suspended: boolean) { persistSuspended = suspended; if (!suspended) flushPersist(); }
export function persist() {
  clearTimeout(persistTimer as ReturnType<typeof setTimeout>); persistTimer = null; // the cast: clearTimeout ignores null and -1, but its type does not accept null
  if (persistSuspended) { persistTimer = -1; return; } // Kept pending: written when resumed, dropped if a restore replaces it.
  try {
    const text = CalculatorModel.encode(state.setup, state.reference);
    DataStore.setItem(STORAGE, text);
    $('#save-state').textContent = 'Workspace saved on this device';
  } catch (error) {
    $('#save-state').textContent = (error as Error).name === 'QuotaExceededError' || (error as Error).name === 'SecurityError' || (error as Error).name === 'DataFileError' ? 'Local saving unavailable · use Export setup' : 'Invalid inputs · last valid workspace retained';
  }
  const feedbackStatus=$('#feedback-save-status');if(feedbackStatus)feedbackStatus.textContent=$('#save-state').textContent;
}
export function readWorkspace() {
  try { const saved = DataStore.getItem(STORAGE); if (saved) Object.assign(state, CalculatorModel.decode(saved)); }
  catch { toast('The saved workspace could not be read. The example is ready; open a saved setup to recover.'); }
  try {
    const appearance = JSON.parse(localStorage.getItem(APPEARANCE) || '{}');
    if (Theme.THEMES.some(([key]) => key === appearance.theme)) state.theme = appearance.theme;
    state.customColors = Theme.customOf(appearance);
    for(const tone of ['light','dark'])if(Theme.THEMES.some(([key])=>key===appearance.preferredThemes?.[tone])&&themeTone(appearance.preferredThemes[tone])===tone)preferredThemes[tone]=appearance.preferredThemes[tone];
  } catch { /* Keep the default appearance if browser storage is unavailable. */ }
}
export function fillInputs() {
  GarageUI.fillCarSelect(); // The car list must contain this setup's car before its value is set.
  for (const el of (document.querySelectorAll('[name]') as NodeListOf<HTMLInputElement>)) if (Object.hasOwn(state.setup, el.name)) el.value = displayInput(el.name, state.setup[el.name]);
  refresh();
}
export function refresh() {
  const input = calculationInput(), m = PerformanceModel.calculate(input), rim = state.setup.tyreMode === 'rim';
  $('#diameter-fields').hidden = rim; $('#rim-fields').hidden = !rim;
  $('#tyre-hint').textContent = rim ? `Outside diameter = rim + 2 × thickness${m.rearDiameter ? ' = ' + unitText(m.rearDiameter, 'mm', 3) : '.'}` + '. Use the measured tyre-seat diameter and rubber thickness at that same seat, not a catalogue flange size.' : 'Use the fitted tyre’s outside diameter, after truing.';
  $('#ratio-inline').textContent = m.ratio === null ? '—' : m.ratio.toFixed(3) + ':1';
  $('#flow-rpm').textContent = performanceNumber(m.ratedRpm, 0) + ' RPM';
  $('#flow-gearing').textContent = m.ratio === null ? '— : —' : input.pinion + ' : ' + input.gear + ' teeth';
  $('#flow-tyre').textContent = unitText(m.rearDiameter, 'mm', 2);
  ResultFolders.refresh(input);if(typeof WorkbenchPairs!=='undefined')WorkbenchPairs.refresh();
  let error = '';
  try { CalculatorModel.cleanSetup(state.setup); } catch (e) { error = (e as Error).message; }
  for (const el of (document.querySelectorAll('input[type=number][name]') as NodeListOf<HTMLInputElement>)) {
    // Blank optional fields are valid; syntax, bounds and tooth counts are not.
    const invalid = el.validity.badInput || (el.value !== '' && !el.validity.valid);
    el.setAttribute('aria-invalid', String(invalid));
    if (invalid && !error) error = el.name==='tyreRequiredGap'?'Minimum permitted gear gap: enter 0–3 mm, or leave this optional target blank.':['rearDiameter','wornDiameter','tyreLeft','tyreRight','tyreMinimum'].includes(el.name)?`Fitted tyre diameters for 1:32 calculations must be between ${unitText(8,'mm',3)} and ${unitText(30,'mm',3)}.`:'Check the highlighted input and its permitted range; tooth counts must be whole numbers.';
  }
  $('#input-error').textContent = error; $('#input-error').hidden = !error;
  for (const id of ['save-setup', 'save-copy', 'setup-sheet']) ($('#' + id) as HTMLButtonElement).disabled = !!error;
  ($('[name=magneticWornClearance]') as HTMLInputElement).disabled = state.setup.magneticWearMode === 'axle';
  refreshMagneticInputs();
  WorkshopUI.refresh();
  ChassisUI.refresh();
  WorkbenchUI.refresh();
  PredictionUI.refresh();
  InputHelp.refresh();
  updateLibraryStatus();
  CarSwitcher.render();
  BenchSummary.render();
  MotorsUI.render();
  CarFillUI.render();
}
export function renderCurves(input: Record<string,string>, model: ReturnType<typeof PerformanceModel.calculate>) {
  $('#curve-results').innerHTML = model.curveReady
    ? `<div class="performance-curves">${performanceCurve(input, 'torque')}${performanceCurve(input, 'power')}</div><label class="field performance-slider">Explore motor speed · <span id="build-curve-percent">${buildCurvePercent}% of no-load RPM</span><input id="build-curve-speed" type="range" min="0" max="100" step="1" value="${buildCurvePercent}"></label><output id="build-curve-readout" class="performance-readout" aria-live="polite">${buildPerformanceReadout(input)}</output><p class="hint">Ideal brushed DC model. Stall is at zero speed; no-load RPM is at zero external torque. Test voltages must match.</p>`
    : `<div class="panel"><h3>Complete your motor ratings</h3><p class="muted tiny">${model.reasons.map(esc).join(' ')}</p><button class="btn small" id="edit-motor">Show torque & power inputs</button></div>`;
  if ($('#edit-motor')) $('#edit-motor').onclick = () => {const task=openLibraryTask('load',analysisId);if(task)task.focus='motorTorque';};
  if ($('#build-curve-speed')) $('#build-curve-speed').oninput = event => {
    setBuildCurvePercent(Number((event.target as HTMLInputElement).value));
    $('#build-curve-percent').textContent = buildCurvePercent + '% of no-load RPM';
    $('#build-curve-readout').innerHTML = buildPerformanceReadout(input);
    for (const cursor of document.querySelectorAll('[data-curve-cursor]')) {
      cursor.setAttribute('x1', String(50 + 280 * buildCurvePercent / 100)); cursor.setAttribute('x2', String(50 + 280 * buildCurvePercent / 100));
    }
  };
}
export function downloadSetup() {
  try {
    const text = CalculatorModel.encode(state.setup, state.reference);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const anchor = document.createElement('a'); anchor.href = url;
    anchor.download = (state.setup.name.replace(/[^a-z0-9_-]+/gi, '-').slice(0,70) || 'setup') + '.slotforge-calculator.json';
    anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (error) { toast((error as Error).message); }
}
export function applyTheme() {
  const root = document.documentElement; root.dataset.theme = state.theme;
  for (const [key] of Theme.COLORS) root.style.removeProperty('--' + key);
  root.style.removeProperty('--on-accent');
  if (state.theme === 'custom') {
    for (const [key, value] of Object.entries(state.customColors)) root.style.setProperty('--' + key, value);
    root.style.setProperty('--on-accent', Theme.onAccent(state.customColors.accent));
  }
  root.dataset.tone = themeTone(state.theme);
  for (const button of document.querySelectorAll('[data-theme-choice]')) button.setAttribute('aria-pressed', String(button.dataset.themeChoice === state.theme));
  preferredThemes[root.dataset.tone]=state.theme;
  for(const button of document.querySelectorAll('[data-tone-choice]'))button.setAttribute('aria-pressed',String(button.dataset.toneChoice===root.dataset.tone));
  $('#custom-colors').hidden = state.theme !== 'custom';
  $('#contrast-warning').textContent = Theme.problems(state.customColors).join(' ');
  try { localStorage.setItem(APPEARANCE, JSON.stringify({ theme: state.theme, customColors: state.customColors, preferredThemes })); } catch { /* Appearance still applies for this session. */ }
}
export function setupAppearance() {
  $('#theme-grid').innerHTML = Theme.THEMES.map(([key, label]) => `<button class="theme-tile" data-theme="${key}" data-theme-choice="${key}" aria-pressed="false"><span class="theme-swatches" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${esc(label)}</button>`).join('');
  $('#color-grid').innerHTML = Theme.COLORS.map(([key, label, hint]) => `<label class="color-row"><input type="color" data-color="${key}" value="${state.customColors[key]}"><span>${label}<small>${hint}</small></span></label>`).join('');
  for (const button of document.querySelectorAll('[data-theme-choice]')) button.onclick = () => { state.theme = (button.dataset.themeChoice as string); applyTheme(); }; // built just above with data-theme-choice
  for (const input of (document.querySelectorAll('[data-color]') as NodeListOf<HTMLInputElement>)) input.oninput = () => { state.customColors[(input.dataset.color as string)] = Theme.hex6(input.value); applyTheme(); }; // built just above with data-color
  for(const button of document.querySelectorAll('[data-tone-choice]'))button.onclick=()=>{const tone=(button.dataset.toneChoice as string);state.theme=preferredThemes[tone];if(state.theme==='custom' && (Theme.isLight(state.customColors.panel)?'light':'dark')!==tone)state.theme=tone;applyTheme();}; // page markup: data-tone-choice is light/dark
  applyTheme();
}
/** What replaces the workbench: a setup and its reference, as state holds them. */ type Workbench = { setup: Record<string,string>; reference: Record<string,string>|null };
export function replaceWorkbench(next: Workbench,label: string) {
  const saved=library.find(item=>item.id===activeLibraryId);
  let unchanged=false;
  try{const current=JSON.stringify(CalculatorModel.cleanSetup(state.setup));unchanged=[saved?.setup,CalculatorModel.blank(),CalculatorModel.EXAMPLE].filter(Boolean).some(s=>JSON.stringify(CalculatorModel.cleanSetup(s))===current);}catch{/* Invalid edits still need discard confirmation. */}
  if(unchanged){applyWorkbench(next);return;}
  const task=openLibraryTask('replace-workbench');if(task)task.next=next;
  $('#library-editor-title').textContent=label;
  $('#library-editor-description').textContent='This replaces your current workbench draft, including changes that have not been saved to the library. Cancel to save or export them first.';
  $('#library-editor-confirm').textContent='Replace draft';
}
export function applyWorkbench(next: Workbench){Object.assign(state,next);bindLibrary(null);fillInputs();persist();$('[name=name]').focus();}

// Start-up: listeners, buttons and every page part, in the order the app has always used. renderer/main.ts calls this
// once every module has loaded.
export function startApp() {
  for (const event of ['pagehide', 'beforeunload', 'blur']) window.addEventListener(event, flushPersist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushPersist(); });
  document.addEventListener('input', event => {
    const el = (event.target as HTMLInputElement);
    if (!el.name || !Object.hasOwn(state.setup, el.name)) return;
    // Unit-aware fields are typed in the chosen unit and stored in metric.
    state.setup[el.name] = el.validity.badInput ? 'invalid' : storeInput(el.name, el.value);
    if(['chassisMode','chassisSupportReference'].includes(el.name)){
      state.setup.chassisConfirmed='no';($('[name=chassisConfirmed]') as HTMLSelectElement).value='no';
    }
    refresh(); schedulePersist();
  });
  $('#new-setup').onclick = () => replaceWorkbench({setup:CalculatorModel.blank(),reference:null},'Start a new setup?');
  $('#load-example').onclick = () => replaceWorkbench({setup:{...CalculatorModel.EXAMPLE},reference:null},'Load the example?');
  $('#save-setup').onclick = downloadSetup;
  $('#setup-sheet').onclick = () => { try { SetupSheet.download(state.setup, { units: Units.prefs }); toast('Setup sheet downloaded. Open it and print, or save as PDF.'); } catch (error) { toast('Could not create setup sheet: ' + (error as Error).message); } };
  $('#open-setup').onclick = () => $('#setup-file').click();
  $('#setup-file').onchange = async event => {
    const file = ((event.target as HTMLInputElement).files as FileList)[0]; if (!file) return;
    try {
      if (file.size > 100000) throw Error('Choose a setup file smaller than 100 KB.');
      const next = CalculatorModel.decode(await file.text());
      replaceWorkbench(next,'Open this setup file?');
    } catch (error) { toast('Could not open setup: ' + (error as Error).message); }
    finally { (event.target as HTMLInputElement).value = ''; }
  };
  LapsUI.init();
  RaceUI.init();
  initializeMagnetic();
  WorkshopUI.init();
  ChassisUI.init();
  ChassisTestUI.init();
  PredictionUI.init();
  InputHelp.init();
  TrackdayUI.init();
  TyreWatchUI.init();
  GarageUI.init();
  MotorsUI.init();
  CarFillUI.init();
  LibraryUI.build();
  GarageStrip.init();
  BackupsUI.init();
  UpdatesUI.init();
  initializeDesign();
  AnalyzeNav.init();
  WorkbenchUI.init();
  ResultFolders.init();
  WorkbenchLevels.init();
  WorkbenchPairs.init();
  BenchSummary.init();
  initializeUnits();
  SettingsUI.build();
  CalcMapUI.init();
  logbookTabs();
  HelpGuides.init();
  readWorkspace();
  setupAppearance();
  fillInputs();
  initializeLibrary();
  initializePages();
  $('#save-copy').onclick=()=>{const task=openLibraryTask('save',activeLibraryId);if(!task)return;task.asCopy=true;$('#library-editor-title').textContent='Save a new copy';$('#library-editor-confirm').textContent='Save new copy';$('#library-save-copy').hidden=true;};
}
