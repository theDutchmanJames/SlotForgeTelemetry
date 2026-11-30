// How the page writes calculated numbers: a nonzero result never looks like zero. Pure, so tests can load it in Node.
// Formatters are reused: toLocaleString with options builds a new one for every number shown.
export const performanceFormats=new Map<string|number,Intl.NumberFormat>();
export function performanceFormat(key: string|number,options: Intl.NumberFormatOptions){let f=performanceFormats.get(key);if(!f)performanceFormats.set(key,f=new Intl.NumberFormat('en-GB',options));return f;}
export function performanceNumber(n: number|null|undefined,d=2){
  if(!Number.isFinite(n))return '—';
  // A nonzero result must not look like zero just because its unit is small. (n is a number here: Number.isFinite above.)
  return n!==0&&Math.abs(n as number)<10**(-d)?performanceFormat('sci',{notation:'scientific',maximumFractionDigits:2}).format(n as number):performanceFormat(d,{maximumFractionDigits:d}).format(n as number);
}
