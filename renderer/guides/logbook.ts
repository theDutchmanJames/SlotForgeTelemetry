// Help: the Logbook (Laps and Setups).
import type { HelpArticle } from './start.ts';
export const LOGBOOK: HelpArticle[] = [
  {
    id: 'laps',
    title: 'Laps: every run on one wall',
    route: 'logbook',
    note: 'Every run of a car on the same track and lane: one row per run, one square per lap.',
    words: 'what worked tries lessons pace wall colours record typical lap consistency gained scoreboard note tag kind practice race',
    related: ['run-analysis', 'compare-runs', 'add-laps', 'track'],
    body: `<p>Pick the car, then the track and lane. The heading says what the car has gained.</p>
    <ul class="help-list">
      <li><b>Green</b> is close to the record, <b>red</b> is far from it, <b>purple</b> is the record lap. Striped laps are pit or excluded laps.</li>
      <li><b>vs own typical lap</b> colours each lap against its own run instead, to see how steady you drove.</li>
      <li>Between two runs you see <b>what changed</b> on the car. <b>What moved the pace</b> lists every change with the typical lap before and after.</li>
      <li><b>What worked here</b> adds your changes up for this car and track, such as "Pinion 11 instead of 9: quicker in 3 of 4 tries". Change one thing at a time and drive at least five laps, or a run cannot count.</li>
    </ul>
    <h4>The selected run</h4>
    <p>Click a run for its laps. Give it a note and a kind, such as Practice or Race. From there you go to <b>Full lap analysis</b> or <b>Compare with the run before</b>. Laps you typed yourself can be edited or deleted.</p>`,
  },
  {
    id: 'run-analysis',
    title: 'Full lap analysis',
    route: 'logbook/run',
    note: 'One run in depth: how fast, how steady, and how it went from start to finish.',
    words: 'median consistency rolling pace best five lap run stint excluded pit spread chart',
    related: ['laps', 'compare-runs'],
    body: `<ul class="help-list">
      <li><b>Typical pace</b>: the middle lap. It says more about a setup than the best lap does.</li>
      <li><b>Consistency</b>: how far apart the middle half of your laps are. Smaller is steadier.</li>
      <li><b>Rolling pace</b>: the trend over five laps, to see whether you got quicker or slower during the run.</li>
      <li><b>Best 5-lap run</b>: your fastest five laps in a row.</li>
    </ul>
    <p>Pit and invalid laps stay visible but do not count. Slow laps do count. Pick a stint under <b>Lap scope</b> to look at one part of the run.</p>`,
  },
  {
    id: 'compare-runs',
    title: 'Compare two runs',
    route: 'logbook/compare',
    note: 'Two runs side by side, to see whether a change really helped.',
    words: 'run a b baseline alternative progression overlay report confirm conditions',
    related: ['run-analysis', 'laps', 'planning'],
    body: `<ol class="help-howto">
      <li>Choose <b>Run A</b>, the one you start from, and <b>Run B</b>, the one with the change.</li>
      <li>Was it the same driver, in comparable conditions? Tick the box to say so. Only then are better and worse coloured.</li>
      <li>Read the <b>Summary</b>, or open <b>Lap progression</b> to lay both runs over each other.</li>
      <li><b>Export comparison report</b> saves it as a file.</li>
    </ol>
    <p class="help-tip"><b>Tip:</b> a small difference over a few laps can be luck. Drive the old setup once more to be sure.</p>`,
  },
  {
    id: 'add-laps',
    title: 'Add your own laps',
    route: 'logbook',
    note: 'Type or paste lap times from any timer, spreadsheet or notebook.',
    words: 'manual laps import paste seconds milliseconds csv spreadsheet numbered back up restore typed',
    related: ['laps', 'paddock', 'track'],
    body: `<p>Choose <b>Add laps</b> in the Logbook.</p>
    <ul class="help-list">
      <li>One lap time per line, or a lap number and a time with a tab or semicolon between them.</li>
      <li>Seconds with a dot or a comma, minutes:seconds, or whole milliseconds.</li>
      <li>Check the times that were read, and mark invalid or pit laps before you save.</li>
    </ul>
    <p>Under <b>More</b>, <b>Back up typed-in laps</b> saves them to a file and <b>Restore backup</b> brings them back.</p>`,
  },
  {
    id: 'setups',
    title: 'Setups: a saved setup in depth',
    route: 'logbook/setups',
    note: 'Pick a saved setup and read everything Telemetry can work out about it.',
    words: 'analyze analysis saved performance curves torque power graph topics',
    related: ['compare-setups', 'saving', 'bench'],
    body: `<p>The list beside the page has your saved setups, by car. Click one, then pick a topic, such as <b>Performance</b>, <b>Weight &amp; ballast</b> or <b>Magnetic downforce</b>. Topics with nothing saved yet are dimmed.</p>
    <p>Move the <b>motor speed</b> slider to see torque, power and speed at any point of the curve.</p>
    <p>This page shows the <b>saved</b> setup. <b>Edit on the Bench</b> opens it there; save it again to see the changes here.</p>`,
  },
  {
    id: 'compare-setups',
    title: 'Compare setups',
    route: 'logbook/setups/compare',
    calc: 'comparison',
    note: 'Tick two or three setups to see what you changed, and what it does.',
    words: 'change sheet verdict difference better worse base three workbench now',
    related: ['setups', 'compare-runs'],
    body: `<p>Tick the setups in the list, up to three. Tick <b>the workbench now</b> to compare before you save.</p>
    <ul class="help-list">
      <li><b>What you changed</b>: only the values that differ.</li>
      <li>A line in plain words, such as "quicker on the straight and pulls less out of a corner".</li>
      <li><b>What it does</b>: only the results that moved. Green is better, red is worse.</li>
    </ul>
    <p>Gearing, rollout and weight have no better or worse: that depends on your track.</p>`,
  },
];
