// The page: every part, in the order the page has always loaded them, then the start-up (renderer/app.ts startApp).
// Bundled by npm run build to renderer/app.bundle.js, the only script renderer/index.html loads.
import * as BallastMapModel from './ballast-map-model.ts';
import * as BinderModel from './binder-model.ts';
import * as CalcMapModel from './calc-map-model.ts';
import * as ChangeSheetModel from './change-sheet-model.ts';
import * as ChassisModel from './chassis-model.ts';
import * as ChassisTestModel from './chassis-test-model.ts';
import * as CalculatorModel from './calculator-model.ts';
import * as CompareModel from './compare-model.ts';
import * as DriverFeedbackModel from './driver-feedback-model.ts';
import * as FeedbackChecks from './feedback-checks.ts';
import * as FeedbackEngine from './feedback-engine.ts';
import * as FeedbackRoutes from './feedback-routes.ts';
import * as FitModel from './fit-model.ts';
import * as HandlingEvidence from './handling-evidence.ts';
import * as HandlingKnowledge from './handling-knowledge.ts';
import * as LibraryModel from './library-model.ts';
import * as MagneticModel from './magnetic-model.ts';
import * as CarFillModel from './car-fill-model.ts';
import * as TyreWatchModel from './tyre-watch-model.ts';
import * as MotorModel from './motor-model.ts';
import * as ManualLapsModel from './manual-laps-model.ts';
import * as PaceWallModel from './pace-wall-model.ts';
import * as PerformanceModel from './performance-model.ts';
import * as PredictionModel from './prediction-model.ts';
import * as RaceInsights from './race-insights.ts';
import * as RaceModel from './race-model.ts';
import * as RunNotesModel from './run-notes-model.ts';
import * as SetupSheet from './setup-sheet.ts';
import * as TelemetryModel from './telemetry-model.ts';
import * as TrackdayModel from './trackday-model.ts';
import * as UnitSystem from './units.ts';
import * as WorkshopModel from './workshop-model.ts';
import * as Theme from './theme.ts';
import * as UpdateUI from './update-ui.ts';
import * as pagePaddockIcons from './paddock-icons.ts';
import * as pageDesign from './design.ts';
import * as pageDataStore from './data-store.ts';
import * as pageUnitsUi from './units-ui.ts';
import * as pagePerformanceView from './performance-view.ts';
import * as pageTelemetryView from './telemetry-view.ts';
import * as pageLibrary from './library.ts';
import * as pagePages from './pages.ts';
import * as pageHelp from './help.ts';
import * as pageHelpGuides from './help-guides.ts';
import * as pageCalcMap from './calc-map.ts';
import * as pageLapsView from './laps-view.ts';
import * as pageManualLapsUi from './manual-laps-ui.ts';
import * as pageRaceUi from './race-ui.ts';
import * as pageMagneticView from './magnetic-view.ts';
import * as pageWorkshopView from './workshop-view.ts';
import * as pageChassisView from './chassis-view.ts';
import * as pageChassisTestView from './chassis-test-view.ts';
import * as pageDriverFeedbackHelp from './driver-feedback-help.ts';
import * as pageDriverFeedbackView from './driver-feedback-view.ts';
import * as pageInputHelp from './input-help.ts';
import * as pageWorkbenchView from './workbench-view.ts';
import * as pageResultFolders from './result-folders.ts';
import * as pageWorkbenchLevels from './workbench-levels.ts';
import * as pageWorkbenchPairs from './workbench-pairs.ts';
import * as pageAnalyzeNav from './analyze-nav.ts';
import * as pageSetupsView from './setups-view.ts';
import * as pageTrackdayView from './trackday-view.ts';
import * as pageTyreWatch from './tyre-watch.ts';
import * as pageGarageView from './garage-view.ts';
import * as pageMotorsView from './motors-view.ts';
import * as pageCarFillView from './car-fill-view.ts';
import * as pageBackupsView from './backups-view.ts';
import * as pageUpdateView from './update-view.ts';
import * as pageSettingsSheet from './settings-sheet.ts';
import * as pageLibraryShell from './library-shell.ts';
import * as pageApp from './app.ts';

// The page's globals, as they were when every part was a plain script: the desktop tests and the console use them.
// Getters read the live value; the values other parts change through setters can be set here too.
const setters: Record<string, (value: any) => void> = { analysisId: pagePages.setAnalysisId, selectedLibraryId: pagePages.setSelectedLibraryId, buildCurvePercent: pagePerformanceView.setBuildCurvePercent };
const parts: Record<string, any>[] = [pagePaddockIcons, pageDesign, pageDataStore, pageUnitsUi, pagePerformanceView, pageTelemetryView, pageLibrary, pagePages, pageHelp, pageHelpGuides, pageCalcMap, pageLapsView, pageManualLapsUi, pageRaceUi, pageMagneticView, pageWorkshopView, pageChassisView, pageChassisTestView, pageDriverFeedbackHelp, pageDriverFeedbackView, pageInputHelp, pageWorkbenchView, pageResultFolders, pageWorkbenchLevels, pageWorkbenchPairs, pageAnalyzeNav, pageSetupsView, pageTrackdayView, pageTyreWatch, pageGarageView, pageMotorsView, pageCarFillView, pageBackupsView, pageUpdateView, pageSettingsSheet, pageLibraryShell, pageApp];
for (const part of parts) for (const name of Object.keys(part)) {
  // An element id (such as #toast) also shows up as a window property, but only on its prototype; a plain script's
  // function always won over it, and so does this.
  if (Object.hasOwn(globalThis, name)) throw Error('Page global already exists: ' + name);
  Object.defineProperty(globalThis, name, { get: () => part[name], set: setters[name], configurable: true, enumerable: true });
}
Object.assign(globalThis, { UpdateUI, BallastMapModel, BinderModel, CalcMapModel, ChangeSheetModel, ChassisModel, ChassisTestModel, CalculatorModel, CompareModel, DriverFeedbackModel, FeedbackChecks, FeedbackEngine, FeedbackRoutes, FitModel, HandlingEvidence, HandlingKnowledge, LibraryModel, MagneticModel, ManualLapsModel, TyreWatchModel, CarFillModel, MotorModel, PaceWallModel, PerformanceModel, PredictionModel, RaceInsights, RaceModel, RunNotesModel, SetupSheet, TelemetryModel, TrackdayModel, UnitSystem, WorkshopModel, Theme });

pageApp.startApp();
