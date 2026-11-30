import * as P from './performance-model.ts';
import * as T from './telemetry-model.ts';
import * as M from './magnetic-model.ts';
import * as W from './workshop-model.ts';
import * as H from './chassis-model.ts';
import * as X from './chassis-test-model.ts';
import * as A from './prediction-model.ts';

  /** A setup's values, as text. */
  export type Setup = Record<string, string>;
  const EXAMPLE: Setup = { name: 'Example · 21,500 RPM / 9:27', pinion: '9', gear: '27', ratedRpm: '21500', ratedVoltage: '12', motorTorque: '285', torqueVoltage: '12', torqueType: 'Stall', motorType: 'Brushed DC', rearDiameter: '20', tyreMode: 'diameter', rimDiameter: '16', tyreThickness: '2' };
  Object.assign(EXAMPLE, T.defaults(), M.defaults(), W.defaults(), H.defaults(), X.defaults(), A.defaults(), { carRef: '' });
  const blank = (): Setup => ({ ...P.blank(), ...T.defaults(), ...M.defaults(), ...W.defaults(), ...H.defaults(), ...X.defaults(), ...A.defaults(), name: '', carRef: '', pinion: '', gear: '', tyreMode: 'diameter', rimDiameter: '', tyreThickness: '' });
  // Optional garage car: "local:<id>" or "paddock:<database>:<car>". Older files have none; older apps ignore it.
  const CAR_REF = /^(?:local:[A-Za-z0-9_-]{1,100}|paddock:[A-Za-z0-9_-]{1,100}:[A-Za-z0-9_-]{1,100})$/;
  function diameter(input: Setup) {
    if (input.tyreMode !== 'rim') return P.positive(input.rearDiameter, 1000);
    const rim = P.positive(input.rimDiameter, 1000), thickness = P.positive(input.tyreThickness, 500);
    const value = rim !== null && thickness !== null ? rim + 2 * thickness : null;
    return value !== null && value <= 1000 ? value : null;
  }
  function inputOf(setup: Setup): Setup {
    const d = diameter(setup);
    return { ...setup, rearDiameter: d === null ? '' : String(d) };
  }
  // any: a setup from a file or from the page, checked field by field before use
  function cleanSetup(data: any): Setup {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('This setup is not valid.');
    const out: Setup = { ...blank(), ...P.baseline({ ...P.blank(), ...data }), ...T.clean(data), ...M.clean(data), ...W.clean(data), ...H.clean(data), ...X.clean(data), ...A.clean(data) };
    if (typeof data.name !== 'string' || data.name.length > 100) throw Error('Setup name must be at most 100 characters.');
    out.name = data.name;
    const carRef = data.carRef ?? '';
    if (typeof carRef !== 'string' || (carRef !== '' && !CAR_REF.test(carRef))) throw Error('This setup names an invalid garage car.');
    out.carRef = carRef;
    if (!['diameter', 'rim'].includes(data.tyreMode)) throw Error('Choose a tyre measurement method.');
    out.tyreMode = data.tyreMode;
    for (const [key, max] of [['rimDiameter', 1000], ['tyreThickness', 500]] as [key: 'rimDiameter' | 'tyreThickness', max: number][]) {
      const value = data[key] ?? '';
      if (typeof value !== 'string' || value.length > 32 || (value !== '' && P.positive(value, max) === null)) throw Error('Enter a positive number for ' + (key === 'rimDiameter' ? 'rim diameter.' : 'tyre thickness.'));
      out[key] = value === '' ? '' : String(P.positive(value, max));
    }
    if (out.tyreMode === 'rim' && out.rimDiameter && out.tyreThickness && diameter(out) === null) throw Error('Overall tyre diameter must be at most 1,000 mm.');
    const workshopInput=inputOf(out);
    for(const key of Object.keys(W.tools)){const result=W.calculate(workshopInput,key);if(result.error)throw Error(W.tools[key].title+': '+result.error);}
    const chassis = H.calculate(out); if(chassis.error) throw Error('Chassis: ' + chassis.error);
    return out;
  }
  function decode(text: unknown) {
    if (typeof text !== 'string' || new TextEncoder().encode(text).length > 100000) throw Error('Choose a SlotForge Calculator setup file smaller than 100 KB.');
    const data = JSON.parse(text);
    if (data?.format !== 'slotforge-calculator' || data.version !== 1) throw Error('This is not a supported SlotForge Calculator setup file.');
    return { setup: cleanSetup(data.setup), reference: data.reference == null ? null : P.baseline(data.reference) };
  }
  function encode(setup: Setup, reference?: Setup | null) {
    const text=JSON.stringify({ format: 'slotforge-calculator', version: 1, setup: cleanSetup(setup), reference: reference == null ? null : P.baseline(reference) }, null, 2);
    if(new TextEncoder().encode(text).length>100000)throw Error('This setup exceeds 100 KB. Shorten notes or start a separate test setup before exporting.');
    return text;
  }
  export { EXAMPLE, blank, diameter, inputOf, cleanSetup, decode, encode, CAR_REF };
