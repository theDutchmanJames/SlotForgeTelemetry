# Building SlotForge Telemetry

An offline desktop workbench for slotcar calculations, measured lap analysis, chassis and ballast planning, and optional setup guidance.

## Open the app

Every platform gets a **portable app** (runs without installing) and an **installer**:

| Platform | Portable app | Installer |
| --- | --- | --- |
| Windows x64 | `dist/SlotForgeTelemetry-<version>-Portable-x64.exe` | `dist/SlotForgeTelemetry-<version>-Setup-x64.exe` |
| macOS universal | `dist/mac/SlotForgeTelemetry-<version>-mac-universal.zip` | `dist/mac/SlotForgeTelemetry-<version>-mac-universal.dmg` (drag to Applications) |
| Linux x64/arm64 | `dist/linux/SlotForgeTelemetry-<version>-linux-<arch>.AppImage` | `dist/linux/SlotForgeTelemetry-<version>-linux-<arch>.deb` |

Neither needs Node.js. All builds are unsigned (macOS: ad-hoc signed). Portable and installed copies on the same computer share one saved-data folder (the **SlotForge Calculator** profile), so switching between them keeps your setups and laps. Uninstalling never deletes that data.

The Windows installer asks whether to install for the current user only or for everyone, lets you choose the folder, and adds Start menu and desktop shortcuts. Remove it through **Settings → Apps** (or **Add or remove programs**).

For development, run `npm ci` and `npm start` with Node.js 22.18 or newer, or use `Start SlotForge Telemetry.cmd`. After `npm run build` the page also works directly in a modern browser; browser and desktop storage are separate.

## Four pages

- **Telemetry:** edit a working draft and see live gearing, speed, rollout, power and power-to-weight. All calculation inputs are visible in the input column. The Setup inputs shortcuts jump to gearing, motor, tyres/clearance, weight/ballast, gear finder and lap speed. Analyze provides an Edit these inputs shortcut for each topic. Balance and clearance update live when their inputs are entered. Save setup updates its library entry; Save as copy creates a separate snapshot.
- **Analyze:** select a saved setup to explore motor curves, an operating-point slider, weight/ballast, tyre wear, gear candidates and lap calculations. Compare setups shows two saved snapshots with absolute/percentage differences and no graphs. Colours highlight the selected performance metrics; tradeoffs and incompatible rating conditions stay neutral.
- **Library:** search and sort saved setups, inspect details, edit in Telemetry, analyze, compare, rename, duplicate or delete. Delete has confirmation and undo. Import/export backs up the whole library.
- **Settings:** eight family presets and custom colours, plus explanations of every calculation with formulas, worked examples and assumptions. The header Light/Dark switch remembers a preferred preset for each mode.

The interface and drivetrain icons use Paddock's original SVG paths, bundled in `renderer/paddock-icons.ts`. Motor icons are blue, gearing amber, tyres violet and weight teal; the same category colours identify panels, results, analysis topics and calculation help. Light themes use darker variants for contrast. Comparison red/green remains reserved for performance differences. The earlier custom shaded artwork has been replaced.

## Saved data and compatibility

The draft autosaves independently from the library. Editing it never changes saved analysis until you explicitly save. Loading a library entry asks before replacing the draft. New setup, Load example and Open file also confirm before discarding unsaved work. Export file/Open file preserve the existing individual setup JSON format, normalizing numeric strings to display safely in native inputs. A legacy reference field remains round-trippable for compatibility; the new comparison view uses full library entries.

Library backups are validated completely before import; imports create copies. Limits are 500 entries, 4 MB and 2,000 characters per note. Invalid stored libraries are left untouched, and failed writes never report success. Export a backup before clearing app data or moving devices.

The existing storage keys and desktop profile directory, SlotForge Calculator, are retained. No Paddock database, account, server or network service is required.

## Calculation basis

`renderer/performance-model.ts` comes from Paddock commit `908916faf6572b0dd9a087fd6a813798081af0e7` (now in TypeScript, with stronger input checks). See SOURCE-NOTICES.txt for provenance.

Speed uses fitted outside tyre diameter. In rim mode, diameter = rim + twice radial tyre thickness. No-load speed is a theoretical ceiling, not a predicted lap speed.

Motor curves require Brushed DC, confirmed stall torque and matching RPM/torque test voltages. They use a linear ideal motor model. Voltage entries describe measurement conditions; they do not rescale RPM. Stall force applies at zero speed. Peak mechanical power is not a continuous rating.

Weight calculations use total mass or the sum of both axle readings. Acceleration uses curve force, an explicit efficiency assumption and mass; it excludes traction limits, rotational inertia and drag. Ballast placement uses wheelbase, a position between the axles and level axle scale readings to calculate static load shares and longitudinal centre of gravity; the guide must be clear and magnetic pull absent. Driven-gear clearance uses measured outside diameter and fitted/worn tyre diameter, with contact or protrusion represented separately from a clear gap. Estimated wheel force and power apply the assumed drivetrain efficiency at the saved motor operating point. Tyre wear reruns speed, rollout and force at a smaller diameter and estimates rear axle height change. Gear finder ranks up to 20 integer combinations by target rollout; real parts compatibility must be checked separately. Applying a candidate creates a draft change, requiring an explicit save.

Lap average uses measured lane distance and time. Scale speed is a simple size conversion, not full-size vehicle physics. Settings contains detailed formulas and examples for these calculations.

## Verification and packaging

`npm test` runs model tests; `npm run check` checks JavaScript syntax and types. `npm run test:ui` exercises all four pages in an isolated Electron profile under test-results, including saved-only analysis, comparisons, library lifecycle, backup/import, failed storage, theme preferences and narrow layouts. Screenshots are saved there.

Deeper checks, each optional:

- `npm run coverage`: the model tests with a map of the lines and branches they never run.
- `npm test` also runs two kinds of stress test. `tests/storage-sequences.test.cts` sends random sequences of actions (add, edit, delete, star, import, stale edits, a failing or briefly locked disk, reopening) through every store that saves, checking each step against a simple model. `tests/crash.test.cts` kills a separate process while it saves, backs up, restores or imports, then checks that everything reopens cleanly, nothing reported saved is lost and a restore is never left half done. The network tests cut Paddock's answer halfway.
- `npm run test:long`: the same with thousands of actions per store and 40 kills per kind (about 45 minutes).
- `npm run monkey`: clicks, types, picks and navigates at random in the real app for 10 minutes on a heavy example library (`-- --minutes 60` for an hour, `-- --real` for a copy of your own data, `-- --seed <n>` to repeat a run). Every console error, failed request, stray window or hang is written to `test-results/monkey-<time>/report.md` with the actions that led to it.

`npm run dist` builds both Windows packages: the portable executable and the Setup installer. `npm run pack` builds an unpacked application.

### Windows builder

Double-click `build-windows.cmd`, or run it from a terminal. It checks Node.js, installs locked dependencies, runs syntax checks and model tests, then builds the Portable and Setup executables into `dist/`. It fails unless both files are produced. `build-windows.cmd --quick` reuses installed dependencies and skips checks; use it only for revisions already checked. Set `NOPAUSE=1` to skip the closing pause. The builder never publishes anything.

### Linux and macOS builders

These follow [SlotForge Timing's local builder workflow](https://github.com/theDutchmanJames/SlotForgeTiming/blob/main/build-linux.sh). Run each builder on its own operating system with Node.js 22.18+ and npm installed. Initial builds need internet access. Normal builds use `npm ci` with the committed lockfile, then run syntax checks and model tests before packaging.

| Platform | Normal build | Quick build | Outputs |
| --- | --- | --- | --- |
| Linux | `bash build-linux.sh` | `bash build-linux-quick.sh` | AppImage and DEB in `dist/linux/`, for the host's x64 or arm64 architecture |
| macOS | `bash build-mac.command` | `bash build-mac-quick.command` | Universal DMG and ZIP in `dist/mac/`, containing Intel and Apple Silicon support |

Both accept `--install`, `--no-install`, `--uninstall`, and `--no-pause`. Without an install option, interactive builds ask whether to install; unattended builds only package. Quick mode reuses available dependencies and skips tests/checks, so use it only for revisions already checked. It may still download packaging tools.

For example: `bash build-linux.sh --no-install --no-pause`. On macOS, run `chmod +x build-mac*.command` once to enable double-clicking the builders in Finder. The `bash` commands work without changing executable permissions.

Linux installation copies the AppImage and icon under `${XDG_DATA_HOME:-$HOME/.local/share}/slotforge-telemetry` and adds an applications-menu entry. The shortcut uses AppImage extract-and-run so FUSE is not required; it keeps Chromium's sandbox enabled. Linux systems that restrict unprivileged user namespaces may require administrator configuration before Electron apps can run. The DEB can instead be installed with the distribution's package manager.

macOS installation uses `~/Applications/SlotForge Telemetry.app`. It replaces only copies previously installed by this builder, and refuses to update a running app. The universal app uses an ad-hoc signature; it is **not Developer ID signed or notarized**. These builders do not remove quarantine attributes or change Gatekeeper settings.

Uninstall removes the builder-installed program and its shortcut, keeping saved setups and settings in the existing **SlotForge Calculator** profile directory (`~/.config/SlotForge Calculator` on Linux, normally; `~/Library/Application Support/SlotForge Calculator` on macOS). It does not uninstall a DEB or an app dragged elsewhere from a DMG.

For packaging directly after `npm ci`, use `npm run dist:linux -- --publish never` or `npm run dist:mac -- --publish never` on the corresponding OS. The scripts never publish a release. Platform outputs have separate folders, and filenames identify architecture. Both use `assets/icon.png`; Windows continues to use `assets/icon.ico`. Package metadata points to the SlotForge Telemetry repository.

Windows is the tested runtime. The Linux/macOS builders have local syntax and mocked workflow checks; native packaging, installation and runtime verification remain to be performed on Linux and macOS.

The SlotForge Source-Available License is retained; see LICENSE.

Engineering references: [Pololu motor and gearing principles](https://www.pololu.com/docs/0J21/5.c), [OpenStax rolling motion](https://openstax.org/books/university-physics-volume-1/pages/11-1-rolling-motion), [OpenStax static equilibrium](https://openstax.org/books/university-physics-volume-1/pages/12-2-examples-of-static-equilibrium), [NIST conversion factors](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9), and [Maxon motor-model limitations](https://support.maxongroup.com/hc/en-us/articles/360013761160-Motor-data-and-simulation). Ballast balance and gear clearance are derived ideal geometry/static-equilibrium calculations, not measured handling predictions.

## TypeScript and the build

Telemetry is written in TypeScript (7.0), like Livery and Circuit. **Type checking** and **building** are separate steps:

- `npm run typecheck` (also part of `npm run check`) checks three projects: `tsconfig.json` for the main process (`src/`) and the calculation models, `tsconfig.pages.json` for the page (`renderer/`), and `tsconfig.tools.json` for the tests (`tests/**/*.cts`) and scripts (`scripts/*.cts`). All three use TypeScript's full strict mode (`"strict": true`) and the same extra checks as Livery: `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals` and `noUnusedParameters`. A value that may be missing has to be checked before use, every value has a known type, a caught error says what it is expected to be, and nothing is declared without being used. Data that is untrusted on purpose (JSON read from disk, a fixture a test breaks, values a test feeds in to prove they are rejected) is typed `any` explicitly, never implicitly.
- **Tests and scripts are `.cts`** (CommonJS TypeScript). Node and Electron run them directly. Each `require` says what it loads, as in Livery: `const fs: typeof import('node:fs') = require('node:fs')`. A `.cts` helper that other files load (`tests/support/*.cts`) describes its `module.exports` with an `export type Exports = {…}`, because TypeScript does not read `module.exports` in a TypeScript file.
- `npm run build` (esbuild, about 0.1 s) writes what Electron runs: `build/main.cjs` and `build/preload.cjs`, and `renderer/app.bundle.js`, the only script `renderer/index.html` loads. `npm run build:watch` rebuilds on every change. `npm start`, `pack`, `dist*`, `perf`, `monkey`, `screenshots` and every desktop suite build first. `build/` and `renderer/*.bundle.js` are not committed.
- **Tests need no build:** Node (22.18 or newer) runs the `.ts` files directly by removing their types, so `node --test` and the desktop suites load `src/*.ts` and `renderer/*.ts` one file at a time. This is why the code uses only TypeScript that can be removed without changing the JavaScript: no enums, namespaces or parameter properties, and class properties are written `declare x: T`, so that removing the types leaves the class exactly as it was.

**Layout.** Every module imports what it uses (`import … from './x.ts'`). The page entry `renderer/main.ts` imports the page parts in their original order and then calls `startApp()` in `renderer/app.ts`, which wires up the page in the order it always has. It also puts each part's exports on the page's globals (`state`, `navigate`, `LibraryModel`…), which the desktop suites and the browser console use. `build/` sits next to `renderer/`, so `build/../renderer/index.html` is the page the main process loads and checks IPC senders against; modules find it through `import.meta.dirname`, which the bundle maps to `__dirname`.

**The update check and update window** are the same files as in Circuit: `src/update-check.cts` and `renderer/update-ui.ts` are Circuit's `desktop/update-check.cts` and `app/update-ui.ts` (only the update window's type import names `../src/`). Keep them in step with Circuit when either changes. The update check is CommonJS: `src/update-ipc.ts` imports it as the default (its `module.exports`) typed as its `UpdateCheckModule`, and `scripts/build.cts` removes its types before bundling, because esbuild would otherwise read its `export type` lines as ES module syntax.

**What stays JavaScript, and why.** The three files in `integration/paddock-telemetry-v1/` are a record of Paddock's side of the old export contract: they load files that only exist in Paddock and are not run here. `build/*.cjs` and `renderer/app.bundle.js` are build output.

**Types in `types/`:** `pages.d.ts` (the preload bridge on `window`, and page elements found by a selector or `closest()` typed as HTML elements), `models.d.ts` (the form field description the models share) and `app-errors.d.ts` (the extra facts an error can carry, such as `apiCode`, `rediscover`, `partial`). Each page module's lookup helper (`q`, `$`, `byId`) is typed as always finding its element, because it is only used for the page's own markup; a direct `document.querySelector` that relies on the markup says `// page markup`.

**Test hooks.** ES modules cannot have their exports replaced from outside, so the two tests that needed that use explicit hooks: a restore writes through `io.writeTemp` in `src/data-files.ts`, and `registerPaddock(profile, {scan})` takes the network scan (the random-click run passes one that finds nothing).

## GitHub package builds

Run `npm run check`, `npm test`, `npm run test:ui` and `npm run test:shell` for local validation. Desktop tests use profiles under `test-results`, separate from the user's app data. Each test removes its own profile when it ends, also when it fails (`tests/tidy.cts`); its pictures stay. Unix builder tests use Bash on Linux/macOS; on Windows, set `SLOTFORGE_TEST_BASH` to a Bash executable and add its companion utility directory to PATH. These shell tests simulate packaging commands, not native installation or runtime behavior.

Run **Actions → Build release packages → Run workflow** on the intended main-branch commit. Native Windows, Linux x64 and macOS runners install locked dependencies, run checks and produce workflow artifacts. Windows also runs isolated desktop and main-process checks. After all builds succeed, a separate job prepares a draft release with five app packages and SHA-256 checksums. Verify its commit, assets and checksums before publishing. The Mac app is ad-hoc signed, not Developer ID signed or notarized.

## App icon

The canonical Gear & dial artwork is assets/icon.svg, also used by the app header and favicon. After editing it, run npm run icons to regenerate the 1024 px PNG and the Windows ICO containing 16–256 px sizes. Commit all three assets together.
