'use strict';
const $ = /** @type {(selector: string) => HTMLElement} */ (selector => document.querySelector(selector));
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STORAGE = 'slotforge.calculator.workspace.v1';
const APPEARANCE = 'slotforge.calculator.appearance.v1';
/**
 * The workbench: the setup being edited (every value as text, metric), the setup it is compared with, and the look.
 * @type {{setup: Record<string, string>, reference: Record<string, string>|null, theme: string, customColors: Record<string, string>}}
 */
const state = { setup: { ...CalculatorModel.EXAMPLE }, reference: null, theme: 'dark', customColors: { ...Theme.DEFAULT } };
let toastTimer;
let preferredThemes={light:'light',dark:'dark'};
const themeTone=theme=>(theme==='custom'?Theme.isLight(state.customColors.panel):['light','ocean'].includes(theme))?'light':'dark';
function toast(message) {
  $('#toast').textContent = message; $('#toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 4500);
}
function calculationInput() { return CalculatorModel.inputOf(state.setup); }
// Typing saves the draft shortly after the last keystroke instead of writing the file on every key.
// Pending changes are written before the page unloads or loses focus, and before backups are made or restored.
let persistTimer = null, persistSuspended = false;
function schedulePersist() { clearTimeout(persistTimer); persistTimer = setTimeout(persist, 400); }
function flushPersist() { if (persistTimer !== null) persist(); }
function suspendPersist(suspended) { persistSuspended = suspended; if (!suspended) flushPersist(); }
for (const event of ['pagehide', 'beforeunload', 'blur']) window.addEventListener(event, flushPersist);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushPersist(); });
function persist() {
  clearTimeout(persistTimer); persistTimer = null;
  if (persistSuspended) { persistTimer = -1; return; } // Kept pending: written when resumed, dropped if a restore replaces it.
  try {
    const text = CalculatorModel.encode(state.setup, state.reference);
    DataStore.setItem(STORAGE, text);
    $('#save-state').textContent = 'Workspace saved on this device';
  } catch (error) {
    $('#save-state').textContent = error.name === 'QuotaExceededError' || error.name === 'SecurityError' || error.name === 'DataFileError' ? 'Local saving unavailable · use Export setup' : 'Invalid inputs · last valid workspace retained';
  }
  const feedbackStatus=$('#feedback-save-status');if(feedbackStatus)feedbackStatus.textContent=$('#save-state').textContent;
}
function readWorkspace() {
  try { const saved = DataStore.getItem(STORAGE); if (saved) Object.assign(state, CalculatorModel.decode(saved)); }
  catch { toast('The saved workspace could not be read. The example is ready; open a saved setup to recover.'); }
  try {
    const appearance = JSON.parse(localStorage.getItem(APPEARANCE) || '{}');
    if (Theme.THEMES.some(([key]) => key === appearance.theme)) state.theme = appearance.theme;
    state.customColors = Theme.customOf(appearance);
    for(const tone of ['light','dark'])if(Theme.THEMES.some(([key])=>key===appearance.preferredThemes?.[tone])&&themeTone(appearance.preferredThemes[tone])===tone)preferredThemes[tone]=appearance.preferredThemes[tone];
  } catch { /* Keep the default appearance if browser storage is unavailable. */ }
}
function fillInputs() {
  GarageUI.fillCarSelect(); // The car list must contain this setup's car before its value is set.
  for (const el of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('[name]'))) if (Object.hasOwn(state.setup, el.name)) el.value = displayInput(el.name, state.setup[el.name]);
  refresh();
}
function refresh() {
  const input = calculationInput(), m = PerformanceModel.calculate(input), rim = state.setup.tyreMode === 'rim';
  $('#diameter-fields').hidden = rim; $('#rim-fields').hidden = !rim;
  $('#tyre-hint').textContent = rim ? `Outside diameter = rim + 2 × thickness${m.rearDiameter ? ' = ' + unitText(m.rearDiameter, 'mm', 3) : '.'}` + '. Use the measured tyre-seat diameter and rubber thickness at that same seat, not a catalogue flange size.' : 'Use the fitted tyre’s outside diameter, after truing.';
  $('#ratio-inline').textContent = m.ratio === null ? '—' : m.ratio.toFixed(3) + ':1';
  $('#flow-rpm').textContent = performanceNumber(m.ratedRpm, 0) + ' RPM';
  $('#flow-gearing').textContent = m.ratio === null ? '— : —' : input.pinion + ' : ' + input.gear + ' teeth';
  $('#flow-tyre').textContent = unitText(m.rearDiameter, 'mm', 2);
  ResultFolders.refresh(input);if(typeof WorkbenchPairs!=='undefined')WorkbenchPairs.refresh();
  let error = '';
  try { CalculatorModel.cleanSetup(state.setup); } catch (e) { error = e.message; }
  for (const el of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('input[type=number][name]'))) {
    // Blank optional fields are valid; syntax, bounds and tooth counts are not.
    const invalid = el.validity.badInput || (el.value !== '' && !el.validity.valid);
    el.setAttribute('aria-invalid', String(invalid));
    if (invalid && !error) error = el.name==='tyreRequiredGap'?'Minimum permitted gear gap: enter 0–3 mm, or leave this optional target blank.':['rearDiameter','wornDiameter','tyreLeft','tyreRight','tyreMinimum'].includes(el.name)?`Fitted tyre diameters for 1:32 calculations must be between ${unitText(8,'mm',3)} and ${unitText(30,'mm',3)}.`:'Check the highlighted input and its permitted range; tooth counts must be whole numbers.';
  }
  $('#input-error').textContent = error; $('#input-error').hidden = !error;
  for (const id of ['save-setup', 'save-copy', 'setup-sheet']) /** @type {HTMLButtonElement} */ ($('#' + id)).disabled = !!error;
  /** @type {HTMLInputElement} */ ($('[name=magneticWornClearance]')).disabled = state.setup.magneticWearMode === 'axle';
  refreshMagneticInputs();
  WorkshopUI.refresh();
  ChassisUI.refresh();
  WorkbenchUI.refresh();
  PredictionUI.refresh();
  InputHelp.refresh();
  updateLibraryStatus();
}
function renderCurves(input, model) {
  $('#curve-results').innerHTML = model.curveReady
    ? `<div class="performance-curves">${performanceCurve(input, 'torque')}${performanceCurve(input, 'power')}</div><label class="field performance-slider">Explore motor speed · <span id="build-curve-percent">${buildCurvePercent}% of no-load RPM</span><input id="build-curve-speed" type="range" min="0" max="100" step="1" value="${buildCurvePercent}"></label><output id="build-curve-readout" class="performance-readout" aria-live="polite">${buildPerformanceReadout(input)}</output><p class="hint">Ideal brushed DC model. Stall is at zero speed; no-load RPM is at zero external torque. Test voltages must match.</p>`
    : `<div class="panel"><h3>Complete your motor ratings</h3><p class="muted tiny">${model.reasons.map(esc).join(' ')}</p><button class="btn small" id="edit-motor">Show torque & power inputs</button></div>`;
  if ($('#edit-motor')) $('#edit-motor').onclick = () => {openLibraryTask('load',analysisId);libraryTask.focus='motorTorque';};
  if ($('#build-curve-speed')) $('#build-curve-speed').oninput = event => {
    buildCurvePercent = Number(/** @type {HTMLInputElement} */ (event.target).value);
    $('#build-curve-percent').textContent = buildCurvePercent + '% of no-load RPM';
    $('#build-curve-readout').innerHTML = buildPerformanceReadout(input);
    for (const cursor of document.querySelectorAll('[data-curve-cursor]')) {
      cursor.setAttribute('x1', String(50 + 280 * buildCurvePercent / 100)); cursor.setAttribute('x2', String(50 + 280 * buildCurvePercent / 100));
    }
  };
}
function downloadSetup() {
  try {
    const text = CalculatorModel.encode(state.setup, state.reference);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const anchor = document.createElement('a'); anchor.href = url;
    anchor.download = (state.setup.name.replace(/[^a-z0-9_-]+/gi, '-').slice(0,70) || 'setup') + '.slotforge-calculator.json';
    anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (error) { toast(error.message); }
}
function applyTheme() {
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
function setupAppearance() {
  $('#theme-grid').innerHTML = Theme.THEMES.map(([key, label]) => `<button class="theme-tile" data-theme="${key}" data-theme-choice="${key}" aria-pressed="false"><span class="theme-swatches" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${esc(label)}</button>`).join('');
  $('#color-grid').innerHTML = Theme.COLORS.map(([key, label, hint]) => `<label class="color-row"><input type="color" data-color="${key}" value="${state.customColors[key]}"><span>${label}<small>${hint}</small></span></label>`).join('');
  for (const button of document.querySelectorAll('[data-theme-choice]')) button.onclick = () => { state.theme = /** @type {string} */ (button.dataset.themeChoice); applyTheme(); }; // built just above with data-theme-choice
  for (const input of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('[data-color]'))) input.oninput = () => { state.customColors[/** @type {string} */ (input.dataset.color)] = Theme.hex6(input.value); applyTheme(); }; // built just above with data-color
  for(const button of document.querySelectorAll('[data-tone-choice]'))button.onclick=()=>{const tone=/** @type {string} */ (button.dataset.toneChoice);state.theme=preferredThemes[tone];if(state.theme==='custom' && (Theme.isLight(state.customColors.panel)?'light':'dark')!==tone)state.theme=tone;applyTheme();}; // page markup: data-tone-choice is light/dark
  applyTheme();
}
document.addEventListener('input', event => {
  const el = /** @type {HTMLInputElement} */ (event.target);
  if (!el.name || !Object.hasOwn(state.setup, el.name)) return;
  // Unit-aware fields are typed in the chosen unit and stored in metric.
  state.setup[el.name] = el.validity.badInput ? 'invalid' : storeInput(el.name, el.value);
  if(['chassisMode','chassisSupportReference'].includes(el.name)){
    state.setup.chassisConfirmed='no';/** @type {HTMLSelectElement} */ ($('[name=chassisConfirmed]')).value='no';
  }
  refresh(); schedulePersist();
});
function replaceWorkbench(next,label) {
  const saved=library.find(item=>item.id===activeLibraryId);
  let unchanged=false;
  try{const current=JSON.stringify(CalculatorModel.cleanSetup(state.setup));unchanged=[saved?.setup,CalculatorModel.blank(),CalculatorModel.EXAMPLE].filter(Boolean).some(s=>JSON.stringify(CalculatorModel.cleanSetup(s))===current);}catch{/* Invalid edits still need discard confirmation. */}
  if(unchanged){applyWorkbench(next);return;}
  openLibraryTask('replace-workbench');libraryTask.next=next;
  $('#library-editor-title').textContent=label;
  $('#library-editor-description').textContent='This replaces your current workbench draft, including changes that have not been saved to the library. Cancel to save or export them first.';
  $('#library-editor-confirm').textContent='Replace draft';
}
function applyWorkbench(next){Object.assign(state,next);bindLibrary(null);fillInputs();persist();$('[name=name]').focus();}
$('#new-setup').onclick = () => replaceWorkbench({setup:CalculatorModel.blank(),reference:null},'Start a new setup?');
$('#load-example').onclick = () => replaceWorkbench({setup:{...CalculatorModel.EXAMPLE},reference:null},'Load the example?');
$('#save-setup').onclick = downloadSetup;
$('#setup-sheet').onclick = () => { try { SetupSheet.download(state.setup, { units: Units.prefs }); toast('Setup sheet downloaded. Open it and print, or save as PDF.'); } catch (error) { toast('Could not create setup sheet: ' + error.message); } };
$('#open-setup').onclick = () => $('#setup-file').click();
$('#setup-file').onchange = async event => {
  const file = /** @type {FileList} */ (/** @type {HTMLInputElement} */ (event.target).files)[0]; if (!file) return;
  try {
    if (file.size > 100000) throw Error('Choose a setup file smaller than 100 KB.');
    const next = CalculatorModel.decode(await file.text());
    replaceWorkbench(next,'Open this setup file?');
  } catch (error) { toast('Could not open setup: ' + error.message); }
  finally { /** @type {HTMLInputElement} */ (event.target).value = ''; }
};
LapsUI.init(); RaceUI.init(); initializeMagnetic(); WorkshopUI.init(); ChassisUI.init(); ChassisTestUI.init(); PredictionUI.init(); InputHelp.init(); TrackdayUI.init(); GarageUI.init(); LibraryUI.build(); BackupsUI.init(); UpdatesUI.init(); initializeDesign(); AnalyzeNav.init(); WorkbenchUI.init(); ResultFolders.init(); WorkbenchLevels.init(); WorkbenchPairs.init(); initializeUnits(); SettingsUI.build(); CalcMapUI.init(); readWorkspace(); setupAppearance(); fillInputs(); initializeLibrary(); initializePages();
$('#save-copy').onclick=()=>{openLibraryTask('save',activeLibraryId);libraryTask.asCopy=true;$('#library-editor-title').textContent='Save a new copy';$('#library-editor-confirm').textContent='Save new copy';$('#library-save-copy').hidden=true;};

