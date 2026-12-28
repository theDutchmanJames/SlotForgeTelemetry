# Changelog

## 0.18.1 — 28 December 2026 · Saving where you saved last

- **Save and export windows start in the folder you used last**, also after a restart: setup files, setup sheets, comparison reports, laps, race results and backups. If that folder is gone, they start in Downloads.

## 0.18.0 — 24 December 2026 · Your motors, and laps straight from Timing

- **Your motors.** Keep the motors you own in the Garage and pick one on the Bench. **What if I fit another motor?** shows for each pinion what happens to top speed and pull, and marks the pinion that keeps your speed, the one that keeps your pull, and the one in between. Nothing changes until you put it on the Bench.
- **Fill in from Paddock.** For a Paddock car, the Bench shows its motor, gears, rear tyre and weight next to what you have, and you choose what to take over. A new setup for a Paddock car starts with those values. Values Telemetry cannot read as a plain number are named, not guessed.
- **Laps from Timing on Track.** Today's runs from SlotForge Timing can be used for the next run instead of typing the laps. The run keeps the setup on the Bench, and its laps count once.
- **What worked here** on the Laps page adds up your changes per car and track, such as "Pinion 11 instead of 9: quicker in 3 of 4 tries". Only runs where one thing changed count.
- **Rear tyre reminder** on Track: the laps since the tyres were measured, and when to measure them again.
- **Linux:** the app icon now comes in every standard size. With only the large one, many desktops showed no icon.
- **Fixed:** a size written as 20.0 in one run and 20 in the next showed as a change on the Laps page.

## 0.17.0 — 20 December 2026 · Help on every page, races from the shared library

### Help & Guides, and help on every page

The same Help as in SlotForge Anvil and Frame.

- **? Help** beside the name of every page, or **F1**, opens a drawer at the right with the guide for that page: what it is for in plain words, what to do, and related guides. On the Bench, F1 explains the row you are typing in. While it is open it follows you to the next row or page, and the page makes room for it when the window is wide enough. F1 again, or Esc, closes it.
- **Help & Guides**, the **?** in the top bar: your first setup in five steps that tick themselves off, 30 guides grouped by place, and search.
- Guides lead to the page they are about, and to the formula in **Settings → Calculations explained**, which stays as it was.
- **Fixed:** with no laps yet, the Logbook kept the heading "Full lap analysis" or "Compare two runs" after you came back from those pages.

### Races straight from the shared library

- **Settings → Connect to Paddock → Read the shared library** reads every race from the library that SlotForge Timing and Paddock share on this computer. Neither app has to be running. Telemetry reads it through the same engine Timing ships, only reads, and never creates or changes the library.
- The races go into the same saved collection as **Paddock on this computer**, so a race is never listed twice, and they stay available offline. Telemetry remembers the choice, reads the library again at start, and checks for new races when you come back to the app.
- Paddock cars and their photos still come from **Paddock on this computer**.
- Telemetry ships shared library **1.2.1**, the version Timing and Paddock (v1.10.4) ship. It reads only the races **SlotForge Timing** recorded, as Timing does: SlotForge Grid's digital races, where the lane number is the car's slot, stay out of the Logbook and the lane records.
- **Fixed:** a race from Timing's history without a recorded car configuration made the race details fail to show; they now say "No configuration was recorded for this race".

## 0.16.0 — 7 December 2026 · One car, three places

### One car, three places

Telemetry is now built around the car you are working on, in the same SlotForge look.

- **The header** shows the car of the setup on the Bench. Click it to switch to another car (its latest saved setup opens, after asking, or a new setup starts) or to open the Garage with every car and setup. Next to it: **Bench**, **Track**, **Logbook** and **Driver Feedback**, the status lights, light or dark, and a **Settings** cog. Old links and bookmarks still open the right place.
- **Bench** (the workbench): top speed and pull out of a corner at the top, each with what changed against the saved setup, the plain verdict of the change, where the gearing sits between faster on the straight and stronger out of corners, and quick − / + for pinion, gear, rear tyre and weight. Every input and result stays below.
- **Track** (Track day): the day's runs stand on one lane of slot track, and each run has **How did it feel?**, which opens Driver Feedback for that run ("How did run 2 feel?").
- **Driver Feedback** stays a place of its own in the menu: start from the problem and work through the steps.
- **Logbook**: **Laps** (the Pace Wall, its heading now says what the car gained, for example "0.358 s a lap quicker since 18 Sep", and it follows the car on the Bench) and **Setups** (a saved setup in depth, and comparing setups), with one row of tabs.
- **Garage** (the Library): a card per car with its setups, best lap and last run, and **Open on the Bench**; the setup list and Cars & tracks below are unchanged.
- Texts that sent you to an old page now name the new place.

## 0.15.1 — 1 December 2026 · TypeScript, fixes and a safer start from source

### TypeScript 7, full strict mode, and the tests in TypeScript too

Nothing changes in how Telemetry looks or works.

- **TypeScript 7.0.2**, like Livery and Circuit.
- **Full strict mode** in every type-check project, plus Livery's extra checks (no unused names, every path returns, no switch case running on into the next). They found nothing that was wrong; a caught error now says what it is expected to be, and nine unused names went.
- **The tests and scripts are TypeScript** (`.cts`), checked by a third project, `tsconfig.tools.json`, with the same strict rules. Node and Electron run them directly. With the types removed, every test and script does what it did before.
- **The update check and update window are TypeScript too:** Telemetry now uses Circuit's TypeScript copies, which do the same, with one extra check: without a known repository, *Download* and *Show the release* say so instead of building a broken address (Telemetry always has one).
- **Still JavaScript:** only the record of Paddock's old export code in `integration/`, which is not run here.

### Fixes: things done while Telemetry is still busy

- **Forget while Telemetry looks for the last-used Paddock:** the lookup takes a few seconds; pressing **Forget** during it made the lookup fail silently, so the Paddocks it found were never listed. Now they are listed, and the forgotten one is not filled in.
- **Disconnect while Telemetry looks for a restarted Paddock on this computer:** the import stopped with a technical error, or could quietly bring the closed connection back. It now stops with "Import cancelled." and stays disconnected.
- **An action on a setup that was deleted meanwhile** (load it, use its gearing, edit its inputs, save a copy): Telemetry already said the setup no longer exists, but could then throw an error or change the Library action that was open before. Now it only shows the message.

### Fixes found while adding the types

- **Driver Feedback:** when the left/right tyre difference is not known, it no longer counts as "within the measurement bounds". Two old suggestions that could never appear (the route already gives them) are removed.
- **Race analysis:** a stint without a recorded start or end time from Paddock history now shows "—" instead of "0:00".
- **Paddock history import:** heat start and end times are now checked like stint times; a bundle with broken heat times is refused instead of passed on.
- **Track day and Setups:** two calculations that only worked by luck now check for missing values directly (the gain over the first run, and a change sheet with nothing to compare). Nothing changes on screen.

### Starting from source after the build step

- **Start SlotForge Telemetry** and the quick builds (`build-windows.cmd --quick`, `build-linux-quick.sh`, `build-mac-quick.command`) now also reinstall when esbuild is missing. Before, a folder that had run 0.15.0 or older from source still had Electron but no esbuild, so after an update it skipped the install and could not start or build.

### Telemetry is now TypeScript

Nothing changes in how Telemetry looks or works; this is about how it is built and checked.

- **Every file is TypeScript** (`src/*.ts`, `renderer/*.ts`), except the update check and update window, which stay identical to the copies in Circuit and Timing. Each file imports what it uses, instead of 64 page scripts sharing one scope.
- **A build step:** `npm run build` (esbuild) writes the main process, the preload and one page bundle in about 0.1 s; `npm run build:watch` keeps them up to date. Start, packaging, the desktop tests, perf and the random-click run build first. Tests need no build: Node 22.18 or newer runs the `.ts` files directly, so development now needs Node.js 22.18+ (the apps themselves need no Node.js).
- **Type checks everywhere** (`npm run typecheck`, part of `npm run check` and every GitHub build), with null checks on: a value that may be missing has to be checked before it is used. About 800 places were looked at; none was a bug.
- **Every value has a type** (`noImplicitAny`): about 2,250 parameters and variables that had no type now say what they are, and the old JSDoc type comments are gone. With the types removed the code is unchanged.
- **How it was checked**, after each step: all 292 unit tests and 24 desktop suites; the old and new models gave identical results in about 3.3 million calls on random setups; the rendered page (start-up, nine pages, a loaded setup) is identical to before; with the types removed the code matches the old code except for the intended changes; every text is unchanged; a 10-minute random-click run; the packaged app opens, saves and backs up; speed unchanged.
- During the move, the checks caught three statements that a type comment had accidentally turned into part of the comment; they were restored before anything was committed.

## 0.15.0 — 22 November 2026 · Laps, Setups and the new look

### Stress tests, and what they found

New tests run thousands of random actions through every store that saves, kill Telemetry in the middle of saves, backups, restores and imports, cut the network halfway through an import, and click through the whole app at random (`npm run test:long`, `npm run monkey`, `npm run coverage`). What they found is fixed:

- A restore that was stopped during its last step (Telemetry killed, power lost, a file held by Windows) could leave a mix of old and restored files. A restore now keeps a short journal, and the next start finishes it.
- If the connection to Paddock on this computer dropped while a race was downloading, that race was left out and the import was saved without it. An interrupted import now changes nothing and says the connection was interrupted.
- Leftovers of cut-off saves are cleared at start. Every store (garage, laps, races, the Paddock you used last) now saves the same safe way, and tries again when Windows briefly holds a file.
- The Library held about 300 setups, not 500: each setup took 6.6 KB in a 2 MB file. It is stored compactly now, with room for 4 MB, so 500 setups with notes fit.
- Reading and saving a large library is much quicker: setups already checked are not checked again (500 setups: 410 ms → 65 ms to read).
- The source links under Driver Feedback advice did nothing when clicked. They open in your browser.
- "Save session & analyze" in Add lap data did nothing, without a word, when a setup value in the closed "Setup and notes" section was not accepted (a pinion of 9.5, say). That section now opens and shows the problem; the same holds in every form.

### Fixes and speed (full review)

**Your data**
- A backup made while one data file was unreadable could never be restored, and after ten automatic backups no backup could be. Such a file is now restored as it was, and everything else comes back.
- A restore now writes every file first and swaps them in only when all are written: a full disk changes nothing. If the swap stops part-way, the message names the safety backup, and Telemetry restarts so no old data is written back over the restored files.
- Saves wait briefly and try again when Windows (antivirus, the search indexer) holds a file for a moment, instead of failing.
- The portable Windows build restarts itself after a restore.
- The garage is only archived and emptied when it really could not be read.
- The one-time move of setups from browser storage into files no longer runs on every start, which could bring an old active setup or library back after it was removed.
- A note on a run that cannot be saved is no longer shown as if it were.

**Pages**
- Library: a setup whose gearing was driven, but without a record-eligible lap, no longer breaks the whole Library page.
- Setups: going back to one setup forgets the earlier comparison, so ticking a setup starts a new one.
- Setups: when only the ratio and rollout move, the verdict names them instead of saying nothing moved.
- Track day: typing in "Paste a list instead" keeps the list open and the cursor in it.
- Track day: the steppers move the weight by 1 g and the tyre by 0.1 mm in any units (in imperial they jumped by an ounce or a tenth of an inch).
- Track day: a suggestion from Driver Feedback fills the run note only when nothing is typed there yet, and starts its test without the previous outcome.
- Laps and Track day: changes and the "Raced with" values show in your units.
- Calculation Map: values stay in metric, like the formulas, instead of mixing units in one sum. Keyboard focus stays on the box you chose.
- Laps: searching by date finds runs by the date shown (local), not the UTC date.

**Speed**
- Typing in the run search no longer redraws the Laps wall on every key, and the wall only redraws while it is on screen.
- The Library works out each setup's figures once and looks up the best lap per gearing from one index, instead of scanning every run for every setup.
- Run dates are formatted once and reused.
- With hundreds of setups and races, run search went from about 30 ms to about 20 ms per keystroke.

### Calculations explained: the Calculation Map (rework)

- **How your numbers are made, as a map:** your inputs (pinion, driven gear, motor RPM, stall torque, rear tyre, weight) on the left, what they make in between (gear ratio, axle RPM, circumference, peak power), and the results on the right (no-load speed, rollout, pull at the wheels, power-to-weight), each with the value from your workbench.
- **Click a box** (or use the keyboard): the path to it lights up, and below the map its formula shows **with your numbers** ("circumference 62.83 mm, gear ratio 2.7:1 → 23.27 mm/rev"), what uses it, and where theory ends. *Full explanation* opens its topic; *Change it on the workbench* jumps to the input.
- **A ? next to the numbers** on the workbench and in Setups opens the map at that number.
- **Every explanation, grouped:** the cloud of 29 topic chips becomes four groups (Gearing & speed, Motor & power, Weight, tyres & magnets, Testing & advice) with a search that also looks inside the formulas. Each topic's formula, worked example and limits are unchanged.

### Connect to Paddock: the Status Card (rework)

- **One card says where you stand:** a light, "Connected to Home collection" (or Not connected, or Paddock needs attention) in big type, and the one action you need now: *Connect*, *Refresh now* and *Disconnect*, or *Fix it*.
- **What you have from Paddock** on the same card: races, cars, photos and the last import.
- **Where is Paddock?** *This computer* (one button, no password) or *Another computer*, which is now three short steps in a row: turn on Dealership Mode in Paddock, find it here (or type the address), enter the password.
- **Import history:** the last eight imports, with what came in and anything left out (kept on this device).
- The connection itself is unchanged: read-only, the password only in memory, and a failed import never touches what you already have.

### The workbench: Paired Rows (rework)

- **One row per topic below the setup bar:** what you enter on the left, what it does on the right. Gearing sits beside its speed, rollout and power figures; Motor beside the drivetrain picture; Rear tyres beside clearance and wear; Weight & ballast (with chassis geometry) beside balance and the ballast planner; and so on for magnets, gear finder, lap speed and testing.
- **A row opens and closes as one.** Closed, it still shows a summary of both sides. The separate *Live results* list with its Pin buttons is gone.
- **Since saved:** once the workbench is linked to a saved setup, each row shows what its change did, such as "No-load speed 30.02 km/h +3.00", green when better and red when worse. A row with a change gets a coloured edge.
- **What next, with your own data**, replaces the two advert cards: compare with what you saved (with a plain verdict and *Open in Setups*, which compares the saved setup with the workbench now), take it to Track day, or open Driver Feedback.
- The view tabs (Quick setup, Measure the car, Plan & test, Everything) decide which rows show, as before. Nothing is calculated differently.

### Driver Feedback: Symptom Cards (rework)

- **Your car is one page that grows as you answer**, instead of a five-step wizard with a side list:
  1. **What does the car do?** Ten picture cards: tipping, rear sliding, sudden catching, guide escape, hopping, lack of power, braking, gets worse, inconsistent, and not sure.
  2. **Tell us a bit more:** each follow-up question is a row of answer buttons, with *Skip this question*. Your answers show as chips you can click to change.
  3. **Check these first:** the six checks as a to-do list with *Looks OK*, *Problem found* or *Not checked*.
  4. **Try one thing, then drive:** the best three suggestions as cards, each with why, *Use for my test* and the new **Try on Track day**, which makes it this investigation's test and the note of your next Track day run.
- *Your setup*, *Look deeper* and *Try & learn* are tabs above the page, unchanged inside. The advice engine, its questions, checks and research are unchanged.
- The explaining boxes at the top are gone; the setup the advice is for is named next to *Start over*.

### Track day: the Pit Board (remake)

- **One session:** car, track, lane and driver in one bar, picked from your garage (or typed). A garage track shows its lanes as buttons with their lengths.
- **Every run of the day is a column:** what changed, the typical lap in big figures, best lap, spread, its laps as small bars, and the verdict against the run before ("▲ 0.114 s quicker than run 1"). The quickest run is marked. Before the first run of the day, your last run on this car, track and lane shows as "Last time".
- **The next run is the last column:**
  - **Steppers** for pinion, gear, weight and rear tyre change the workbench setup directly.
  - **The change is read from the setup** ("pinion 9 → 10"), with an optional note for anything else. No more typing what you changed.
  - **Lap boxes:** type one lap per box, Enter for the next; paste a list into any box, or use "Paste a list instead".
  - The verdict against the last run appears while you type.
- **Keep this change:** when the quickest run of the day had a different setup than the workbench now, one button puts its pinion, gear, weight or tyre back on the workbench.
- Runs are still saved as Track day runs and appear on the Laps wall with their change marked.

### Library: every setup in one binder (remake)

- **One list of all your setups, in a section per car.** Each row shows gearing, tyre, weight, top speed and the **best lap driven with that gearing** (from your runs of that car with the same pinion and gear). Cars without setups show with a *New setup* button; setups without a car have their own section.
- **Favourites:** star a setup. Filters: *All*, *Favourites*, *Driven*, *Not driven yet*, next to search and sort.
- **Tick several setups** for one action bar: *Compare* (two or three, on the Setups page), *Export files* (one setup file each) and *Delete* (one confirmation, with Undo).
- **The selected setup is a spec card:** gearing, ratio, top speed, weight, power-to-weight and rear tyre, where it was driven, notes, and *Open on the workbench*, *Compare with…*, *Setup sheet*, *Rename*, *Duplicate*, *Export file* and *Delete*.
- **Cars & tracks** sit below the setups on the same page: cars as a list beside the selected car, tracks under them. The side list is gone; *Library → Garage* links scroll to Cars & tracks.
- A favourite is stored with the setup in the library file. Older Telemetry versions open the file and ignore the star.

### Setups: what does this change do? (remake)

Analyze is now **Setups**, built around one question: what does a change do?

- **Your setups by car** in a list beside the page. Click one to read its results, with the topics (Performance, Gear finder, Weight & ballast…) right under the list.
- **Tick one or two more** to compare, up to three at once. **The workbench now** can be one of them, so you can see what a change does before you save it. Click another setup's name to make it the base.
- **The Change Sheet** replaces the 20-row comparison table:
  - **In short:** a plain verdict per setup, such as "quicker on the straight (+11.1% no-load speed) and pulls less out of a corner", "8 g lighter" or "more power for its weight".
  - **What you changed:** the inputs that differ, named as on the workbench, in your units.
  - **What it does:** only the results that moved, each with a bar: green when better for that result, red when worse, grey for results that depend on the track (ratio, rollout, weight).
  - **New result: pull per kg**, how hard the car accelerates its own weight.
  - Results that did not change, need a value in each setup, or were measured on a different basis (another motor test voltage, other magnetic conditions) fold away into one line each, instead of rows of "Unavailable". The same-basis rules are unchanged.
- With one saved setup, Compare uses the workbench now as the second.

### Laps: every run on one wall (remake)

Your laps used to be spread over six pages: Track day, Analyze › Laps, Compare runs, Progress, Records and Library › Race results. They now have one page, **Laps**, in the top bar between Track day and Analyze. Every run of a car on the same track and lane lands on one wall, whether it came from Paddock, Track day or was typed in.

- **Pick the car, then the track and lane.** Cars are tiles, newest first; the tracks and lanes it ran on are chips with their number of runs.
- **A scoreboard:** the record (and the run it was set in), the pace now (typical lap of the last three runs), how much you gained since the first run, and how consistent the last run was.
- **The wall:** one row per run, newest on top, one square per lap, coloured from green (at the record) to red (6% slower). The record lap is purple, the best lap of each run is outlined, excluded and pit laps are hatched in their place. Switch the colours to compare each lap with its own run's typical lap instead. Twelve runs show at first, the rest one click away; a long run shows its first 40 laps.
- **What changed** is marked between runs (for example *pinion 9 → 10*), read from the gearing, motor, tyres and weight each run was driven with.
- **What moved the pace:** every setup change on that track and lane with the typical lap before and after it.
- **The selected run** opens beside the wall: its laps as a small chart, stints, the comparison with the run before, what it was raced with, and its actions: *Compare with the run before*, *Full lap analysis*, and for runs you typed in or logged on Track day, *Edit laps* and *Delete*.
- **New: a note and a kind on every run** (Practice, Test, Club night, Qualifying, Race, Endurance), also on races imported from Paddock. They are saved apart from the laps, so imported races stay exactly as imported, and they are part of every backup.
- The full lap analysis and the comparison of two runs are unchanged, now under Laps with *Back to the wall*. Records, Progress and Library › Race results are replaced by the wall; old links land on the Laps page.
- *More* holds Connect to Paddock, Export imported races, and the backup and restore of typed-in laps.

### SlotForge look, first step

Telemetry starts to follow the new shared SlotForge look of Timing and Paddock (`SlotForgeRestyle.md`). This step changes the foundations; the page layouts follow page by page.

- **Titles** of pages, panels and windows are in Barlow Condensed: bold, italic and in capitals. **Results and figures** such as ratios, speeds, power and the gear chart are in Roboto Mono, with their units in the normal type. Both fonts are bundled (SIL Open Font License).
- **One flat button family:** the main action of a screen is filled in the accent, normal actions are flat grey, occasional tools are outlined, and Delete and Remove are red text. Small buttons are 28 px high, the others 32 px.
- **One blue focus ring** for keyboard use everywhere.
- The accent is kept for the main action, the selected thing and focus: a highlighted figure is no longer red.
- Thin scroll bars and file buttons in the theme's colours.

### Settings in the new look

- **A side list** groups the sections into *Workbench* (Appearance, Units, Calculations explained) and *Data and connections* (Connect to Paddock, Backups, Updates). Under each name a short line shows its state, such as the theme, "Metric", "Not connected", the last backup or the version.
- **Units** is a section of its own. Each value is a small segmented choice (km/h · mph, g · oz…) instead of a drop-down list.
- **Every section is one calm sheet:** a head that says what it is for, then groups of slim rows with the name and one line on the left and the control on the right.
  - Backups puts *Back up now*, the backup folder, the extra copy and *Save* / *Restore* in their own rows.
  - Updates shows the version facts as rows, the newest version as a small status pill, and automatic checks as a switch.
  - Connect to Paddock separates *this computer* from *another computer*, with the address and password as rows.
- On a narrow window the side list becomes a row of buttons on top.

### Analyze in the new look

- **A side list** beside the page holds the modes: *Setups* (Analysis, Compare) and *Track laps* (Laps, Compare, Progress, Records). The topics of Analysis sit right under it in their three groups, so the page itself starts with the setup and its results.
- Topics with nothing saved for the setup are shown in a lighter grey and still open.
- **Calmer cards and charts:** result cards, charts, lap summaries and side panels have plain borders. Colour stays on the small icon tiles and the open item's icon.
- On a narrow window the side list becomes rows of buttons above the page.

### Library in the new look

- **A side list** holds Saved setups, Race results and Garage, each with a short line such as "2 saved setups", "5 imported races" or "3 cars · 1 track".
- **One toolbar above your setups:** *Open workbench* first, then *Import library* and *Export library*, with search (with a magnifier) and sort on the right.
- **Garage cards:** each car shows its photo edge to edge, or a car icon when there is none, with the name in capitals, maker and class, setups and runs, and where it comes from. *Add car* is the main button of the Garage.
- The selected setup's buttons are plain: no more coloured edges on Analyze and Compare.

### Workbench in the new look

- **The setup bar:** the setup name is large, in the title type, in a field with a pencil, so it is clear you can type in it. The car sits under it with a *Manage cars* link to the Garage. The saved state is a small tag in the top corner: a yellow dot for a draft or unsaved changes, a green tick once it is saved in the library. Underneath, one row holds every tool: New setup, *Load example* (no longer a small floating link), Open file, Export file and Setup sheet on the left, *Save as copy* and *Save setup* on the right.
- **Quick setup / Measure the car / Plan & test / Everything** is now a row of tabs above both inputs and results. Each tab says what it shows, such as "Gear chart, lap speed, track tests", and the open one is underlined in the accent colour.
- **The gear chart always shows your current gearing**, even when it is outside the Gear finder ranges: the chart widens to include it and says so. The current cell has a clear outline and a dot, and its pinion and gear are marked at the edges of the chart.
- **Input and result folders** are plain boxes with their name in the title type and a chevron. An open folder gets a thin accent line on its left and shows its icon in colour; closed folders are grey. Pinned result groups show a grey Pin.

### Track day in the new look

- **A short note under the title** explains the page: change one thing, drive, enter your laps. Each run is compared with the one before it, and saved runs also appear in Analyze.
- **Current setup** is a list of rows, with the name on the left and the value on the right in the numbers type, so long values such as the rollout stay on one line.
- **Compare with last run** and **Today's runs** are quiet tables: small grey column names, thin lines and times in the numbers type. Each change shows as a small green (faster) or red (slower) chip.
- *Save run* is a normal-height button, and lap times are typed in the numbers type.

### Driver Feedback in the new look

- **A short note under the title** says what the page does, that measurements are optional, and that your answers are saved with the setup on the workbench.
- **The five steps** are a side list like Settings and the Library. The open step is lifted in grey, with its number in Driver Feedback's green.
- **One accent:** the main buttons (*Show my first checks*, *Use my setup*…) use the theme's accent like every other page, instead of green. Green stays on icons and the open step.
- Optional sections open from plain names with a small arrow instead of blue links. *Next useful question* and *How does your car behave?* (on the workbench) are quiet boxes with a thin accent line.
- In the top menu, Driver Feedback is marked like the other pages when it is open.

### The top bar in the new look

- **One slim bar:** the six pages sit in three groups on a dark track: Telemetry and Track day, Analyze and Driver Feedback, Library and Settings. The open page is lifted in grey with its icon in the accent colour.
- **Status lights on the right:** the Paddock connection and the save state are a small pill next to Light / Dark, so the separate grey line under the menu is gone. In narrower windows the words go first (hover the light to read them), then the page names; the icons always stay.
- The grey line under the menu is gone; the version number stays in the footer.

### New versions, the same way as every SlotForge app

- **Once at start:** Telemetry looks for a new version about five seconds after it opens, and not again until the next start. When nothing is new, nothing happens.
- **A window shows a new version:** its number, a few lines on what is new, your copy (for example *Windows · installer*), the release date and the file for your copy with its size. It replaces the small notice in the top bar.
- **Download** saves that file in your Downloads folder, shows its progress (with *Cancel*), checks that it is complete and matches the release, then offers *Show in folder* and one line on how to install it. Telemetry never runs or installs anything by itself.
- **Skip this version** keeps the window away until an even newer version is out. Closing the window only hides it until the next start.
- **Settings → Updates** shows this version, the newest version, when Telemetry last looked, a switch for the check at start, *Check now* (which always shows the window when there is something newer, even a skipped version) and a button to open the window again.
- The Windows downloads are now called `SlotForgeTelemetry-X.Y.Z-Setup-x64.exe` and `…-Portable-x64.exe`, like the other SlotForge apps.

### Finishing touches

- **Every table** has the same quiet look: small grey capitals over the columns, thin lines between rows and a light highlight on hover. The selected setup in the Library is lifted in grey. The gear chart keeps its own grid.
- **Calculations explained** reads more calmly: the topics are small grey chips, with the open topic lifted and its icon in colour. Formulas, examples and limits sit in plain boxes.
- The last coloured edges are gone. *A useful starting point*, *Ready to look deeper?*, chassis snapshots and the ballast planner are quiet boxes, some with a thin accent line.

## 0.14.0 — 17 November 2026 · Track day, Garage and backups

### Faster with a full library

Measured with 200 setups, 300 imported races, 300 lap sessions and 40 cars:

- **Start-up:** the page is ready in about half the time (1.2 s → 0.5 s), and the window opens while stored races and laps are still being checked.
- **Searching races** reacts about five times faster (≈ 240 ms → 45 ms per keystroke). Dates and numbers now reuse one formatter instead of building a new one for every row and figure.
- **Changing pages:** Analyze, Library and Driver Feedback open in about 20–40 ms instead of 100–140 ms. The saved library is only checked again when it has changed, and a page opened by a button is no longer drawn twice.
- **Typing on the workbench** costs about 5 ms per key instead of 20 ms. Driver Feedback recalculates when you open it rather than on every key, and the draft is saved shortly after you stop typing instead of on every keystroke. It is still saved straight away when Telemetry closes, reloads or loses focus, and before a backup is made. Typing while a restore is being confirmed can never overwrite the restored data.
- **`npm run perf`:** measures start-up, page changes, typing and storage calls in a throwaway profile with a heavy example library (`--empty` for a first start, `--json <file>` to keep the numbers).

### New version notice

- **Telemetry tells you when a new version is out,** the same way Paddock does. Installed and portable copies ask GitHub for the newest published release about 15 seconds after start-up, then at most twice a day (every 3 hours after a failed check).
  - A notice in the top bar offers **Download**, which opens the release page in your browser, and **Not now**, which hides it until an even newer version appears.
  - Telemetry never downloads or installs anything itself. Only the version number is requested; the page it opens is built from this app's own repository and the checked version number.
  - Drafts and pre-releases are ignored, and a new release waits an hour so every download is attached first.
- **Settings → Updates:** this version, the newest version, when it last checked, **Check now**, and a switch to turn automatic checks off. Development copies only check on Check now.

### README pictures

- **New pictures of the app:** the README now shows the current version, including Track day and the garage.
- **`npm run screenshots`:** remakes every README picture from the real app, in a temporary profile filled with example setups, cars and laps only.

### Backups and file storage

- **Automatic backups of everything:** one backup file holds all Telemetry data (saved setups, workbench draft, manual and Track day laps, garage, imported races and the Paddock car catalogue).
  - A backup is made when data changed: shortly after start-up, every 12 hours while open, and when quitting. The newest 10 are kept.
  - Optionally, each one is also copied to a folder of your choice, such as a USB stick or a cloud-synced folder.
- **Settings → Backups:** Back up now, Save a backup as…, Restore from a file…, Open backup folder, and a list of recent backups to restore. Before anything is replaced, every file in a backup is checked against its fingerprint and its own validator, and the current data is saved as a "before a restore" backup. Telemetry restarts afterwards.
- **Setups are plain files now:** the setup library, active setup and workbench draft live in Telemetry's profile folder next to the other data, written atomically. On first start they are copied from window storage, including unreadable data so recovery can still offer it, and the old copy is left in place as a safety net. Library rules, recovery and file formats are unchanged.

### Garage

- **Garage (Library → Garage):** cars and tracks in one place.
  - **Paddock cars** come in with each import from Paddock on this computer: name, maker, class, availability, current technical configuration and photo. They are read-only; edit them in Paddock. The catalogue is incremental, following Paddock's car change feed, and photos are verified against their SHA-256 fingerprint before use.
  - **Telemetry cars** can be added for cars that are not in Paddock.
  - **Tracks** store their lanes and lane lengths.
  - A car's detail shows its setups, best eligible lap per track and lane (imported races by Paddock car identity, manual and Track day runs by car name), and buttons to start a new setup or a Track day with it.
- **Setups name their car:** a **Car** choice next to the setup name, saved with the setup and its exported file. Older files have none, and older Telemetry versions ignore it.
- **Track day uses the garage:** car and track names are suggested, the workbench setup's car is preselected, and a garage track supplies the lane length that is saved with each run.

### Track day

- **Track day:** a new page for the change → drive → enter laps → compare loop at the track.
  - Set the car, track, lane and driver once; they are remembered on this device.
  - See the current workbench setup in large figures, note what you changed and type or paste lap times, with a live best, typical and spread preview.
  - **Compare with last run** shows a plain verdict ("typical pace faster by 0.250 s") with a better/worse table and the setup differences, even before you save.
  - Saved runs are ordinary manual lap sessions, with the gearing, tyre, weight and RPM snapshot attached, so Lap analysis, Progress, Compare runs and Records include them. **Today's runs** lists them with their change notes.

### Simpler workbench and Analyze

- **Simpler workbench:** a level switch above the inputs.
  - **Quick setup** (default) shows only gearing, motor, rear tyres and weight, with their results.
  - **Measure the car** adds tyre wear and clearance, axle loads, chassis geometry and magnetic downforce.
  - **Plan & test** holds the Gear finder, lap speed and Testing & planning.
  - **Everything** shows the full page as before.

  Hidden folders keep their values, and calculations always use every input. Jumping to an input from help, Analyze or Driver Feedback switches to a level that shows it, and the choice is remembered on this device.
- **Simpler Analyze navigation:** the six modes sit in two labelled groups, *Setups* (Analysis · Compare) and *Track laps* (Laps · Compare · Progress · Records). The eight setup topics are grouped as *Essentials*, *Measurements* and *Planning*. Topics with nothing saved for the selected setup are dimmed but still open, so it is clear where there is something to look at.
- Input examples are lighter: an empty field shows one short "Example, not used" line, and the example folds away once a value is entered.

### Units

- **Units:** **Settings → Units** offers Metric, Imperial or a custom mix of speed (km/h, mph), weight (g, oz), motor torque (gf·cm, oz·in, mN·m), small lengths (mm, in) and lap distance (m, ft).
  - The workbench inputs, live results, Analyze, the gear chart and Gear finder, setup comparison, the library and setup sheets follow the choice. Power-to-weight becomes W/lb with ounces.
  - Saved setups, files and backups always stay metric, so they remain compatible. A value typed in another unit is stored in metric.
  - Specialist tools (chassis geometry, magnetic downforce, Testing & planning, Driver Feedback) and Calculations explained stay metric for now.

### Paddock on this computer

- **Paddock on this computer:** connect to the Paddock collection on the same computer with one click and no password, and import every race in it. That includes races Timing saved to a Shared library (`history-v1`), which never appeared before.
  - Discovery uses Paddock's private local connection file, and the credential stays in the main process.
  - Imports are incremental. Every session is verified against Paddock's accepted content hash, and corrections and withdrawals follow Paddock.
  - Telemetry reconnects after Paddock restarts, imports automatically at startup, and refreshes when you return to the app.
  - Records use the track-record flag; a run's best lap uses the personal-record flag.
  - Historical gaps (unknown times, lanes or dates) stay unknown and never count towards pace.
  - Tested against Paddock's contract fixtures and, optionally, against Paddock's real local service (`SLOTFORGE_PADDOCK_SOURCE`).
- **Paddock connection touch-up:**
  - The connection steps now follow Paddock's current menus (Connections → Dealership Mode) and drop the retired legacy-sharing wording.
  - Telemetry remembers the last collection and address (never the password) and finds the collection again when Paddock restarts on a new port. **Forget** clears it.
  - Connecting imports results straight away.
  - Unreachable hosts get plain explanations instead of "fetch failed", and an empty search explains the usual causes.
  - A full notification queue on Paddock no longer locks the host for 60 seconds.

### Gear chart and setup sheet

- **Gear chart:** a pinion × driven-gear grid over the Gear finder ranges, showing rollout, no-load speed or ratio. Cells within 1% / 3% of the target rollout are highlighted and the current gearing is outlined. On the workbench it is a live result group; clicking a cell applies that gearing to the draft. In Analyze → Gear finder, clicking opens the saved setup with that gearing. Large ranges are capped at 30 × 60 with a visible note.
- **Setup sheet:** download a printable one-page sheet of the workbench draft (**Setup sheet** next to Export file) or a saved setup (**Library → Setup sheet**). It includes inputs, calculated results, notes, a nearby-gearing table and an area for handwritten track notes. Print it or save it as PDF from the browser's print dialog.

### Installers

- Add a Windows installer (`…-windows-x64-Setup.exe`) next to the portable executable. It offers a current-user or all-users install, a choice of folder, Start menu and desktop shortcuts, and an uninstaller that keeps saved setups and laps.
- Every platform now has a portable app and an installer: Windows Portable.exe / Setup.exe, macOS ZIP / DMG, Linux AppImage / DEB.
- Add `build-windows.cmd`, a local Windows builder that checks, tests and verifies both outputs.

## 0.13.0 — 13 November 2026 · Symptom-specific Driver Feedback

- Give all ten starting behaviours distinct follow-up routes, including lack of power, controller response, tyre-to-rim slip, guide escape and deterioration during a run.
- Add optional questions with skip/revisit controls, editable answers, effort/equipment labels and easier alternatives.
- Incorporate SlotRacer setup-guide checks for tyre shoulders, body versus pod adjustments, analogue/digital systems and shared power effects.
- Separate inspection outcomes from setup-change results; retain uncertainty and unresolved findings without treating an inconclusive result as proof.
- Preserve an investigation in the library before opening a different symptom, carrying existing measurements forward.
- Add Start over with confirmation: clear feedback and test history while retaining car measurements and saved setups.
- Scope individual checks to relevant setup details, migrate older histories and prevent inactive answers or contradictory crossover loops from steering advice.
- Expand regression coverage for all routes, outcomes, saving, reset, cancellation, migration and responsive light/dark layouts.

## 0.12.0 — 13 November 2026 · Adaptive Driver Feedback

- Connect measured support geometry, body mass, ballast plans, tyres, magnetic force, gearing, electrical/braking tests and lap comparisons to specific advice with visible evidence.
- Choose the next useful question from missing relevant inputs; preserve simple observation-only use and keep unresolved findings visible.
- Add individual mechanical checks with setup-aware records, explicit reconfirmation and linked track-test outcomes.
- Include a searchable 79-record research catalogue and 12 curated, source-linked principles with counterexamples and limits.
- Preserve legacy outcomes and setup files; gate angle-force interpretation on motor-off, net-force measurements and responsive rails.
- Add model and desktop regression coverage for adaptive advice, questions, evidence and persistence.

## 0.11.0 — 13 November 2026 · Driver Feedback & visual ballast planning

- Replaced Predicted Performance with a dedicated Driver Feedback page and five guided steps, from a driving symptom and practical checks to optional measurements and a recorded test outcome. Existing links redirect to the new page.
- Reuse current workbench values and saved setups, clearly distinguish excluded or missing measurements, and retain the setup context for each recorded outcome. Added optional body-mass share and linked owner evidence without assigning model scores.
- Compact input and live-result folders reduce scrolling; live summaries, automatic result selection, pinning and remembered layout keep related calculations together.
- Place ballast on the chassis drawing, drag new or existing points, and refine positions with keyboard arrows or precise fields. Drawing-only placements need a mass but no car dimensions; measured support calculations stay separate until sufficient data is supplied.
- Preserve drawing calibration, ballast plans and feedback through setup/library saves and exports. Planned changes never overwrite measured car weight.
- Review fixes: Driver Feedback now reuses front-plus-rear scale totals; draft moves cannot reinterpret millimetres as drawing percentages after dimensions are removed. Updated guidance documentation and the Paddock navigation regression for the new menu.
- Added model and desktop regressions for guidance, shared data, outcome context, drawing coordinates, dragging, persistence, folders and responsive light/dark layouts; workbench/folder checks now run in release CI.

## 0.10.0 — 10 November 2026 · Setup guidance & chassis planning

- Moved examples outside input fields and clarified entered, missing and partial measurement records throughout the app. Predicted Performance reuses current workbench data and requests only relevant missing inputs or confirmations. Manual-lap examples follow the selected format and units.

- Audited calculations and their presentation for 1:32 setups. Actual gear clearance is independent of optional targets; unusable targets cannot produce oversized tyre recommendations or negative wear allowances. Tyre-life estimates now start at the fitted diameter.
- Separated gear protrusion from a clear gap, bounded automatic ballast suggestions, rejected impossible part moves and below-track motor-clearance scenarios, and corrected comparison goals and incompatible-rating deltas.
- Made assistant input sources visible, identified note-only fields, added targeted optional-input guidance and removed empty calculated-result tables.
- Corrected uninterrupted lap statistics and chart segments to respect timestamp gaps as well as excluded laps, numbering and stint boundaries.

- Added Analyze → Predicted Performance: optional symptom-led guidance, six calculation areas, context questions and practical tests, usable without a saved setup or measurements.
- Added independent what-if comparisons for ballast height/addition, gearing and matched motor pull; component CG/inertia estimates, static support-edge geometry and bounded magnetic angle interpolation.
- Saved observations, methods and proposals with setups; expanded new A–B–A captures to freeze drivetrain, workshop and prediction inputs while retaining legacy snapshots.
- Added help, source documentation and regression coverage for optional inputs, measurement gates, persistence, navigation and both themes.

- Added chassis geometry, scaled guide/rear-contact diagrams, explicit weighing modes, repeat readings, horizontal CG calculations and optional measurement bounds.
- Added two-dimensional ballast add/remove/move planning, rear-share target suggestions, mass-limit margins, saved analysis and neutral setup comparisons.
- Added frozen chassis setup evidence for controlled A–B–A runs, including manual and Paddock lap snapshots; changed run rows detach their prior evidence.
- Preserved legacy axle/guide ballast tools, with an explicit copy action into the new planner. Planned ballast never changes the main measured car mass.
- Applied the approved light/dark Telemetry SVG wordmark above the slogan, beside the existing app icon, and the small SlotForge SVG footer logo.
- Added calculation, persistence, desktop and responsive regression coverage; setup import/export now applies the same UTF-8 byte limit.

## 0.9.0 — 9 November 2026 · Measurements, testing & planning

- Added measured magnetic downforce, repeated readings, force/load conversions, clearance curves, bounded interpolation, tyre-wear scenarios and entered club-limit margins. Actual mass and motor calculations remain independent.
- Added eleven Testing & planning tools: tyre preparation/life, electrical losses, motor records, race strategy, multi-part ballast planning, controlled A–B–A tests, class limits, compound gears/geometry, rotating mass, braking/coast-down and measurement ranges.
- Integrated optional inputs with live results, saved-only analysis, measured-data graphs, setup/library exports and detailed calculation help. Older setups receive blank defaults.
- Added read-only lap snapshots from manual and Paddock runs for controlled tests, retaining source identity/date and explicit conditions confirmation. Original lap records are unchanged.
- Added theme-aware SlotForge header and footer wordmarks while preserving the existing text alignment.
- Expanded the README and measurement documentation; repaired validation, finite-result, consistency-spread, provenance and theme issues found during review.
- Added regression coverage for measurements and desktop workflows, including release-pipeline checks.

## 0.8.1 — 2 November 2026 · Gear & dial identity

- Replaced the stopwatch app icon with the approved Gear & dial design, combining a gear outline with a speedometer needle and scale.
- Use the same SVG in the app header and favicon, with matching PNG and multi-size Windows ICO exports for desktop packages and the README.
- Added the SlotForge App Collection brand logo and links to Timing, Paddock, Livery, Decals and Circuit in the README.
- Calculations, saved data and Paddock integration are unchanged.

## 0.8.0 — 1 November 2026 · Manual laps, deeper analysis and reports

- Added manual lap sessions without Paddock: paste times or numbered columns, review parsed values, mark invalid/pit laps, and save with car, track, driver, source and optional setup details.
- Added local manual-session editing, deletion, JSON backup/restore, and access to lap analysis, comparisons, Progress, records and reports. Manual provenance stays distinct from imported evidence; consecutive metrics require explicit sequence confirmation.
- Added recorded-stint summaries and a lap-scope selector for focused charts, statistics and lap inspection.
- Added opening/closing median pace within uninterrupted sequences of at least ten valid laps, with pit/invalid counts and explicit sample limits.
- Added optional A/B lap-progression overlays with common axes, preserved gaps, unequal run lengths and a keyboard-accessible sequence inspector. The default comparison remains a simple table.
- Added Progress history grouped by collection, source, car, track, lane, session type and recorded lane length, with minimum-lap filters and median/best/consistency charts.
- Added selected/reference observations, captured technical and component differences, and links to detailed analysis/comparison.
- Added descriptive run/comparison findings for pace, consistency, exclusions and sample limitations; conflicting best-lap and median changes remain explicit.
- Added self-contained HTML comparison reports with captured setup differences, provenance, source revisions and separate classifications/adjustments.
- Review repairs: retain pit/invalid flags when lap times are corrected; add safe recovery from manual backups; validate numeric setup details; keep rounded-zero comparisons neutral; clarify manual-data provenance.
- Updated electron-builder to 26.18.1 and pinned compatible archive, universal, file-list and pattern-matching dependencies to resolve the earlier build-tool advisories. Clean install, compatibility tests and Windows portable packaging passed; npm audit reports zero vulnerabilities.
- Uses existing offline imports; no Paddock host or API changes are required.

## 0.7.0 — 1 November 2026

- Added a sandboxed desktop connection to Paddock using existing Dealership or Timing credentials, local host discovery and manual addresses.
- Added incremental, atomic result imports with offline caching, corrections, withdrawals, identity/hash checks, rate-limit handling and optional change notifications.
- Added lap progression, pace/consistency metrics, best consecutive runs, captured configurations, graph-free run comparisons, scoped imported records and a separate Race results library/export.
- Preserved measured lap durations separately from adjusted session classifications. Invalid/pit laps, withdrawn sessions and quarantined data do not create records.
- Hardened imports against concurrent database edits and receipt-only changes; added correction notices, explicit comparison confirmation, chart continuity fixes and failed-reconnect recovery.
- Added a versioned host handoff and artificial fixtures. Paddock owns the host implementation; a compatible host build is required. Includes Windows, Linux and macOS packages.

## Licence wording correction — 1 November 2026

- Corrected the licence scope to name SlotForge Telemetry. Permissions,
  restrictions, copyright and Paddock attribution remain unchanged.
- The original v0.6.2 packages contain the earlier Paddock-named text; the
  corrected licence is supplied separately with that release and will be
  embedded in subsequent builds.

## 0.6.2 — 1 November 2026

### Pre-release review fixes

- Unified numeric bounds across typing, calculations and imports; normalize imported numbers for the native input fields.
- Preserve small nonzero results with scientific notation instead of rounding them to zero.
- Confirm replacement of unsaved drafts by New setup, Load example and Open file.
- Export unreadable library data and restore a validated backup with explicit confirmation and write-failure protection.
- Open the current saved setup in Analyze; clear stale legacy references on library loads.
- Prevent simultaneous app instances from overwriting the same draft; restore the macOS application menu.
- Recover invalid remembered theme modes, preserve the import icon, support Enter in setup-name dialogs and synchronize the displayed version.
- Improve Windows source-launcher errors and use the actual architecture in Windows package names.
- Match Linux download links and local-builder checks to native AppImage `x86_64` and DEB `amd64` filenames, confirmed by native CI builds.
- Expand model, UI and main-process regression coverage; add the main-process check to the manual build workflow.

See [the review report](https://github.com/theDutchmanJames/SlotForgeTelemetry/blob/v0.6.2/docs/REVIEW.md) for validation and outstanding platform/dependency checks.

### Features

- Standalone Telemetry workbench with live gearing, motor, tyre and weight calculations.
- Analyze saved setups with motor curves, weight/ballast, tyre wear, clearance, gear finder and lap speed.
- Graph-free comparison with absolute/percentage changes and contextual highlights.
- Local library with names, notes, search, duplication, delete/undo and import/export.
- Ballast placement, static axle-load distribution and longitudinal centre of gravity.
- Nominal driven-gear clearance with contact/interference warnings.
- Estimated wheel force and power after assumed drivetrain losses.
- Visible inputs, top-of-page shortcuts and direct editing links from Analyze.
- Eight themes, custom colours and remembered Light/Dark choices.
- Calculation explanations, examples and model limitations.
- SlotForge stopwatch desktop icon and Paddock's vector icon family.
- Windows portable, Linux AppImage/DEB and universal macOS DMG/ZIP package targets.
- Normal/quick local Linux and Mac builders, plus native GitHub package builds.

### Limits

Physical outputs are idealized estimates, not measured on-track performance. No live timing/sensor input or automatic cross-app synchronization is included. Windows is the manually exercised desktop environment; Linux/macOS packages require testing on users' specific systems. Windows is unsigned; macOS is ad-hoc signed and not notarized. Linux downloads target x64; ARM64 Linux source builds are supported separately.

