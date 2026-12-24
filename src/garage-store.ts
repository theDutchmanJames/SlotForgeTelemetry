import fs from 'node:fs';
import crypto from 'node:crypto';
import { atomicWrite } from './data-files.ts';
import { motor } from '../renderer/motor-model.ts';
import type { MotorValues } from '../renderer/motor-model.ts';
// Telemetry's own garage: cars that are not in Paddock, tracks with their lanes, and your motors.
// Paddock remains the owner of its cars; those are cached separately by paddock-local.ts.

const ID=/^[A-Za-z0-9_-]{1,100}$/,MAX_CARS=500,MAX_TRACKS=200,MAX_MOTORS=500,MAX_BYTES=4*1024*1024;
function check(ok: unknown,message: string): asserts ok{if(!ok)throw Error(message);}
function text(v: unknown,name: string,max: number,required=true){check(typeof v==='string'&&v.length<=max,`${name} must be text of at most ${max} characters.`);const s=v.trim();check(!required||s,`Enter a ${name.toLowerCase()}.`);return s;}
const key=(s: string)=>s.trim().toLowerCase();
// What the page sent (or a record from the file): unchecked until the check() calls below.
function car(input: any){
 check(input&&typeof input==='object','Enter a car.');
 return {name:text(input.name,'Car name',200),maker:text(input.maker??'','Maker',200,false),raceClass:text(input.raceClass??'','Class',100,false),notes:text(input.notes??'','Notes',2000,false)};
}
// What the page sent (or a record from the file): unchecked until the check() calls below.
function track(input: any){
 check(input&&typeof input==='object','Enter a track.');
 check(Array.isArray(input.lanes)&&input.lanes.length>=1&&input.lanes.length<=64,'A track needs 1 to 64 lanes.');
 const seen=new Set(),lanes=input.lanes.map((l: any /* one unchecked lane row */)=>{check(Number.isInteger(l?.lane)&&l.lane>=1&&l.lane<=64&&!seen.has(l.lane),'Lanes must be distinct numbers from 1 to 64.');seen.add(l.lane);check(l.lengthM===null||Number.isFinite(l.lengthM)&&l.lengthM>0&&l.lengthM<=100000,'Lane length must be positive metres, or left blank.');return {lane:l.lane,lengthM:l.lengthM};}).sort((a: GarageTrack['lanes'][number],b: GarageTrack['lanes'][number])=>a.lane-b.lane);
 return {name:text(input.name,'Track name',200),lanes,notes:text(input.notes??'','Notes',2000,false)};
}
// Parsed JSON (the garage file or a backup), checked here before it is trusted.
function validate(data: any): GarageData{
 check(data?.version===1&&Array.isArray(data.cars)&&Array.isArray(data.tracks),'Invalid garage file.');
 data.motors??=[]; // Files from before 0.18 have no motors; older versions of Telemetry keep the list as it is.
 check(Array.isArray(data.motors),'Invalid garage file.');
 check(data.cars.length<=MAX_CARS&&data.tracks.length<=MAX_TRACKS&&data.motors.length<=MAX_MOTORS,'Garage limit reached.');
 for(const [list,clean,label] of [[data.cars,car,'car'],[data.tracks,track,'track'],[data.motors,motor,'motor']]){
  const ids=new Set(),names=new Set();
  for(const r of list){check(ID.test(r?.id)&&!ids.has(r.id)&&Number.isFinite(Date.parse(r.createdAt))&&Number.isFinite(Date.parse(r.updatedAt)),'Invalid '+label+' record.');ids.add(r.id);
   const v=clean(r);check(!names.has(key(v.name)),'Two '+label+'s share the name “'+v.name+'”.');names.add(key(v.name));Object.assign(r,v);}
 }
 return data;
}
// The stored garage file (garage-v1.json), as validate() leaves it.
interface GarageCar {id:string;createdAt:string;updatedAt:string;name:string;maker:string;raceClass:string;notes:string}
interface GarageTrack {id:string;createdAt:string;updatedAt:string;name:string;lanes:{lane:number;lengthM:number|null}[];notes:string}
interface GarageMotor extends MotorValues {id:string;createdAt:string;updatedAt:string}
interface GarageData {version:1;cars:GarageCar[];tracks:GarageTrack[];motors:GarageMotor[]}
type Kind='cars'|'tracks'|'motors';
class GarageStore{
 declare file:string;declare data:GarageData;declare error:string;
 constructor(file: string){this.file=file;this.data={version:1,cars:[],tracks:[],motors:[]};this.error='';
  try{if(fs.existsSync(file)){check(fs.statSync(file).size<=MAX_BYTES,'Garage file too large.');this.data=validate(JSON.parse(fs.readFileSync(file,'utf8')));}}
  catch{this.error='The garage file could not be read. It is kept untouched; export it before choosing Reset garage.';}
 }
 view(){return {data:this.data,error:this.error};}
 // input: what the page sent, checked by clean() (and its id against the list).
 upsert(kind: Kind,input: any,clean: typeof car|typeof track|typeof motor){
  check(!this.error,this.error);const value=clean(input),now=new Date().toISOString(),list=this.data[kind],old=input.id?list.find(r=>r.id===input.id):null;
  check(!input.id||old,'This entry was removed. Reopen the garage.');
  check(!list.some(r=>r.id!==old?.id&&key(r.name)===key(value.name)),`“${value.name}” already exists.`);
  const record={id:old?.id||crypto.randomUUID(),createdAt:old?.createdAt||now,updatedAt:now,...value};
  this.persist({...this.data,[kind]:[...list.filter(r=>r.id!==record.id),record].sort((a,b)=>a.name.localeCompare(b.name))});
  return {...this.view(),savedId:record.id};
 }
 saveCar(input: unknown){return this.upsert('cars',input,car);}
 saveTrack(input: unknown){return this.upsert('tracks',input,track);}
 saveMotor(input: unknown){return this.upsert('motors',input,motor);}
 remove(kind: Kind,id: string){check(!this.error,this.error);check(['cars','tracks','motors'].includes(kind)&&this.data[kind].some(r=>r.id===id),'Entry not found.');this.persist({...this.data,[kind]:this.data[kind].filter(r=>r.id!==id)});return this.view();}
 reset(){check(this.error,'The garage can be read; there is nothing to recover.');const backup=this.file+'.unreadable-'+Date.now();if(fs.existsSync(this.file))fs.renameSync(this.file,backup);this.data={version:1,cars:[],tracks:[],motors:[]};this.error='';return {...this.view(),backup};}
 persist(next: GarageData){
  validate(structuredClone(next));const text=JSON.stringify(next);check(Buffer.byteLength(text)<=MAX_BYTES,'Garage file too large.');
  try{atomicWrite(this.file,text);}
  catch(e){throw Error('Could not save the garage. Nothing was changed. '+(e as Error).message);}
  this.data=next;
 }
}
export { GarageStore, validate, car, track };
