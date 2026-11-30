const test: typeof import('node:test')=require('node:test'),assert: typeof import('node:assert/strict')=require('node:assert/strict');
const T: typeof import('../renderer/telemetry-model.ts')=require('../renderer/telemetry-model.ts'),C: typeof import('../renderer/calculator-model.ts')=require('../renderer/calculator-model.ts'),P: typeof import('../renderer/performance-model.ts')=require('../renderer/performance-model.ts');
const example=()=>({...C.EXAMPLE,totalWeight:'80',ballast:'20',frontWeight:'32',rearWeight:'48',efficiency:'80',motorPercent:'50'});
const close=(a: number|null|undefined,b: number|null)=>assert.ok(Math.abs(a!-b!)<1e-8,`${a} != ${b}`);
test('mass units, speed-dependent acceleration, efficiency and ballast',()=>{
  const s=example(),m=T.calculate(s);
  close(m.powerToWeight,P.calculate(s).peakPowerW!/0.08);
  close(m.acceleration,8.38468575*0.5*0.8/0.08);
  close(m.loadedAcceleration!/m.acceleration!,0.8);
  close(m.loadedPowerToWeight!/m.powerToWeight!,0.8);
  close(T.calculate({...s,motorPercent:'100'}).acceleration,0);
  close(T.calculate({...s,efficiency:'0'}).acceleration,0);
  assert.equal(T.calculate({...s,motorType:'Brushless'}).acceleration,null);
  assert.equal(T.calculate({...s,torqueVoltage:'14'}).acceleration,null);
});
test('weight distribution, scale fallback, mismatch and missing data',()=>{
  const s=example(),m=T.calculate(s);close(m.frontPercent,40);close(m.rearPercent,60);
  assert.equal(T.calculate({...s,totalWeight:''}).massG,80);
  assert.equal(T.calculate({...s,totalWeight:'90'}).massMismatch,true);
  assert.equal(T.calculate({...s,frontWeight:'0',rearWeight:'80'}).frontPercent,0);
  assert.equal(T.calculate(C.blank()).acceleration,null);
  assert.equal(T.calculate({...s,totalWeight:'',frontWeight:'0',rearWeight:'0'}).massG,null);
});
test('tyre wear changes speed, force, rollout and rear height',()=>{
  const m=T.calculate({...example(),wornDiameter:'19'});
  close(m.worn!.speedKmh!/m.motor.speedKmh!,19/20);close(m.worn!.forceN!/m.motor.forceN!,20/19);close(m.rideHeightChange,-0.5);
  assert.equal(T.calculate({...example(),wornDiameter:'21'}).worn,null);
});
test('gear search finds exact rollout and bounds results',()=>{
  const m=T.gears({...example(),targetRollout:String(Math.PI*20/3)});
  assert.equal(m.count,65);assert.equal(m.rows.length,20);close(m.rows[0].error,0);
  for(let i=1;i<m.rows.length;i++)assert.ok(Math.abs(m.rows[i].error!)>=Math.abs(m.rows[i-1].error!));
  assert.equal(T.gears({...example(),pinionMin:'12',pinionMax:'8'}).count,0);
  assert.equal(T.gears({...example(),pinionMin:'1.5'}).count,0);
  assert.equal(T.gears({...example(),pinionMax:'1000'}).count,0);
});
test('gear chart covers the full range, agrees with the single-setup model and marks the current gearing',()=>{
  const s=example(),c=T.gearChart(s);
  assert.deepEqual(c.pinions,[8,9,10,11,12]);assert.equal(c.gears.length,13);assert.equal(c.gears[0],24);assert.equal(c.truncated,false);
  assert.deepEqual(c.current,{pinion:9,gear:27});
  const cell=c.cells[1][3];assert.deepEqual([cell.pinion,cell.gear],[9,27]);close(cell.rollout,P.calculate(s).rollout);close(cell.errorPercent,0);
  const other=c.cells[4][12];close(other.ratio,36/12);close(other.speedKmh,P.calculate({...s,pinion:'12',gear:'36'}).speedKmh);
  close(T.gearChart({...s,targetRollout:'20'}).cells[1][3].errorPercent,(Math.PI*20/3-20)/20*100);
  assert.equal(c.extended,false);
});
test('gear chart always includes the current gearing, even outside the Gear finder ranges',()=>{
  const c=T.gearChart({...example(),pinion:'13',gear:'40'});
  assert.equal(c.extended,true);assert.deepEqual(c.pinions,[8,9,10,11,12,13]);assert.equal(c.gears.at(0),24);assert.equal(c.gears.at(-1),40);
  assert.ok(c.cells.flat().some(x=>x.pinion===13&&x.gear===40));
  const capped=T.gearChart({...example(),pinion:'60',gear:'27',pinionMin:'8',pinionMax:'12'});
  assert.equal(capped.pinions.length,T.CHART_LIMIT.pinions);assert.equal(capped.pinions.at(-1),60,'a capped chart still shows the current pinion');assert.equal(capped.truncated,true);
});
test('gear chart rejects invalid ranges and caps large ones visibly',()=>{
  assert.equal(T.gearChart({...example(),pinionMin:'12',pinionMax:'8'}).cells.length,0);
  assert.equal(T.gearChart({...example(),gearMin:'2.5'}).cells.length,0);
  const big=T.gearChart({...example(),pinionMin:'1',pinionMax:'100',gearMin:'1',gearMax:'200'});
  assert.equal(big.pinions.length,T.CHART_LIMIT.pinions);assert.equal(big.gears.length,T.CHART_LIMIT.gears);assert.equal(big.truncated,true);
  assert.equal(T.gearChart({...C.blank(),pinionMin:'8',pinionMax:'9',gearMin:'20',gearMax:'21'}).cells[0][0].rollout,null);
});
test('measured speed and scale conversion remain independent of motor specs',()=>{
  const m=T.calculate({...C.blank(),trackLength:'20',lapTime:'5',scaleFactor:'32'});close(m.lapSpeed,14.4);close(m.scaleSpeed,460.8);
  assert.equal(T.calculate({...C.blank(),trackLength:'20',lapTime:'0'}).lapSpeed,null);
});
test('new inputs round trip and old files receive safe defaults',()=>{
  const s={...example(),wheelbase:'80',ballastPosition:'60',gearDiameter:'18'};assert.deepEqual(C.decode(C.encode(s,null)).setup,s);
  const old={...s};for(const k of Object.keys(T.fields))delete (old as Record<string,string>)[k];
  const restored=C.decode(JSON.stringify({format:'slotforge-calculator',version:1,setup:old})).setup as Record<string,string>;
  assert.equal(restored.totalWeight,'');assert.equal(restored.efficiency,'100');
  for(const key of ['wheelbase','ballastPosition','gearDiameter'])assert.equal(restored[key],'');
  for(const bad of [{totalWeight:'0'},{ballast:'-1'},{efficiency:'101'},{pinionMin:'2.5'},{gearMin:'40',gearMax:'30'},{lapTime:'NaN'},{wheelbase:'0'},{ballastPosition:'-1'},{ballastPosition:'81'},{gearDiameter:'0'}] as Record<string,string>[])assert.throws(()=>C.encode({...s,...bad},null));
});

test('ballast placement conserves total load and moments, including axle endpoints',()=>{
  const s={...example(),wheelbase:'80',ballastPosition:'60'},m=T.calculate(s);
  close(m.cg,48);close(m.ballastFront,37);close(m.ballastRear,63);close(m.ballastCg,50.4);
  close(m.ballastFrontPercent,37);close(m.ballastRearPercent,63);
  for(const x of [0,20,40,60,80]){
    const p=T.calculate({...s,ballastPosition:String(x)});
    close(p.ballastFront!+p.ballastRear!,100);
    close(p.ballastRear!*80,48*80+20*x);
  }
  const zero=T.calculate({...s,ballast:'0',ballastPosition:''});close(zero.ballastCg,48);close(zero.ballastFront,32);
  const differentMass=T.calculate({...s,totalWeight:'90'});close(differentMass.ballastCg,50.4);assert.equal(differentMass.massMismatch,true);
  for(const missing of [{wheelbase:''},{frontWeight:''},{rearWeight:''},{ballastPosition:''},{ballastPosition:'81'},{frontWeight:'0',rearWeight:'0'}])assert.equal(T.calculate({...s,...missing}).ballastCg,null);
  assert.equal(T.calculate({...s,ballastPosition:'81'}).positionInvalid,true);
});

test('gear clearance separates physical gap from protrusion and requires actual diameters',()=>{
  const s={...example(),gearDiameter:'18',wornDiameter:'19'},m=T.calculate(s);
  close(m.clearance,1);close(m.wornClearance,0.5);
  close(T.calculate({...s,rearDiameter:'18',wornDiameter:''}).clearance,0);
  const clash=T.calculate({...s,rearDiameter:'17',wornDiameter:''});assert.equal(clash.clearance,null);close(clash.gearFit.interference,0.5);
  assert.equal(T.calculate({...s,gearDiameter:''}).clearance,null);
  assert.equal(T.calculate({...s,rearDiameter:''}).clearance,null);
  assert.equal(T.calculate({...s,wornDiameter:'21'}).wornClearance,null);
  const rim=C.inputOf({...s,tyreMode:'rim',rimDiameter:'16',tyreThickness:'2'});close(T.calculate(rim).clearance,1);
});

test('wheel outputs share one operating point and efficiency, independent of ballast position',()=>{
  for(const percent of ['0','50','100'])for(const efficiency of ['0','80','100']){
    const s={...example(),motorPercent:percent,efficiency},m=T.calculate(s),p=P.point(s,+percent)!;
    close(m.wheelForce,p.forceN!*(efficiency as unknown as number)/100);close(m.wheelPower,p.powerW*(efficiency as unknown as number)/100);
    close(m.wheelForce!*p.speedKmh!/3.6,m.wheelPower);close(m.acceleration,m.wheelForce!/0.08);
  }
  assert.equal(T.calculate({...example(),torqueType:'Unknown'}).wheelPower,null);
});
