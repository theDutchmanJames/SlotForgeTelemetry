// The calculation models, for the page scripts that are not modules yet: each one goes on the page's globals under
// the name the scripts use (CalculatorModel, LibraryModel…). Bundled to renderer/models.bundle.js (npm run build).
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
import * as HandlingKnowledge from './handling-knowledge.ts';
import * as LibraryModel from './library-model.ts';
import * as MagneticModel from './magnetic-model.ts';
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

Object.assign(globalThis, { BallastMapModel, BinderModel, CalcMapModel, ChangeSheetModel, ChassisModel, ChassisTestModel, CalculatorModel, CompareModel, DriverFeedbackModel, FeedbackChecks, FeedbackEngine, FeedbackRoutes, FitModel, HandlingKnowledge, LibraryModel, MagneticModel, ManualLapsModel, PaceWallModel, PerformanceModel, PredictionModel, RaceInsights, RaceModel, RunNotesModel, SetupSheet, TelemetryModel, TrackdayModel, UnitSystem, WorkshopModel, Theme });
