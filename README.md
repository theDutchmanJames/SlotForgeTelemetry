<p align="left">
  <img src="assets/icon.png" alt="SlotForge Telemetry Gear & dial icon" width="96" align="right">
  <img src="docs/images/slotforge-brand.png" alt="SlotForge — Slotcar App Collection" width="400">
</p>
<br clear="both">

# SlotForge Telemetry

**Understand your setup. Analyse your laps. Compare what changes.**

SlotForge Telemetry is a desktop app for slotcar setup calculations and lap analysis. Explore gearing, motors, tyres and weight, save configurations, and compare theoretical performance with what you record on the track.

Start with the measurements you have. Enter lap times from another timer or notebook, or import delivered race sessions through SlotForge Paddock. **Calculations and saved lap analysis work offline, with no account or timing hardware required.**

[Download Telemetry](https://github.com/theDutchmanJames/SlotForgeTelemetry/releases/latest) · [See the app](#pictures-of-the-app) · [Explore the features](#features-and-functionality) · [How to install](#how-to-install) · [Report a problem](#reporting-problems)

## SlotForge App Collection

SlotForge Telemetry is part of the **SlotForge App Collection**—apps for running your races, designing and 3D printing tracks, bodies and chassis, managing your cars, designing their appearance and exploring their performance.

- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeTiming/main/build/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Timing](https://github.com/theDutchmanJames/SlotForgeTiming)** — Time laps, manage races and championships, and create custom race displays for analogue slotcar tracks.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeGrid/main/build/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Grid](https://github.com/theDutchmanJames/SlotForgeGrid)** — Race management for digital tracks with Slot.it oXigen and Carrera Digital: control the cars and race up to 39 of them.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgePaddock/main/assets/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Paddock](https://github.com/theDutchmanJames/SlotForgePaddock)** — Organize your slotcar collection, photographs, parts, setups and maintenance in a virtual garage and workshop.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeCircuit/main/app/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Circuit](https://github.com/theDutchmanJames/SlotForgeCircuit)** — Design slotcar tracks, including routed and FreeForm layouts, and export track data for Timing's Live Tracker.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeFoundry/main/assets/slotforge-foundry.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Foundry](https://github.com/theDutchmanJames/SlotForgeFoundry)** — Turn slotcar track into printable parts, plan a layout and edit any STL.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeAnvil/main/desktop/build/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Anvil](https://github.com/theDutchmanJames/SlotForgeAnvil)** — Turn any car model into a light, printable slotcar body.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeFrame/main/desktop/build/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Frame](https://github.com/theDutchmanJames/SlotForgeFrame)** — Design a printable slotcar chassis and motor pod around your wheels, motor and gears.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeLivery/main/assets/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Livery](https://github.com/theDutchmanJames/SlotForgeLivery)** — Plan paint schemes, stripes, race numbers and decals on editable 2D car templates.
- <img src="https://raw.githubusercontent.com/theDutchmanJames/SlotForgeDecals/main/assets/icon.png" alt="" width="24" height="24" align="absmiddle"> **[SlotForge Decals](https://github.com/theDutchmanJames/SlotForgeDecals)** — Size and arrange artwork into decal sheets, then export a PDF for printing.

Visit each app's repository for its features, downloads and getting-started guide. Circuit was previously called SlotForge Track Builder; its repository is now SlotForgeCircuit.

The original motor/gearing engine and vector icons come from Paddock. The colours and navigation follow the family. See [source notices](SOURCE-NOTICES.txt).

## Pictures of the app

<table>
  <tr><th width="50%">Build a setup · live calculations</th><th width="50%">Explore performance · curves and results</th></tr>
  <tr>
    <td><a href="docs/screenshots/telemetry.png"><img src="docs/screenshots/telemetry.png" alt="Telemetry workbench with gearing, motor inputs and a live performance preview" width="100%"></a></td>
    <td><a href="docs/screenshots/analyze.png"><img src="docs/screenshots/analyze.png" alt="Saved setup analysis with torque and power curves" width="100%"></a></td>
  </tr>
</table>

*Screenshots from the app using example setups and sample lap data, made with `npm run screenshots`. Click any image for a closer look.*

<details>
  <summary><strong>Explore Track, the Garage, comparisons, the Logbook, lap analysis and the setup library</strong></summary>

<table>
  <tr><th width="50%">Track day · change one thing, see what it did</th><th width="50%">Your cars and tracks in the garage</th></tr>
  <tr>
    <td><a href="docs/screenshots/trackday.png"><img src="docs/screenshots/trackday.png" alt="Track day Pit Board: each run a column with its change and verdict, the quickest marked, and the next run with setup steppers and lap boxes; compared with the previous run" width="100%"></a></td>
    <td><a href="docs/screenshots/garage.png"><img src="docs/screenshots/garage.png" alt="Garage with cars, a track with lane lengths, and a car's setups and best laps" width="100%"></a></td>
  </tr>
</table>

<table>
  <tr><th width="50%">Compare two saved setups</th><th width="50%">Keep your setup experiments</th></tr>
  <tr>
    <td><a href="docs/screenshots/compare.png"><img src="docs/screenshots/compare.png" alt="Setup comparison showing numerical differences and tradeoffs" width="100%"></a></td>
    <td><a href="docs/screenshots/library.png"><img src="docs/screenshots/library.png" alt="Saved setup library with search and management controls" width="100%"></a></td>
  </tr>
</table>

<table>
  <tr><th width="50%">Analyse manually entered laps</th><th width="50%">Follow performance across sessions</th></tr>
  <tr>
    <td><a href="docs/screenshots/lap-analysis.png"><img src="docs/screenshots/lap-analysis.png" alt="Manual lap analysis with pace, consistency and individual lap details" width="100%"></a></td>
    <td><a href="docs/screenshots/laps.png"><img src="docs/screenshots/laps.png" alt="Logbook: every lap of every run of one car on one track and lane, coloured by how close it came to the record, with the setup changes that moved the pace" width="100%"></a></td>
  </tr>
</table>

<table>
  <tr><th width="50%">Understand ballast placement</th><th width="50%">Explore tyre wear and clearance</th></tr>
  <tr>
    <td><a href="docs/screenshots/balance.png"><img src="docs/screenshots/balance.png" alt="Static axle loads and centre of gravity before and after adding ballast" width="100%"></a></td>
    <td><a href="docs/screenshots/clearance.png"><img src="docs/screenshots/clearance.png" alt="Tyre wear calculations and nominal driven-gear clearance" width="100%"></a></td>
  </tr>
</table>

</details>

<a id="what-you-can-do"></a>

## Features and functionality

### Finding your way: one car, its places, and Driver Feedback

Telemetry is built around the car you are working on. Its name is at the top left; click it to switch to another car (its latest saved setup opens, after asking) or to see **all cars and setups** in the **Garage**. Next to it are the car's places and Driver Feedback:

- **Bench**: change the car and see what it does. Top speed and pull out of a corner sit at the top with what changed against the saved setup, plus quick − / + for pinion, gear, rear tyre and weight; every input and result follows below.
- **Track**: today's runs on the slot lane, one column per run, and the next run being typed in. **How did it feel?** on a run opens Driver Feedback for that run.
- **Logbook**: everything the car has done. **Laps** shows every run on one wall with what the car gained and which changes moved the pace; **Setups** reads a saved setup in depth and compares setups.
- **Driver Feedback**: start from a problem the car has and work through the steps to solve it (see below).

**Help is on every page.** **? Help** beside a page's name, or **F1**, opens a drawer at the right with the guide for that page, in plain words. On the Bench it explains the row you are typing in, and it follows you when you go on. The **?** in the top bar opens **Help & Guides**: your first setup in five steps, a guide for every page and every Bench row, and search.

The cog at the top right opens **Settings**. Old links and bookmarks to the former pages still open the right place.

### Get help with how your car behaves

Open **Driver Feedback** from the menu, with **How did it feel?** on a run on Track (it then says which run), or with **Help me with my car** on the Bench. **Your car** is one page that grows as you answer: pick a picture card for what the car does (tipping, rear sliding, sudden catching, guide escape, hopping, lack of power, braking, gets worse during a run, inconsistent, or not sure), answer the follow-up questions with buttons, mark the quick checks as *Looks OK* or *Problem found*, and choose one of the things to try. *Try on Track day* takes a suggestion straight to the next run on Track day. **Every input is optional; no saved setup or measuring equipment is required.**

- Get practical checks, possible explanations, changes to explore, trade-offs and a suggested test. Optional questions distinguish corner entry/exit, braking/coasting and one-corner or left/right problems.
- Include workbench numbers only when you choose. Go further when you like: Your setup, Look deeper (optional measurements), and Try & learn (record the outcome). Shared workbench inputs never need re-entry.
- See which values are already included, which are still missing, and what each measurement adds. Targeted optional-input links explain what would make the advice more specific; free-text track, tyre and controller notes are clearly distinguished from calculation inputs.
- Compare vertical ballast moves, added ballast, gearing or comparable-RPM motor magnetic pull without changing the baseline. Optional component inventories estimate CG and yaw/roll inertia; angle/pull measurements interpolate only within the measured range.
- Record a fault, no fault or an uncertain inspection; for a setup change, record improvement, no clear difference or a worse result. Outcomes are tied to the recorded setup and symptom; later changes are identified. Keep observations, methods and proposals with saved setups and exports. Use the existing A–B–A tool for handwritten laps or manual/Paddock run snapshots, with frozen setup evidence.

Advice is conditional, not a diagnosis or a guaranteed lap-time prediction. Static support geometry does not establish a safe cornering speed; unknown grip, force distribution and transient handling remain unknown. [Read the calculation scope and sources](docs/predicted-performance.md).

Driver Feedback connects your measurements to the next check: support loads and ballast placement, body mass and CG height, tyre wear and clearance, magnetic readings, gearing, loaded electrical tests and comparable lap runs. Advice explains the values behind it and keeps unresolved conflicts visible. Each symptom has its own follow-up route: weak acceleration, tyre-to-rim slip and poor controller response lead to different checks. A simple **Next useful question** changes as you answer; skip it or revisit previous answers at any time. Suggestions show equipment, effort and an easier alternative.

If a change introduces a different problem, save the first investigation and start a separate one with the same measurements. Inspections only need repeating when relevant setup details change; changing questions does not erase completed checks.

Use **Start over** at the top of Driver Feedback to clear the investigation after confirmation. Your car measurements and saved library entries are kept; you can include the measurements again when ready.

Record individual mechanical checks as **looks OK** or **problem found**, and choose a suggestion for your track test. Results stay attached to the relevant setup details; affected inspections can be rechecked individually. An optional research browser includes 79 owner/build records, original links and counterexamples—these provide tuning ideas, never automatic brand rankings.

### Chassis geometry & three-point balance

Measure the **guide-to-rear-axle triangle**, see it drawn to scale, and calculate its angle, proportions and guide position relative to the front axle. Enter rear tyre contact centre spacing directly, or estimate it from overall rear width and individual tyre widths.

Choose front/rear axle weighing, guide/rear axle weighing, or **guide plus individual rear tyres**. Guided instructions keep the weighing support distinct from the guide pivot. Repeat readings show load distribution and calculated horizontal centre of gravity; optional absolute bounds and an independent total-mass reading help check the measurements.

**Plan ballast before moving it.** Add, remove or relocate parts with longitudinal and lateral positions. Compare measured and planned support loads, CG movement and mass-limit margins. An optional rear-share target suggests additional ballast at a chosen position. Plans remain separate from measured car mass.

Save the setup for **Logbook › Setups → Chassis geometry & balance**, with diagrams, load charts and detailed tables. Setup comparison keeps geometry and balance differences neutral. In **Testing & planning → Controlled A–B–A tests**, attach a frozen copy of a saved chassis setup to manually entered or imported lap runs. Later library edits cannot change those captured inputs; edited run rows mark their previous evidence as detached.

These are static geometry and balance tools, not predictions of grip, cornering speed or deslot limits. [Read the measurement guide and worked examples](docs/chassis-geometry.md).

### Magnetic downforce

Record motor magnetic pull in gram-force (gf), including repeated measurements and the tester, rails and motor mounting used. Telemetry calculates mean pull, force in newtons, observed range, pull relative to actual car weight and total static support load. Optional club limits show margins to both the mean and the highest reading.

Build a measured clearance curve in **Logbook › Setups → Magnetic downforce**, with a graph, exact values and sensitivity between points. Connect it to tyre wear using measured worn clearance or an explicitly selected rear-axle approximation. Estimates stay within the measured range; actual mass, power-to-weight and acceleration remain unchanged. All measurements travel with saved setups and library backups.

[Read the measurement and calculation guide](docs/MAGNETIC-DOWNFORCE.md).

### Build a setup and see the numbers change

**Try a change before reaching for the tools.** The Telemetry workbench updates its results as you enter gear teeth, rear tyre size, motor ratings and weight. Start with a pinion, driven gear and fitted tyre diameter; add the motor and other measurements when available.

The workbench opens on **Quick setup**: gearing, motor, rear tyres and weight. Switch to **Measure the car** for tyre wear, axle loads, chassis geometry and magnetic downforce, to **Plan & test** for the Gear finder, lap speed and test planning, or to **Everything** for the full page. Values in hidden sections are kept and always count.

Use a measured tyre diameter or calculate it from rim diameter and radial tyre thickness. **Setup inputs** are collapsible sections with live summaries: open only what you need, or choose **Close all**. Your values stay intact, and Telemetry remembers which sections you left open. Help and analysis links open the relevant section automatically.

**Each topic is one row:** what you enter on the left, what it does on the right (Gearing beside speed, rollout and power; Rear tyres beside clearance and wear; Weight & ballast beside balance and the ballast planner). A row opens and closes as one; closed, it still shows current summaries, and folding never discards your ballast draft. Once the workbench is linked to a saved setup, each row shows what changed since you saved, and the tiles below compare with it, take it to Track day or open Driver Feedback.

The **visual ballast planner** uses a chassis drawing with the front on the left. Click to place ballast, enter its weight and choose **Add to plan**. Telemetry fills the name and position; no chassis dimensions or scale readings are required to record the placement. Drag the new dashed point before adding it, or drag an existing marker and choose **Update part** to reposition it. Optional name, action and precise-position controls sit in a foldout. Drawing-only placements save with the setup and use dimensions added later for calculated balance. Add, remove and move scenarios use the existing chassis balance calculations; measured support readings enable the before/after load comparison. This is a schematic position planner, not a physical fit or grip prediction.

| Calculation | What it helps you understand |
| --- | --- |
| **Gear ratio and axle RPM** | How pinion and driven-gear teeth change the reduction and no-load rear-axle speed. |
| **Rollout** | How far the car travels per motor revolution for the chosen gearing and tyres. |
| **Theoretical speed** | The no-load speed implied by motor RPM, gearing and fitted tyre diameter. |
| **Axle torque and driving force** | How gearing and tyre diameter translate a confirmed motor torque rating into ideal force at the track. |
| **Motor power** | Estimated peak mechanical power and the motor RPM at which it occurs. |
| **Weight and ballast** | Power per kilogram and ideal acceleration before and after adding weight. |
| **Drivetrain efficiency** | Estimated wheel power and force at a chosen operating point, using your assumed losses. |
| **Measured lap speed** | Average speed from lane length and lap time, with an optional scale-equivalent conversion. |

Tyre calculations are scoped to **1:32 road/track setups**, with fitted diameters of 8–30 mm and optional gear-gap requirements of 0–3 mm. These supported ranges are not class regulations or guarantees that a part fits your car.

Motor torque is entered in **gf·cm**—gram-force centimetres. Power curves require a brushed DC motor, confirmed **stall torque**, and matching positive RPM/torque test voltages. Leave uncertain inputs blank or marked **Unknown**; unavailable results show a dash.

### Fit another motor and keep the car balanced

Keep the motors you own in one list (**Garage → Cars & tracks → Motors**, or **Add this motor to my motors** on the Bench) and pick one on the Bench. **What if I fit another motor?** compares it with the car as it is now: for each pinion the change in top speed and pull, with the pinion that keeps your top speed, the one that keeps your pull and the one in between marked. For example, going from a 21,500 RPM, 160 gf·cm motor geared 9/27 to one with 25,000 RPM and 285 gf·cm, about 8 teeth keeps the speed, 16 keeps the pull, and 11 shares the gain. Nothing changes until you choose **Put it on the Bench**. Motors measured at different voltages, or with different kinds of torque figures, are not compared.

### Explore motor performance and compare setups

**Logbook › Setups** holds your saved setups, grouped by car in a list beside the page. Click one to read its results by topic; tick one or two more, or *the workbench now*, to see what a change does. Laps you drove have their own page, **Laps**. Setup topics are grouped as Essentials, Measurements and Planning. Topics with nothing saved yet are dimmed.

Save a setup, then open **Logbook › Setups** and click it. Torque and power curves show how the ideal motor model changes with speed. Move the motor-speed slider to explore torque, power, axle RPM, vehicle speed and driving force at the same operating point.

**Compare setups:** tick up to three. The Change Sheet starts with **what you changed** (the inputs that differ), then a plain verdict per setup ("quicker on the straight (+11.1% no-load speed) and pulls less out of a corner"), then **what it does**: only the results that moved, each with a bar that is green when better, red when worse. Results that did not change, need a value in each setup, or were measured on a different basis fold away into one line each. Tick *the workbench now* to compare before you save. Gearing, rollout, mass and measured lap averages remain neutral tradeoffs: a higher theoretical top speed does not automatically mean a faster car around your track.

For example, save your current 9-tooth pinion setup, change it to 10 teeth and choose **Save as copy**. Compare the speed, torque and rollout of both configurations before testing the change on the track.

### Testing, preparation and race planning

Open **Testing & planning** from Telemetry's setup-input navigation for eleven optional tools:

- **Tyre preparation & life:** actual gear-to-track gap, optional clearance requirements, left/right matching and usable wear remaining. Life estimates start at the fitted diameter and use your measured wear rate. For example, a 19 mm tyre around an 18 mm gear gives a 0.5 mm gap.
- **Electrical losses:** loaded voltage drop, effective resistance and power loss using confirmed steady-DC measurements.
- **Motor test records:** keep individual motor measurements, calculate torque from a force/arm reading and calculate power or efficiency from suitable simultaneous loaded measurements.
- **Race strategy:** explore race duration, incident losses, pit-stop costs and the laps needed to recover an additional stop.
- **Ballast planning:** plan multiple added or removed parts, choose axle or guide support, and solve for a target rear-weight share.
- **Controlled A–B–A tests:** compare chronological test runs and baseline drift. Enter laps directly or copy a labelled snapshot from your manual/Paddock lap library.
- **Class limits:** record numerical requirements and check measurement margins against your entered limits.
- **Compound gears & geometry:** calculate multi-stage ratios and standard external spur-gear dimensions.
- **Rotating mass:** explore equivalent inertia mass using explicitly simplified component geometry.
- **Braking & coast-down:** analyse measured speed/time traces, distance and deceleration.
- **Measurement ranges:** see how entered measurement bounds affect calculated outputs.

Save the inputs with a setup, then open **Logbook › Setups → Testing & planning** for tables and available graphs. Every tool has a formula guide and worked example under Settings. Unknown values stay blank; estimates are labelled and do not claim to predict grip or lap times. See the [measurement guide](docs/TESTING-AND-PLANNING.md) for input formats and assumptions.

### See what worked

On **Laps**, **What worked here** adds up your changes to one car on one track, over all its lanes: "Pinion 11 instead of 9: quicker in 3 of 4 tries". Only runs where a single thing changed count, with at least five laps each and the same driver; it says how many were left out and why. One try is marked as one try.

### Plan ballast, tyre wear and gear choices

**Weight & ballast** explores total mass, static front/rear axle loads and longitudinal centre of gravity. Enter wheelbase, axle scale readings and the position of added ballast to see how weight is distributed. Take readings on a level surface, with the guide clear and no magnetic pull on the scales.

**Tyre wear & clearance** shows how a smaller tyre changes rollout, theoretical speed, ideal driving force and rear axle height. Enter the driven gear's measured outside diameter, including tooth tips, to check nominal ground clearance. The app identifies contact or interference when the gear reaches below the tyre contact plane.

**Gear finder** searches your chosen tooth-count ranges and lists the closest 20 combinations for a target rollout. It can also help compensate for a change in tyre diameter. Check the physical pitch, mesh and fit of any suggested combination before using it.

### Garage: cars and tracks

**Garage → Cars & tracks** (below your setups) brings your cars and tracks together:

- **Paddock cars** arrive with each import from Paddock on this computer, with their photo and current configuration. They are read-only: edit them in Paddock. On the Bench, **Fill in from Paddock** shows the car's motor, gearing, rear tyre and weight next to what you have; tick what you want. A new setup for a Paddock car starts with them.
- **Telemetry cars** can be added for cars that are not in Paddock.
- **Tracks** store their lanes and lane lengths.

Choose a **Car** for each setup on the Bench: the Garage groups your setups by it. Selecting a car shows its setups and best laps per track and lane. Track day suggests your garage cars and tracks and fills in the lane length.

### Track day

Open **Track** at the track:

1. Pick the car, track and lane from your garage once; a garage track shows its lanes with their lengths.
2. Every run of the day is a **column** on the Pit Board: what changed, the typical lap in big figures, best lap, spread, its laps, and the verdict against the run before. The quickest run is marked.
3. The last column is **the next run**. Change the setup with the − / + steppers (pinion, gear, weight, rear tyre): they change the workbench, and the change ("pinion 9 → 10") is read from it, so you no longer type it. Type the laps one box at a time (Enter for the next box) or paste them; the verdict appears as you type.
4. When the quickest run had a different setup than the workbench now, **Keep this change** puts it back on the workbench.

**Laps from Timing:** when Telemetry reads the shared library, today's runs from SlotForge Timing are offered in the next run. Timing passes a run on once you have ended it. **Use these laps** saves them with the setup on the Bench, pit and invalid laps included as Timing marked them. Car, track, lane and driver come from Timing. The Track run then replaces the imported one on the Laps wall, so no lap counts twice, and it follows corrections made in Timing until you edit it yourself. If Timing withdraws the run, your Track run stays until you delete it.

**Rear tyres:** a line above the runs counts the laps since the rear tyres were measured at their current size, and reminds you after 100, 250, 500 or 1,000 laps. With a wear history and the gear's outside diameter it also estimates how many laps are left before the gear touches the track.

Saved runs are ordinary manual sessions, so they appear on the **Laps** wall with your other runs of that car, track and lane.

### Bring your own lap times

**You do not need Paddock or Timing to use lap analysis.** Choose **Laps → Add laps** and type or paste times from another timing app, a spreadsheet or a notebook.

- Enter one lap time per line, or lap-number/time columns separated by tabs or semicolons.
- Use seconds, decimal commas, minutes:seconds or whole milliseconds.
- Add the car, track, lane and session date; optionally record the driver, source, lane length, notes and setup specifications.
- Review the parsed times and mark invalid or pit laps before saving.
- Edit sessions later without creating duplicate records, or delete them: select the run on **Laps** and choose **Edit laps** or **Delete**.

Confirm the sequence only when the times form one consecutive stint. Numbered input preserves missing-lap gaps; selected or unordered laps can still be analysed without claiming continuous runs. Generic CSV files with arbitrary columns are not imported automatically. [Manual lap-entry guide](docs/PADDOCK-RESULTS.md#manual-lap-data-without-paddock).

### Read race sessions from Timing and Paddock

**The shared library on this computer:** choose **Settings → Connect to Paddock → Read the shared library**. SlotForge Timing and Paddock keep their races in one shared library on this computer; Telemetry reads it directly, so neither app has to be running. It reads every race, keeps them for offline use, remembers the choice, and checks for new races when you return to the app. Telemetry only reads the library and never changes it, and it reads the races SlotForge Timing recorded (SlotForge Grid's digital races stay out). Timing or Paddock must have created the library once. Paddock cars still come from **Paddock on this computer** (below).

**Paddock on the same computer:** choose **Settings → Connect to Paddock → Connect to Paddock on this computer**. One click, no password. Telemetry imports every race in the collection, including races Timing saved to a **Shared library**, and keeps them up to date when you return to the app.

**Paddock on another computer:** turn on **Connections → Dealership Mode** in Paddock. Then use **Find Paddock on this network** in Telemetry, or enter the address shown by Paddock, and connect with the Dealership password. Telemetry remembers the collection, never the password. Over the network, Paddock shares races in its older format only.

Telemetry imports reviewed sessions that **SlotForge Timing has already delivered to Paddock**, including measured laps and captured car configurations. Import once and analyse the saved results offline. Refresh retrieves new or corrected sessions; supported hosts can notify Telemetry of changes while connected. Corrections replace previous versions, and withdrawn or quarantined sessions stop contributing to analysis and records.

Every connection is read-only: Telemetry does not change Paddock's cars or Timing's race results. Passwords stay in memory and are forgotten on disconnect or exit. **Telemetry analyses recorded data; it does not time laps or receive live sensor readings.** [Connection and recovery guide](docs/PADDOCK-RESULTS.md).

### Every run on one wall

**Logbook › Laps** puts every run of a car on the same track and lane on one wall, whether it came from Paddock, Track day or was typed in. Pick the car, then the track and lane.

- **Scoreboard:** the record, the pace now (typical lap of the last three runs), how much you gained since the first run, and how consistent the last run was.
- **The wall:** one row per run and one square per lap, coloured from green at the record to red at 6% slower. The record lap is purple, each run's best lap is outlined, excluded and pit laps are hatched. Switch the colours to compare each lap with its own run's typical lap.
- **What changed** between two runs is marked on the wall (for example *pinion 9 → 10*), and **What moved the pace** lists every change with the typical lap before and after. Driver and conditions can still differ; one run is a small sample.
- **The selected run** shows its laps, stints, the comparison with the run before and what it was raced with. Give it a **note** and a **kind** (Practice, Test, Club night, Qualifying, Race, Endurance); these are saved apart from the laps, so imported races stay as imported.

### Understand pace, consistency and stints

**Full lap analysis** (from a run on Laps) turns a saved run into a chart, clear statistics and an inspectable lap table:

- **Best eligible lap:** the quickest lap that qualifies for a record.
- **Typical pace:** the median of valid, non-pit laps, rather than just the fastest lap.
- **Consistency:** the spread of the middle half of those laps; a smaller spread means steadier times.
- **Rolling pace:** a five-lap rolling median where a continuous sequence is known.
- **Best five-lap run:** the fastest average across five uninterrupted valid, non-pit laps.
- **Stint analysis:** focus on a recorded stint and inspect its pace, lap counts and exclusions. Opening/closing pace compares the first and last five laps of a continuous sequence of at least ten laps.

Pit and invalid laps stay available for inspection but are excluded from pace statistics. Slow valid laps remain included. Missing or excluded laps break consecutive sequences, and insufficient data leaves the relevant metric unavailable. Imported configurations remain tied to the recorded race; manually entered specifications are clearly labelled.

### Compare runs and share reports

**Compare with the run before** (from a run on Laps) starts with a straightforward numerical comparison. Optional **Lap progression** overlays two runs on the same lap-sequence axis, with solid/dashed traces and gaps for excluded laps. This compares recorded lap sequences; it is not a live race gap or sector analysis.

Benefit colours require compatible runs and your confirmation that the driver and conditions are comparable. Track, lane, source and known session/length differences matter. The app's observations explain changes in best lap, median pace, consistency and sample size without claiming that a setup change caused the difference.

The record on the Laps wall is the best eligible lap in the data held by Telemetry for that car, track and lane. It is not a complete copy of Timing's official record database.

Use **Export comparison report** when comparing two runs to save a self-contained HTML report. Open it in a browser to read, share or print. It includes statistics, observations, setup differences and source context, with supplied classifications and penalties kept separate from measured lap times. Reports are snapshots and do not update after later corrections.

### Keep setups and lap libraries organised

The **Garage** has a card per car and one list of every setup, in a section per car, with gearing, tyre, weight, top speed and the **best lap driven with that gearing** as columns. Star your favourites and filter by *Favourites*, *Driven* or *Not driven yet*. Select a setup for its spec card (open on the workbench, compare, setup sheet, rename, duplicate, export file, delete), or tick several to compare up to three, export them or delete them at once (with Undo). Share individual configurations through **Export file / Open file**.

The working draft is saved automatically on this computer. **Logbook › Setups reads saved setups** (or *the workbench now* when comparing), so choose **Save setup** after changes you want to analyse. **Save as copy** preserves the original for comparison.

<a id="keep-your-setups-safe"></a>

**Automatic backups cover everything.** Telemetry backs up all its data in one file whenever something changed: shortly after start-up, every 12 hours while open, and when you quit. It keeps the newest 10 backups.

In **Settings → Backups** you can:

- choose an extra folder, such as a USB stick or a cloud-synced folder, that receives a copy of every automatic backup;
- back up now, or save a backup anywhere;
- restore a backup from the list or from a file.

Restoring checks every file first and saves your current data as a "before a restore" backup, so a restore can always be undone. Appearance, units and layout preferences are not part of backups.

You can still export each kind of data on its own:

| Data | Backup and recovery |
| --- | --- |
| **Saved calculator setups** | **Garage → Export library** saves your entries and notes. **Import library** adds copies, keeping existing entries. Save a working draft first to include it; appearance settings are not included. |
| **Manual lap sessions** | **Laps → More → Back up typed-in laps**. **Restore backup** merges new entries and skips unchanged ones; conflicting revisions stop the restore rather than overwrite edits. |
| **Imported Paddock results** | **Laps → More → Export imported races** saves evidence for inspection or a separate copy. That export cannot currently be restored into Telemetry; reconnect to Paddock and import again for recovery. |

Keep backup files somewhere separate from the computer running the app. Recovery controls preserve unreadable libraries before restoring or rebuilding them. There is no cloud sync. [Lap-library backup and recovery details](docs/PADDOCK-RESULTS.md#library-and-backup).

### Choose your theme and understand the calculations

Choose from eight family presets or create a custom palette in **Settings**. The **Light / Dark** switch remembers your preferred theme for each mode.

**Settings → Calculations explained** opens on a map of how your numbers are made, with your workbench values on every box: click a result to light up the inputs behind it and see its formula worked through with your numbers. The **?** next to a number on the workbench opens the map at that number. Below the map, every explanation is grouped by area and searchable, with its formula, worked example and assumptions; **Try it in Telemetry** takes you directly to the relevant input.

Use the calculations to plan tests and understand tradeoffs:

- No-load speed is a theoretical ceiling. Stall force applies at zero speed, not at that top speed.
- Estimated mechanical power is not electrical consumption or a continuous motor rating.
- Ideal acceleration excludes grip limits, rotating inertia and drag. Static ballast balance does not predict handling or lap time.
- Nominal clearance does not account for tyre compression, gear runout or track irregularities.
- Scale speed is a size conversion, not a prediction of full-size vehicle performance. Test voltages do not rescale motor ratings.

<a id="download-and-install"></a>

## How to install

Open the **[latest GitHub release](https://github.com/theDutchmanJames/SlotForgeTelemetry/releases/latest)** and expand **Assets** to see the downloads. Choose the packaged app for your computer. **No coding, Terminal or Node.js is needed.** GitHub's **Source code** ZIP and tar.gz files are for building the app yourself.

| Your computer | Choose this file |
| --- | --- |
| **Windows · Intel/AMD 64-bit** | The file ending in **Portable-x64.exe** (or **Setup-x64.exe** to install it). |
| **macOS · Intel or Apple Silicon** | The file ending in **mac-universal.dmg**. One download supports both processors; a ZIP of the same app is also available. |
| **Linux · Ubuntu/Debian/Mint, 64-bit Intel/AMD** | The file ending in **linux-amd64.deb**. |
| **Linux · other compatible distributions, 64-bit Intel/AMD** | The file ending in **linux-x86_64.AppImage**. |

### Windows

1. Download the portable **.exe** and move it to a folder you want to keep, such as **Documents → SlotForge Telemetry**.
2. Double-click it to start. There is no installation wizard.
3. Create a shortcut or pin the app to your taskbar for easy access.

The Windows build is unsigned. If Windows shows **Windows protected your PC**, verify that the file came from this repository. If you trust it and Windows offers the option, choose **More info → Run anyway**. Ask your administrator if a managed computer blocks it.

Portable means no installer is needed; saved data still lives separately in your user profile. Copying the executable to a USB stick does not copy your libraries.

### macOS

1. Download and open the universal **.dmg**.
2. Drag **SlotForge Telemetry** into **Applications**.
3. Open the app from Applications, then eject the disk image in Finder.

The Mac build is ad-hoc signed, not Apple Developer ID signed or notarised. If macOS blocks the first launch, try opening the app, then use **System Settings → Privacy & Security → Open Anyway**, if offered and you trust the download. [Apple's first-launch guidance](https://support.apple.com/en-us/102445).

If you prefer the ZIP, double-click it to extract the app, move it into Applications and open it there.

### Linux

**Ubuntu, Debian and Mint:** download the **.deb**, open it with your software installer and choose **Install**. If double-clicking does not open an installer, use **Open With → Software Install**, **GDebi**, or your distribution's equivalent. Launch Telemetry from the applications menu.

**AppImage:** save the file in a folder you want to keep. Right-click it, open **Properties → Permissions** and enable **Allow executing file as program** or the equivalent option, then double-click the file.

Some distributions need FUSE support for AppImages or have additional Electron sandbox requirements. If it will not open, keep the exact error and consult your distribution's supported instructions; try the DEB on Debian-based systems. Do not run the app as root or disable its sandbox to work around an error.

### Your first setup in five minutes

1. Open **Telemetry** and try the included example, or choose **Load example**.
2. Name your setup and enter the pinion, driven gear and fitted rear tyre diameter.
3. Add motor RPM and its test voltage; add torque and weight if known.
4. Choose **Save setup**, add notes and open **Logbook › Setups** to explore the saved configuration.
5. Make one change, choose **Save as copy** and compare the two setups. For actual track results, use **Add lap data** or connect to Paddock.

### Updating and moving to another computer

**Telemetry tells you when a new version is out.** Installed and portable copies ask GitHub for the newest published release about 15 seconds after start-up, and then at most twice a day. When there is a newer one, a notice appears in the top bar with **Download** and **Not now**. Download opens the release page in your browser; Telemetry never downloads or installs anything by itself. Not now hides the notice until an even newer version appears. Only the version number is requested: nothing about you, your setups or your laps is sent. **Settings → Updates** shows the newest version, has **Check now**, and can turn automatic checks off.

To update: make a backup in **Settings → Backups**, then close Telemetry. Download the newer app from Releases. Open the new executable on Windows, replace the app in Applications on Mac, or install the new DEB/replace the AppImage on Linux.

Your existing user profile is retained. Check your libraries before removing the old program. To move to another computer, use **Save a backup as…** in Settings → Backups and **Restore from a file…** on the new computer. Earlier local builds used the name **SlotForge Calculator**; that profile folder is deliberately retained.

For source builds and contributor checks, see the [build guide](docs/BUILDING.md).

<a id="questions-and-troubleshooting"></a>

## Reporting problems

Open an **[issue on GitHub](https://github.com/theDutchmanJames/SlotForgeTelemetry/issues)** and include:

- Telemetry version, operating system and the download you used.
- What you were doing, what you expected and what happened instead.
- Steps to reproduce the issue, the exact error and a screenshot if useful.
- For calculations: input values, units, motor rating type and test voltages.
- For lap data: whether it was entered manually or imported from Paddock, plus a small example. For connection issues, include both app versions and which computer hosts Paddock.

Do not post passwords or unredacted backups. Remove private notes and identifying details from examples. Feature suggestions are welcome—describe the task you want to make easier.

**Before reporting a calculation issue:** a dash usually means missing or unsupported inputs. Power curves need confirmed brushed DC stall torque and matching positive rating voltages. If Setups shows an older setup, save your changes first; it displays the saved library entry.

## License and copyright

Copyright © 2026 **theDutchmanJames and contributors**. SlotForge Telemetry uses the **[SlotForge Source-Available License 1.0](LICENSE)**.

- **Free to use** for personal, educational, club and internal business use.
- **Free to study, modify and share without charging**, retaining the licence and notices and identifying modifications.
- **No selling the software or charging for access**, including modified, bundled or hosted versions, without separate written permission from the relevant copyright holders.
- **Your own original content can be used commercially**, including measurements, race results and reports, subject to third-party rights.
- Voluntary donations are allowed when access and use do not depend on payment.

These are custom **source-available** terms, not an unrestricted open-source licence. The [full licence](LICENSE) governs use. Electron and other third-party components retain their own licences. See [source provenance and notices](SOURCE-NOTICES.txt).
