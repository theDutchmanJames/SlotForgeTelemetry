// Help: getting started.
/** One help article: what the Help window lists, searches and shows. */
export interface HelpArticle {
  id: string;
  title: string;
  note: string; // one line in plain words
  words: string; // extra search words
  related?: string[]; // ids of the articles it leads to
  route?: string; // the page it explains, as in the address (bench, logbook/setups …)
  row?: string; // the Bench row it explains: its folder's data-folder
  calc?: string; // its explanation in Settings → Calculations explained
  body: string; // HTML, with only the classes help-list, help-howto and help-tip
}
export const START: HelpArticle[] = [
  {
    id: 'first-setup',
    title: 'Your first setup',
    note: 'Enter your gears and tyres, save the setup, drive a run, change one thing and drive again. Telemetry shows what the change did.',
    words: 'start begin tutorial guide quick steps how new first beginner',
    related: ['bench', 'track', 'laps', 'feedback'],
    body: `<ol class="help-howto">
      <li>On the <b>Bench</b>, choose <b>Load example</b> to look around, or start with your own car. Type the <b>Pinion</b> and <b>Driven gear</b> teeth and the <b>Fitted outside diameter</b> of the rear tyres.</li>
      <li>Add the motor's RPM and torque when you know them. Top speed appears with the RPM. Leave anything you are not sure of empty: the results that need it show a dash, and the rest still work.</li>
      <li>Pick the <b>Car</b>, or add it with <b>Manage cars</b>, then choose <b>Save setup</b>.</li>
      <li>On <b>Track</b>, pick the car, track and lane, type the laps of your first run and save it. This is your baseline.</li>
      <li>Change <b>one</b> thing, such as the pinion, and drive again. The new column says how much quicker or slower it was.</li>
      <li>The <b>Logbook</b> keeps every run, with what you changed between them.</li>
    </ol>
    <p class="help-tip"><b>Tip:</b> change one thing at a time. With two changes in one run, nobody can tell which one did it.</p>`,
  },
  {
    id: 'finding-way',
    title: 'Finding your way',
    note: 'Telemetry is built around the car you are working on. Its name is at the top left, its places are next to it.',
    words: 'menu navigation header car switcher places status light dark cog f1 help keyboard',
    related: ['bench', 'track', 'laps', 'garage'],
    body: `<ul class="help-list">
      <li><b>The car</b>, at the top left: click it to switch to another car (its latest saved setup opens, after asking) or to see all cars and setups.</li>
      <li><b>Bench</b>: change the car and see what it does.</li>
      <li><b>Track</b>: today's runs, and the next one.</li>
      <li><b>Logbook</b>: every run the car has done, and your saved setups in depth.</li>
      <li><b>Driver Feedback</b>: start from a problem and work through the steps to solve it.</li>
      <li><b>Garage</b>: every car, setup and track. Open it from the car's menu.</li>
      <li><b>The cog</b>, at the top right: Settings.</li>
    </ul>
    <h4>Help on every page</h4>
    <p><b>? Help</b> beside a page's name, or <b>F1</b>, opens the help for that page at the right, so you can keep working. Press F1 again, or Esc, to close it. On the Bench, F1 explains the row you are typing in. The <b>?</b> in the top bar opens every guide.</p>`,
  },
  {
    id: 'saving',
    title: 'Saving and files',
    note: 'Your work on the Bench is kept as you type. Save the setup as well, to have it in the Garage and the Logbook.',
    words: 'save copy export import json file draft keep print sheet pdf workspace',
    related: ['bench', 'garage', 'backups'],
    body: `<ul class="help-list">
      <li><b>Save setup</b> puts the Bench in your Garage, or updates the saved setup you opened.</li>
      <li><b>Save as copy</b> keeps the old one and saves a new one beside it. Use it before you try a change.</li>
      <li><b>Export file</b> and <b>Open file</b> move one setup to another computer or to a friend.</li>
      <li><b>Setup sheet</b> downloads one page with the whole setup, to print or save as PDF.</li>
    </ul>
    <p>Everything stays on this computer. Telemetry makes backups by itself; see <b>Backups</b>.</p>`,
  },
];
