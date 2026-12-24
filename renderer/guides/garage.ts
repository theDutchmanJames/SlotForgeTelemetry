// Help: the Garage.
import type { HelpArticle } from './start.ts';
export const GARAGE: HelpArticle[] = [
  {
    id: 'garage',
    title: 'The Garage',
    route: 'garage',
    note: 'Every car with its setups and best lap, and the tracks they run on.',
    words: 'library cars setups cards favourite search sort rename duplicate delete driven import export',
    related: ['cars-tracks', 'saving', 'compare-setups'],
    body: `<p>The cards at the top are your cars. <b>Open on the Bench</b> takes a car's latest setup to the Bench.</p>
    <h4>Your setups</h4>
    <ul class="help-list">
      <li>Search by name or note, or show only <b>★ Favourites</b>, <b>Driven</b> or <b>Not driven yet</b>.</li>
      <li>Click a setup to open, rename, duplicate, export or delete it, or to download its setup sheet.</li>
      <li><b>Compare with…</b> puts it next to another setup.</li>
      <li><b>Export library</b> saves all setups to one file, and <b>Import library</b> adds them on another computer.</li>
    </ul>`,
  },
  {
    id: 'cars-tracks',
    title: 'Cars and tracks',
    route: 'garage/cars',
    note: 'Add a car or a track once, and pick it everywhere.',
    words: 'add car motor motors track lanes length paddock fill in photo maker lane',
    related: ['garage', 'track', 'paddock'],
    body: `<ul class="help-list">
      <li><b>Add car</b> for a car of your own. Cars from <b>Paddock on this computer</b> come in with their photo; change those in Paddock.</li>
      <li><b>Add track</b> with its lanes and the length of each one. Track then fills in the length for you.</li>
      <li><b>Add motor</b> for the motors you own, with their speed, torque and weight. Pick one on the Bench, or see there what fitting another one does.</li>
    </ul>
    <p>Pick the <b>Car</b> on the Bench for each setup: the Garage and the Logbook put your setups together by car. For a Paddock car, <b>Fill in from Paddock</b> shows its motor, gears, tyre and weight next to the Bench; you choose what to take over.</p>`,
  },
];
