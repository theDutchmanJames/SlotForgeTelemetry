// Help: Track, and Driver Feedback.
import type { HelpArticle } from './start.ts';
export const TRACK: HelpArticle[] = [
  {
    id: 'track',
    title: 'A day at the track',
    route: 'track',
    note: 'One column for each run of the day, and the next run at the end. Change something, drive, type the laps, and see if it helped.',
    words: 'timing import laps tyre wear reminder measure track day trackday pit board runs baseline verdict quickest stepper laps paste keep this change lane',
    related: ['laps', 'feedback', 'cars-tracks', 'first-setup'],
    body: `<ol class="help-howto">
      <li>Pick the <b>Car</b>, <b>Track</b> and lane. Cars and tracks from your Garage are suggested, with the length of each lane.</li>
      <li>Drive a few laps and type them one box at a time; Enter goes to the next box. <b>Paste a list instead</b> takes a whole run at once.</li>
      <li>Save the run. The first one is your baseline.</li>
      <li>Change the car with <b>−</b> and <b>+</b>. The Bench changes with it, and the run notes what you changed, such as "pinion 9 → 10".</li>
      <li>Drive again. While you type, you already see whether it is quicker.</li>
    </ol>
    <h4>Laps from Timing</h4>
    <p>Once Telemetry reads the shared library (<b>Settings</b>, <b>Connect to Paddock</b>), today's runs from SlotForge Timing appear in the next run. End the run in Timing, come back, pick it and choose <b>Use these laps</b>. It is saved with the setup on the Bench, and its laps count once.</p>
    <h4>Rear tyres</h4>
    <p>The line above the runs counts the laps since your rear tyre size was measured, and says when to measure again. <b>Enter new size</b> takes you to the field; <b>Still</b> with your size starts the count again. With a wear history under <b>Testing &amp; planning</b> and the gear's diameter, it also estimates the laps you have left.</p>
    <h4>On each run</h4>
    <ul class="help-list">
      <li>The large figure is the <b>typical lap</b>: the middle one of your laps. One lucky lap hardly moves it.</li>
      <li><b>How did it feel?</b> opens Driver Feedback for that run.</li>
      <li><b>Keep this change</b> appears when your quickest run had another setup than the Bench has now. It puts that setup back.</li>
    </ul>
    <p class="help-tip"><b>Tip:</b> tick <b>In the order driven, no laps missing</b> only when that is so. Telemetry then treats the laps as one unbroken stint.</p>`,
  },
];
export const FEEDBACK: HelpArticle[] = [
  {
    id: 'feedback',
    title: 'Driver Feedback',
    route: 'feedback',
    calc: 'predicted',
    note: 'Say what the car does wrong, and work through the steps until it is solved.',
    words: 'problem symptom tipping sliding deslot guide escape hopping power braking inconsistent advice fix handling',
    related: ['feedback-measure', 'track', 'weight'],
    body: `<ol class="help-howto">
      <li><b>What does the car do?</b> Pick a card, such as <b>Tipping</b> or <b>Rear sliding</b>. Pick <b>Not sure</b> when nothing fits; it helps you find out.</li>
      <li><b>Let’s find out what it does.</b> Answer what you know, and skip the rest.</li>
      <li><b>Check these first.</b> A loose part or a dirty tyre can look like a setup problem. Mark each check as <b>Looks OK</b> or <b>Problem found</b>.</li>
      <li><b>Try one thing, then drive.</b> Choose a suggestion and take it to Track for the next run.</li>
    </ol>
    <p>Afterwards, say in <b>Try &amp; learn</b> whether it helped. <b>Start over</b> clears the answers; your measurements and saved setups stay.</p>
    <p class="help-tip"><b>Good to know:</b> these are ideas to test, not a diagnosis. The track has the last word.</p>`,
  },
  {
    id: 'feedback-measure',
    title: 'Better advice with your numbers',
    route: 'feedback',
    note: 'The advice works without any measuring. With your setup and a few measurements it gets more specific.',
    words: 'your setup look deeper measurements optional centre of gravity parts outcome try learn',
    related: ['feedback', 'chassis', 'magnetic'],
    body: `<ul class="help-list">
      <li><b>Your setup</b> uses what is on the Bench, if you want it to. You never type a value twice.</li>
      <li><b>Look deeper</b> has the optional measurements. Each one says what it adds.</li>
      <li><b>Try &amp; learn</b> keeps what you tried and whether it was better, worse or no different, with the setup you had.</li>
    </ul>
    <p>When a change brings a different problem, save the first one and start a new one with the same measurements.</p>`,
  },
];
