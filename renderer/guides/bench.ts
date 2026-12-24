// Help: the Bench, one article for the page and one for each of its rows.
import type { HelpArticle } from './start.ts';
export const BENCH: HelpArticle[] = [
  {
    id: 'bench',
    title: 'The Bench',
    route: 'bench',
    note: 'Change the car and see what it does. What you enter is on the left, what it does is on the right.',
    words: 'telemetry workbench calculator top speed pull trade-off plus minus levels quick setup measure the car plan test everything saved difference',
    related: ['gearing', 'motor', 'tyres', 'weight', 'saving'],
    body: `<h4>At the top</h4>
    <ul class="help-list">
      <li><b>Top speed</b> and <b>pull out of a corner</b>, each with what changed against the saved setup.</li>
      <li>The bar shows where your gearing sits, between faster on the straight and stronger out of corners.</li>
      <li><b>−</b> and <b>+</b> change the pinion, gear, rear tyre and weight one step at a time.</li>
    </ul>
    <h4>Show as much as you need</h4>
    <ul class="help-list">
      <li><b>Quick setup</b>: gearing, motor, tyres and weight.</li>
      <li><b>Measure the car</b>: tyre wear, axle loads, chassis and magnets.</li>
      <li><b>Plan &amp; test</b>: the gear finder, lap speed and test planning.</li>
      <li><b>Everything</b>: all of it on one page.</li>
    </ul>
    <p>Hidden rows keep their values, and those values still count. A dash means a value is missing.</p>
    <p class="help-tip"><b>Good to know:</b> speed and pull are ideal figures, before losses. Use them to compare two setups of the same car, not to predict a lap time.</p>`,
  },
  {
    id: 'gearing',
    title: 'Gearing',
    route: 'bench',
    row: 'pinion',
    calc: 'gearing',
    note: 'The pinion is on the motor, the driven gear is on the axle. Together they set speed against pull.',
    words: 'pinion crown spur gear teeth ratio rollout inline sidewinder taller shorter',
    related: ['gear-finder', 'motor', 'tyres'],
    body: `<p>Type the number of teeth on both gears. The <b>gear ratio</b> is the driven gear divided by the pinion: 27 teeth driven by 9 is 3 to 1.</p>
    <ul class="help-list">
      <li><b>A bigger pinion or a smaller driven gear</b> gives more top speed and less pull.</li>
      <li><b>A smaller pinion or a bigger driven gear</b> gives more pull and less top speed.</li>
      <li><b>Rollout</b> is how far the car travels for one turn of the motor. It counts the tyre as well, so it is a fair number to compare two gearings with.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> check that the gears mesh and that a bigger driven gear still clears the track. The <b>Rear tyres</b> row shows the gap.</p>`,
  },
  {
    id: 'motor',
    title: 'Motor',
    route: 'bench',
    row: 'ratedRpm',
    calc: 'power',
    note: 'The speed and torque printed on the motor or its packet, and the voltage they were measured at.',
    words: 'swap other motor list my motors pinion rpm volts voltage torque stall gcm gf cm power watts brushed dc rated running',
    related: ['gearing', 'bench'],
    body: `<ul class="help-list">
      <li><b>No-load speed</b>: the motor's RPM with nothing on the shaft, and the voltage it was measured at.</li>
      <li><b>Motor torque</b>, under <b>Torque &amp; power inputs</b>, in gf·cm. Shops often write just "g" for it.</li>
      <li><b>Motor type</b> and <b>Torque rating</b>: leave them on <b>Unknown</b> when the maker does not say which it is.</li>
    </ul>
    <p>Power needs a brushed DC motor, its <b>stall</b> torque, and both figures at the same voltage. Otherwise the power results stay empty.</p>
    <h4>Your motors, and fitting another one</h4>
    <ul class="help-list">
      <li><b>Add this motor to my motors</b> keeps its figures. Pick any of your motors here later; the gearing stays as it is.</li>
      <li><b>What if I fit another motor?</b> shows each pinion with the other motor: which one keeps your top speed, which one keeps your pull, and which one sits in between.</li>
      <li>Choose a pinion and <b>Put it on the Bench</b>. Nothing changes before that. With both motor weights filled in, the car's weight follows.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> save your setup first, then <b>Save as copy</b> after the swap. You can then compare the two.</p>`,
  },
  {
    id: 'tyres',
    title: 'Rear tyres and clearance',
    route: 'bench',
    row: 'tyreMode',
    calc: 'tyres',
    note: 'The fitted tyre size sets your speed, your pull and the gap under the gear.',
    words: 'tyre tire diameter rim wear worn trued clearance gap gear ground height',
    related: ['gearing', 'weight'],
    body: `<p>Measure the rear tyre on the car, after truing. Use <b>Overall tyre diameter</b> when you can, or <b>Rim + tyre thickness</b> when you measure the parts.</p>
    <ul class="help-list">
      <li><b>A bigger tyre</b> works like taller gearing: more speed, less pull.</li>
      <li><b>Worn tyre diameter</b> shows what wear does to speed and to the height of the axle.</li>
      <li><b>Driven gear outside diameter</b>, across the tips of the teeth, shows the gap between the gear and the track.</li>
    </ul>
    <p class="help-tip"><b>Good to know:</b> Telemetry works with 1:32 tyres of 8 to 30 mm. These are limits of the calculation, not your club's rules.</p>`,
  },
  {
    id: 'weight',
    title: 'Weight and ballast',
    route: 'bench',
    row: 'totalWeight',
    calc: 'weight',
    note: 'How heavy the car is, and where that weight sits.',
    words: 'grams mass scales front rear axle load balance centre of gravity wheelbase added lead planner',
    related: ['chassis', 'tyres'],
    body: `<ol class="help-howto">
      <li>Type the <b>Total car weight</b>, ready to race.</li>
      <li>To see the balance, weigh the front and then the rear axle, with the car level. The guide must hang free, and the magnet must not pull on the scale.</li>
      <li>Type <b>Added ballast</b> and its distance behind the front axle to see what it does before you stick it in.</li>
    </ol>
    <p>With the same motor and gears, a lighter car accelerates quicker. Ballast can calm a car, at the cost of some of that. Your own laps decide.</p>
    <h4>Place the weight</h4>
    <p>The drawing shows the chassis with the front on the left. Click where the ballast goes, type its weight and choose <b>Add to plan</b>. Drag a marker to move it.</p>`,
  },
  {
    id: 'chassis',
    title: 'Chassis geometry and balance',
    route: 'bench',
    row: 'chassisGuideSpan',
    calc: 'chassis',
    note: 'The triangle between the guide and the two rear tyres carries the car. Measure it, and see where the weight falls inside it.',
    words: 'guide pivot lead triangle three point support cg left right',
    related: ['weight', 'magnetic'],
    body: `<p>Find it under <b>Measure the car</b>. Measure from the guide's pivot to the rear axle, and across the rear tyres. The drawing shows the triangle to scale.</p>
    <p>With the weight on the guide and on each rear tyre, Telemetry also shows where the centre of gravity sits, front to back and left to right. <b>How to take reliable readings</b> in this row shows how to use the scale.</p>
    <p class="help-tip"><b>Good to know:</b> this describes the car standing still. It does not say how fast it will corner.</p>`,
  },
  {
    id: 'magnetic',
    title: 'Magnetic downforce',
    route: 'bench',
    row: 'magneticReadings',
    calc: 'magnetic',
    note: 'How hard the magnet pulls the car down, measured on a tester with rails.',
    words: 'magnet pull gf rails tester downforce clearance curve limit club',
    related: ['weight', 'tyres'],
    body: `<p>Find it under <b>Measure the car</b>. Type one reading, or several to see the spread. Note the tester and the rails as well, so you compare like with like.</p>
    <p>Telemetry shows the average pull and compares it with the car's weight. Add your club's limit to see how much room is left.</p>
    <p>Measure at a few heights to see how quickly the pull drops as the magnet moves away from the rails. The graph is in <b>Logbook › Setups</b>, under <b>Magnetic downforce</b>.</p>`,
  },
  {
    id: 'gear-finder',
    title: 'Gear finder',
    route: 'bench',
    row: 'targetRollout',
    calc: 'gears',
    note: 'Type the rollout you want and see which gears come closest.',
    words: 'search gears chart combinations rollout target pinion range',
    related: ['gearing', 'tyres'],
    body: `<p>Find it under <b>Plan &amp; test</b>. Type the rollout you are after and the range of pinions and driven gears you own. Telemetry lists the closest 20 pairs.</p>
    <p>It helps when you change tyres: search for the rollout you had, and the list shows the gears that bring it back.</p>
    <p class="help-tip"><b>Tip:</b> the list knows teeth, not your parts. Check that the gears fit your chassis and mesh.</p>`,
  },
  {
    id: 'lap-speed',
    title: 'Lap speed',
    route: 'bench',
    row: 'trackLength',
    calc: 'laps',
    note: 'The average speed of a lap, from the length of your lane and your lap time.',
    words: 'track length lane metres average scale speed km/h mph',
    related: ['track', 'cars-tracks'],
    body: `<p>Find it under <b>Plan &amp; test</b>. Type the length of the lane you drove and the lap time. Lanes differ in length, so use your own lane.</p>
    <p>Scale speed multiplies that by the scale of the car. It is fun to see, and not a measure of how good a setup is.</p>`,
  },
  {
    id: 'planning',
    title: 'Testing and planning',
    route: 'bench',
    row: 'workshop',
    calc: 'workshop-experiment',
    note: 'Extra tools for when you want to measure more: tyre life, motor tests, race strategy, braking and more.',
    words: 'workshop tyre life electrical losses motor test race strategy pit stop aba experiment class limits compound gears inertia braking measurement ranges',
    related: ['weight', 'compare-runs'],
    body: `<p>Find them under <b>Plan &amp; test</b>. Every tool is optional, and empty fields do no harm.</p>
    <ul class="help-list">
      <li><b>Tyre preparation &amp; life</b>: how much rubber is left, and how long it lasts.</li>
      <li><b>Electrical losses</b> and <b>Motor test records</b>: what the motor really gets, and gives.</li>
      <li><b>Race strategy</b>: pit stops, and the laps needed to win one back.</li>
      <li><b>Controlled A–B–A tests</b>: drive the old setup, the new one, and the old one again. If the two old runs differ, something other than your change moved the lap times.</li>
      <li><b>Class limits</b>: your club's numbers, and whether the car is inside them.</li>
    </ul>
    <p>Once the setup is saved, the tables and graphs are in <b>Logbook › Setups</b>, under <b>Testing &amp; planning</b>.</p>`,
  },
];
