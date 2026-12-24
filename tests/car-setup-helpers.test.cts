// The motor swap, a Paddock car on the Bench, Timing's laps on Track, what worked, and the tyre reminder: the models.
const test: typeof import('node:test')=require('node:test'),assert: typeof import('node:assert/strict')=require('node:assert/strict'),fs: typeof import('node:fs')=require('node:fs'),os: typeof import('node:os')=require('node:os'),path: typeof import('node:path')=require('node:path');
const M: typeof import('../renderer/motor-model.ts')=require('../renderer/motor-model.ts'),F: typeof import('../renderer/car-fill-model.ts')=require('../renderer/car-fill-model.ts'),W: typeof import('../renderer/tyre-watch-model.ts')=require('../renderer/tyre-watch-model.ts');
const T: typeof import('../renderer/trackday-model.ts')=require('../renderer/trackday-model.ts'),P: typeof import('../renderer/pace-wall-model.ts')=require('../renderer/pace-wall-model.ts'),C: typeof import('../renderer/calculator-model.ts')=require('../renderer/calculator-model.ts'),R: typeof import('../renderer/performance-model.ts')=require('../renderer/performance-model.ts');
const {GarageStore,validate}: typeof import('../src/garage-store.ts')=require('../src/garage-store.ts'),L: typeof import('../renderer/manual-laps-model.ts')=require('../renderer/manual-laps-model.ts'),{ManualLapsStore}: typeof import('../src/manual-laps-store.ts')=require('../src/manual-laps-store.ts');
const temp=(t: import('node:test').TestContext)=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'telemetry-helpers-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;};
const near=(a: number|null|undefined,b: number,e=1e-9)=>assert.ok(typeof a==='number'&&Math.abs(a-b)<=e,`${a} is not ${b}`);
const slotit=M.motor({name:'Slot.it 21.5k',ratedRpm:'21500',ratedVoltage:'12',motorTorque:'160',torqueVoltage:'12',torqueType:'Stall',motorType:'Brushed DC',weight:'17'});
const nsr=M.motor({name:'NSR 25k',ratedRpm:'25000',ratedVoltage:'12',motorTorque:'285',torqueVoltage:'12',torqueType:'Stall',motorType:'Brushed DC',weight:'20.5'});
const bench={...C.EXAMPLE,...Object.fromEntries(M.RATINGS.map(k=>[k,slotit[k]])),pinion:'9',gear:'27'};

test('another motor: the pinions that keep the speed, keep the pull and share the gain',()=>{
 const r=M.swap(bench,nsr);assert.ok(r.ready);
 near(r.speedPinion,9*21500/25000);near(r.pullPinion,9*285/160);near(r.between,Math.sqrt(9*21500/25000*9*285/160));assert.equal(r.suggested,11);
 const row=(p: number)=>r.rows.find(x=>x.pinion===p)!;assert.deepEqual([row(8).tags,row(16).tags,row(11).tags,row(9).tags],[['speed'],['pull'],['between'],['now']]);
 // The table is what the Bench calculates once the motor and pinion are on it.
 const before=R.calculate(bench),after=R.calculate({...bench,...Object.fromEntries(M.RATINGS.map(k=>[k,nsr[k]])),pinion:'11'});
 near(row(11).speed,(after.speedKmh!/before.speedKmh!-1)*100);near(row(11).pull,(after.forceN!/before.forceN!-1)*100,1e-6);near(row(11).speedKmh,after.speedKmh!);
 // Another driven gear moves the pinions with it; without a tyre the shares are the same.
 const bigger=M.swap(bench,nsr,'30');assert.ok(bigger.ready);near(bigger.speedPinion,r.speedPinion!*30/27);
 const bare=M.swap({...bench,rearDiameter:''},nsr);assert.ok(bare.ready);near(bare.rows.find(x=>x.pinion===11)!.speed,row(11).speed!);assert.equal(bare.rows[0].speedKmh,null);
});
test('another motor: nothing is compared across voltages or kinds of torque',()=>{
 const volts=M.swap(bench,{...nsr,ratedVoltage:'14.8'});assert.ok(volts.ready);assert.equal(volts.speedPinion,null);assert.equal(volts.suggested,16);assert.match(volts.notes.join(),/different voltages/);
 const kind=M.swap(bench,{...nsr,torqueType:'Rated running'});assert.ok(kind.ready);assert.equal(kind.pullPinion,null);assert.equal(kind.suggested,8);assert.match(kind.notes.join(),/same known kind/);
 assert.equal(M.swap(bench,{...nsr,ratedRpm:'',motorTorque:''}).ready,false);assert.equal(M.swap({...bench,pinion:''},nsr).ready,false);assert.equal(M.swap(bench,nsr,'x').ready,false);
 const wild=M.swap(bench,{...nsr,ratedRpm:'100',motorTorque:'90000'});assert.ok(wild.ready&&wild.truncated&&wild.rows.length===20);
});
test('the fitted motor is found by its ratings, and the car weight follows both motor weights',()=>{
 const list=[{...slotit,id:'a'},{...nsr,id:'b'},{...M.motor({name:'No figures'}),id:'c'}];
 assert.deepEqual(M.fitted(list,bench).map(m=>m.id),['a']);assert.deepEqual(M.fitted(list,{...bench,ratedRpm:'21000'}),[]);assert.deepEqual(M.fitted(list,C.blank()),[]);
 assert.equal(M.weightAfter('80',slotit,nsr),83.5);assert.equal(M.weightAfter('',slotit,nsr),null);assert.equal(M.weightAfter('80',null,nsr),null);assert.equal(M.weightAfter('80',{...slotit,weight:''},nsr),null);
 for(const bad of [{name:' '},{name:'x',weight:'-1'},{name:'x',ratedRpm:'fast'},{name:'x',torqueType:'Peak'},null])assert.throws(()=>M.motor(bad));
});
test('motors are kept in the garage file, next to the cars and tracks of older files',t=>{
 const file=path.join(temp(t),'garage.json');fs.writeFileSync(file,JSON.stringify({version:1,cars:[],tracks:[]}));
 const g=new GarageStore(file);assert.equal(g.error,'');assert.deepEqual(g.data.motors,[]);
 const saved=g.saveMotor(nsr);assert.throws(()=>g.saveMotor({name:'nsr 25K'}),/already exists/);g.saveCar({name:'Club GT'});
 const again=new GarageStore(file);assert.equal(again.data.motors[0].motorTorque,'285');assert.equal(again.data.motors[0].weight,'20.5');assert.equal(again.data.cars.length,1);
 again.remove('motors',saved.savedId);assert.equal(new GarageStore(file).data.motors.length,0);
 assert.throws(()=>validate({version:1,cars:[],tracks:[],motors:{}}));
});
test('a Paddock car: plain values are read, the rest is named and never guessed',()=>{
 assert.equal(F.read('20,5 mm',['mm']),20.5);assert.equal(F.read('21,500 rpm',['rpm'],true),21500);assert.equal(F.read('25k',['rpm'],true),25000);assert.equal(F.read('21.500',['rpm'],true),21500);
 for(const s of ['','about 20','20-21','-3','1e3','0'])assert.equal(F.read(s,['mm']),null,s);
 const r=F.fill({pinion:'11',gear:'28t',ratedRpm:'25000',ratedVoltage:'12',motorTorque:'285 g',torqueType:'stall',motorType:'Brushed DC',rearDiameter:'19.8',weight:'light'},bench);
 assert.deepEqual(r.unread,[{label:'Car weight',value:'light'}]);assert.deepEqual(r.changes.map(v=>[v.field,v.after]),[['pinion','11'],['gear','28'],['ratedRpm','25000'],['motorTorque','285'],['torqueVoltage',''],['rearDiameter','19.8']]);
 const next=F.apply({...bench,tyreMode:'rim'},r.changes);assert.equal(next.tyreMode,'diameter');assert.equal(bench.pinion,'9','the Bench itself is not touched');C.cleanSetup(next);
 // Another speed or torque without its voltage: the Bench's voltage and torque kind belong to the old motor.
 assert.deepEqual(F.fill({ratedRpm:'30000',motorTorque:'300'},bench).changes.map(v=>[v.field,v.after]),[['ratedRpm','30000'],['ratedVoltage',''],['motorTorque','300'],['torqueVoltage',''],['torqueType','Unknown']]);
 assert.deepEqual(F.fill({ratedRpm:'21500',motorTorque:'160'},bench).changes,[]);
 // A measured speed only when Paddock has no rating; a tooth count must be whole; a tyre must fit 1:32.
 assert.equal(F.fill({measuredRpm:'20800',measuredVoltage:'12'},bench).changes[0].after,'20800');assert.equal(F.fill({ratedRpm:'21500',measuredRpm:'20800'},bench).changes.length,0);
 assert.equal(F.fill({pinion:'9.5',rearDiameter:'200'},bench).unread.length,2);assert.deepEqual(F.fill(null,bench).values,[]);
});
const lap=(number: number,durationMs: number,extra={})=>({number,durationMs,valid:true,pit:false,stintId:'s1',heatId:'h1',recordEligible:true,...extra});
test('Timing: today’s runs are offered, the chosen lane first; laps keep their marks',()=>{
 const now=new Date(2026,11,24,15),at=(h: number,d=24)=>new Date(2026,11,d,h).toISOString(),run=(id: string,lane: number,startedAt: string,extra={})=>({id,car:'Club GT',track:'Home',lane,startedAt,laps:[lap(1,10000)],...extra});
 const ctx={car:'club gt',track:'HOME',lane:2},list=[run('late',1,at(14)),run('mine',2,at(12)),run('old',2,at(12,23)),run('typed',2,at(13),{entryKind:'manual'}),run('undated',2,at(13),{dateUnknown:true}),run('empty',2,at(13),{laps:[]})];
 assert.deepEqual(T.timingRuns(list,ctx,now).map(r=>r.id),['mine','late']);
 const one=T.timingLaps({laps:[lap(3,10000),lap(4,30000,{pit:true}),lap(5,9900,{valid:false})]});assert.equal(one.sequenceConfirmed,true);assert.deepEqual(one.laps.map(l=>[l.number,l.pit,l.valid]),[[3,false,true],[4,true,true],[5,false,false]]);
 const two=T.timingLaps({laps:[lap(1,10000),lap(2,10000),lap(1,10000,{stintId:'s2'})]});assert.equal(two.sequenceConfirmed,false);assert.deepEqual(two.laps.map(l=>l.number),[1,2,3]);
});
test('a run made from Timing’s laps keeps its link, once, through edits and restarts',t=>{
 const file=path.join(temp(t),'laps.json'),s=new ManualLapsStore(file),values=(name: string)=>({...T.session({ctx:{car:'Club GT',track:'Home',lane:1},setup:bench,laps:[{number:1,durationMs:10000,valid:true,pit:false}],sequenceConfirmed:true}),name});
 const {savedId}=s.save({values:values('Run 1'),fromRun:'imported-1'});assert.throws(()=>s.save({values:values('Run 2'),fromRun:'imported-1'}),/already saved/);
 s.save({id:savedId,revision:1,values:values('Renamed')});s.save({values:values('Typed')});
 const again=new ManualLapsStore(file);assert.equal(again.error,'');assert.deepEqual(again.data.sessions.map(r=>[r.values.name,r.fromRun]),[['Renamed','imported-1'],['Typed',undefined]]);
});
test('a Track run reads its laps from Timing: record marks, corrections and lost links',()=>{
 const imp={id:'i1',revision:1,startedAt:'2026-12-24T10:00:00.000Z',lane:2,car:'Club GT',hostId:'db',carId:'car-a',stints:['s'],laps:[lap(1,9000,{trackRecordEligible:false}),lap(2,10000)]};
 const own={id:'m1',entryKind:'manual',fromRun:'i1',revision:1,startedAt:imp.startedAt,lane:2,car:'club gt',hostId:'manual',carId:'x',notes:L.NOTE+'Heat',stints:[],laps:[lap(1,9000),lap(2,10000)]};
 type Link=Parameters<typeof L.linkImported>[0][number];const link=(...r: object[])=>L.linkImported(r as Link[]).find(v=>v.entryKind==='manual')!;
 assert.equal(link(imp,own).laps[0].trackRecordEligible,false);assert.deepEqual(link(imp,own).importedCar,{hostId:'db',carId:'car-a'});
 assert.equal(link({...imp,laps:[lap(1,9500)]},own).laps[0].durationMs,9500,'a correction arrives');
 const edited=link(imp,{...own,revision:2,laps:[lap(1,9000),lap(2,10001)]});assert.deepEqual(edited.laps.map(l=>[l.durationMs,l.recordEligible]),[[9000,false],[10001,true]]);
 assert.equal(link(imp,{...own,fromRun:''}).fromRun,'i1','a link dropped by an older version is found again');
 assert.equal(link({...imp,lane:1},{...own,fromRun:''}).fromRun,'');assert.equal(link(imp,{...own,fromRun:'',notes:''}).fromRun,'');assert.equal(link(own).laps[0].durationMs,9000,'without the import the saved laps stay');
});
const wall=(id: string,day: number,ms: number,technical: Record<string,string>,extra={})=>({id,car:'Club GT',track:'Home',lane:1,driver:'Alex',startedAt:new Date(2026,10,day).toISOString(),configuration:{technical},laps:Array.from({length:5},(_,i)=>lap(i+1,ms)),...extra});
const lessons=(runs: ReturnType<typeof wall>[])=>P.lessons(P.lines(runs as unknown as Parameters<typeof P.lines>[0]));
test('what worked: the same change is added up whichever way it was made',()=>{
 const t=(pinion: string,weight='80')=>({pinion,gear:'27',weight});
 const r=lessons([wall('1',1,10000,t('9')),wall('2',2,9800,t('11')),wall('3',3,10000,t('9')),wall('4',4,9990,t('11')),wall('5',5,9700,t('11','74')),wall('6',6,9500,t('11','70'))]);
 const [pinion,weight]=r.list;assert.deepEqual([pinion.name,pinion.better,pinion.other,pinion.tries,pinion.quicker,pinion.same,pinion.slower,pinion.typical],['pinion','11','9',3,2,1,0,-200]);
 assert.deepEqual([weight.direction,weight.tries,weight.quicker,weight.typical],['less',2,2,-245]);
});
test('20.0 and 20 are the same size, not a change',()=>{assert.deepEqual(P.changes(wall('1',1,1,{rearDiameter:'20.0',pinion:'9'}) as unknown as Parameters<typeof P.changes>[0],wall('2',2,1,{rearDiameter:'20',pinion:'10'}) as unknown as Parameters<typeof P.changes>[0]).map(c=>c.name),['pinion']);});
test('what worked: unclear pairs are left out and counted',()=>{
 const r=lessons([wall('1',1,10000,{pinion:'9',gear:'27'}),wall('2',2,9800,{pinion:'11',gear:'28'}),wall('3',3,9700,{pinion:'10',gear:'28'},{driver:'Sam'}),wall('4',4,9700,{pinion:'9',gear:'28'},{driver:'Sam',laps:[lap(1,9000)]})]);
 assert.deepEqual([r.list.length,r.several,r.drivers,r.few],[0,1,1,1]);
});
test('tyre reminder: laps count from the first run with this size, or from “still this size”',()=>{
 const run=(day: number,laps: number,rearDiameter?: string,car='Club GT',entryKind='manual')=>({car,entryKind,startedAt:new Date(2026,10,day).toISOString(),laps:Array(laps).fill(0),configuration:{technical:(rearDiameter?{rearDiameter}:{}) as Record<string,string>}});
 const runs=[run(1,50,'20.2'),run(2,40),run(3,30,'20'),run(4,20),run(5,10,'20.0'),run(6,99,'20','Other')];
 assert.equal(W.lapsSince(runs,'club gt',20),60);assert.equal(W.lapsSince(runs,'Club GT',19.8),null,'never driven at this size');assert.equal(W.lapsSince(runs,'Club GT',20.2),null);
 assert.equal(W.lapsSince(runs,'Club GT',20,{at:new Date(2026,10,4,12).toISOString(),diameter:20}),10);assert.equal(W.lapsSince(runs,'Club GT',20,{at:new Date(2026,10,4,12).toISOString(),diameter:20.2}),60);
 assert.equal(W.lapsSince([...runs,run(7,5,'20.2','Club GT','')],'Club GT',20),65,'the size in Paddock is not a measurement');
 near(W.wearRate('0, 20.4\n500, 20.2'),0.0004);assert.equal(W.wearRate('0, 20.4'),null);assert.equal(W.wearRate(''),null);
 const setup={...C.EXAMPLE,rearDiameter:'20',gearDiameter:'19.9',tyreHistory:'0, 20.4\n100, 20.3'};
 assert.equal(W.watch(C.EXAMPLE,runs,'Club GT',250)!.level,'fine');assert.equal(W.watch(C.EXAMPLE,runs,'Club GT',60)!.level,'measure');assert.equal(W.watch(C.EXAMPLE,runs,'',60),null);
 const soon=W.watch(setup,runs,'Club GT',100)!;near(soon.estimate,19.94);assert.equal(soon.lapsLeft,40);assert.equal(soon.limitIsGear,true);assert.equal(soon.level,'measure');
 assert.equal(W.watch({...setup,tyreMinimum:'19.95'},runs,'Club GT',100)!.level,'limit');
});
