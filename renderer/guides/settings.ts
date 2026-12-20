// Help: Settings, one article for each of its pages.
import type { HelpArticle } from './start.ts';
export const SETTINGS: HelpArticle[] = [
  {
    id: 'appearance',
    title: 'Appearance',
    route: 'settings/appearance',
    note: 'Pick a colour theme, or make your own.',
    words: 'theme dark light colours custom midnight forest',
    related: ['units'],
    body: `<p>Click a theme to use it straight away. <b>Custom</b> lets you pick the colours yourself. <b>Light</b> and <b>Dark</b> in the top bar switch quickly.</p>`,
  },
  {
    id: 'units',
    title: 'Units',
    route: 'settings/units',
    note: 'Metric, imperial, or your own mix.',
    words: 'metric imperial mm inch grams ounces mph kmh torque',
    related: ['appearance'],
    body: `<p>Choose <b>Metric</b> or <b>Imperial</b>, or pick a unit for each value. You see and type values in the unit you chose.</p>
    <p>Changing units never changes a setup: a 20 mm tyre stays the same tyre when it is shown in inches.</p>`,
  },
  {
    id: 'calculations',
    title: 'Calculations explained',
    route: 'settings/calculations',
    note: 'How every number is made: the formula, what it means, an example and its limits.',
    words: 'formula maths how worked out explanation map numbers',
    related: ['bench', 'gearing', 'motor'],
    body: `<p>The map shows which of your values make which result. Click one to read about it, or search the explanations below it.</p>
    <p>Each explanation has the formula, what it means, a worked example, and what it does not tell you.</p>`,
  },
  {
    id: 'paddock',
    title: 'Races from Timing and Paddock',
    route: 'settings/paddock',
    note: 'Bring in your recorded races, so you do not have to type the laps.',
    words: 'connect paddock timing shared library import races network dealership password refresh',
    related: ['laps', 'add-laps', 'cars-tracks'],
    body: `<ul class="help-list">
      <li><b>Read the shared library</b>: the easiest way when Timing or Paddock is on this computer. Neither has to be running.</li>
      <li><b>Connect to Paddock on this computer</b>: also brings your cars and their photos. Paddock has to be running.</li>
      <li><b>Another computer</b>: turn on <b>Dealership Mode</b> in Paddock there, then find it on your network and type its password.</li>
    </ul>
    <p>Telemetry only reads: your races and cars in Timing and Paddock never change. What came in stays available offline.</p>
    <p class="help-tip"><b>Good to know:</b> digital races from SlotForge Grid are left out of the shared library's races. Telemetry compares lanes, and a digital car has none of its own.</p>`,
  },
  {
    id: 'backups',
    title: 'Backups',
    route: 'settings/backups',
    note: 'Telemetry backs up all your data by itself. Here you make an extra copy, or go back to an older one.',
    words: 'backup restore folder copy usb cloud file lost recover move computer',
    related: ['saving', 'garage'],
    body: `<p>When something changed, Telemetry makes a backup shortly after it starts, every 12 hours while it is open, and when you close it. It keeps the newest 10.</p>
    <ul class="help-list">
      <li><b>Choose folder…</b> sends a copy of each backup to another place, such as a USB stick.</li>
      <li><b>Save a backup as…</b> and <b>Restore from a file…</b> move everything to another computer.</li>
      <li>Restoring replaces all your data. Telemetry first saves what you have now, so you can always go back.</li>
    </ul>
    <p>Your theme and units are not in a backup.</p>`,
  },
  {
    id: 'updates',
    title: 'Updates',
    route: 'settings/updates',
    note: 'Telemetry tells you when there is a new version. It never installs anything by itself.',
    words: 'update version download new release check skip',
    related: ['backups'],
    body: `<p>A window shows a new version with what is new in it. <b>Skip this version</b> keeps it away until the next one. <b>Check now</b> looks straight away, and you can switch the automatic check off.</p>
    <p>Telemetry only asks for the newest version. Nothing about you or your cars is sent, and your data stays when you update.</p>`,
  },
];
