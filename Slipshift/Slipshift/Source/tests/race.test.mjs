import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Race, DAILY, STEP, FLEET, PRIZE, dailyKey, dailyTitle, loadProfile, settle, selectCar} from '../dist/race.js';

function drive(seed, daily=true, lead=.36, duration=DAILY) {
  const r=new Race(seed,daily);
  const max=Math.ceil(duration/STEP);
  for(let i=0;i<max&&!r.result;i++){
    const wave=r.waves.find(w=>!w.passed);
    const gap=wave.pos-r.track;
    if(gap>4&&gap<r.rate*lead&&wave.safe!==r.aim)r.steer(Math.sign(wave.safe-r.aim));
    r.tick();
  }
  return r;
}
test('day keys use the local date and daily traffic repeats exactly',()=>{
  const seed=dailyKey(new Date(2026,11,14,23,59));
  assert.equal(seed,20261214);
  assert.equal(dailyTitle(seed),dailyTitle(seed));
  assert.deepEqual(new Race(seed,true).waves,new Race(seed,true).waves);
  assert.notDeepEqual(new Race(seed,true).waves,new Race(seed+1,true).waves);
});
test('idle player has time to act and the first impact ends the run exactly once',()=>{
  let crashes=0;
  const r=new Race(1,false,event=>{if(event==='crash')crashes++});
  for(let i=0;i<1200;i++)r.tick();
  assert.equal(r.result,'crash');assert.equal(crashes,1);
  assert.ok(r.elapsed>2.85&&r.elapsed<3.2);
  const points=r.score;
  r.tick();r.steer(1);
  assert.equal(points,r.score);assert.equal(r.aim,0);
});
test('input stays in bounds, and rapid double taps cross two lanes',()=>{
  const r=new Race(90);
  for(let dir of [-1,1,-1]){
    r.steer(dir);r.steer(dir);r.steer(dir);
    assert.equal(r.aim,dir);
    for(let i=0;i<60;i++){r.tick();assert.ok(Math.abs(r.lane)<=1)}
    assert.equal(r.lane,dir);
  }
});
test('left opening line picks up a coin trail and clears the first car',()=>{
  const r=new Race(72);
  r.steer(-1);for(let i=0;i<430;i++)r.tick();
  assert.equal(r.result,null);assert.equal(r.coins,4);assert.equal(r.passes,1);
  assert.equal(r.bonus,4*15+50);
});
test('slipstream risk produces more boost and bonus points than early shifts',()=>{
  const early=drive(20261214,true,.97), late=drive(20261214);
  assert.equal(early.result,'finish');assert.equal(late.result,'finish');
  assert.ok(early.misses===0&&late.misses>0);
  assert.ok(late.boosts>early.boosts&&late.score>early.score);
});
test('boost lets the player break through a pack, then properly expires',()=>{
  let events=[];
  const r=new Race(5,false,e=>events.push(e));
  r.charge(100);for(let i=0;i<120*5;i++)r.tick();
  assert.ok(events.includes('boost'));assert.ok(events.includes('smash'));assert.ok(events.includes('cool'));
  assert.equal(r.turbo,0);assert.ok(r.smashes>0);assert.ok(r.coins>=3);
});
test('20,000 generated traffic rows have a clear lane and safe pickups',()=>{
  for(let i=1;i<=100;i++){
    const r=new Race(i);r.track=10000;r.fill();
    assert.ok(r.waves.length>=200);
    for(const w of r.waves){
      assert.ok(w.cars.length>=1&&w.cars.length<=2);
      assert.equal(new Set(w.cars.map(v=>v.lane)).size,w.cars.length);
      assert.equal(w.cars.some(v=>v.lane===w.safe),false);
      assert.ok(w.coins.every(v=>v.lane===w.safe));
    }
  }
});
test('365 daily courses can be finished with normal steering',()=>{
  for(let i=1;i<=365;i++){
    const seed=dailyKey(new Date(2027,0,i));
    const run=drive(seed,true,.57);
    assert.equal(run.result,'finish','date '+seed);
    assert.equal(run.elapsed,60);
    assert.equal(run.remaining,0);
  }
});
test('the daily bonus is paid once per day, and records update independently',()=>{
  const p=loadProfile(null);
  const run=drive(20261214),again=drive(20261214,true,.97),next=drive(20261215);
  const early=new Race(20261214,true);
  for(let i=0;i<400;i++)early.tick();
  assert.equal(settle(p,early).prize,0);
  assert.equal(settle(p,run).prize,PRIZE);
  settle(p,run);
  assert.equal(p.cash,run.coins+PRIZE);
  assert.equal(settle(p,again).prize,0);
  assert.equal(p.today,Math.max(run.score,again.score));
  assert.equal(settle(p,next).prize,PRIZE);
  assert.equal(p.day,20261215);assert.equal(p.today,next.score);assert.equal(p.best,0);
  const classic=drive(12,false,.8,100);
  settle(p,classic);
  assert.equal(p.best,classic.score);assert.equal(p.today,next.score);
});
test('long endless runs maintain bounded traffic and allow late-game dodges',()=>{
  const r=drive(701,false,.5,600);
  assert.equal(r.result,null);assert.ok(r.waves.length<15);
  assert.ok(r.coins>0&&r.boosts>0);
});
test('garage rejects insufficient funds and charges only once per unlock',()=>{
  const p=loadProfile({cash:34,active:55,owned:[]});
  assert.equal(selectCar(p,1),false);assert.equal(p.cash,34);assert.equal(p.active,0);
  assert.equal(selectCar(p,-1),false);
  p.cash=FLEET[1].cost;
  assert.equal(selectCar(p,1),true);assert.equal(p.cash,0);assert.equal(p.active,1);
  selectCar(p,0);selectCar(p,1);assert.equal(p.cash,0);
  assert.deepEqual(loadProfile(JSON.parse(JSON.stringify(p))),p);
});
test('malformed saved data cannot break car selection or give negative balances',()=>{
  const p=loadProfile({cash:-1,best:NaN,owned:[-1,8,0],active:8});
  assert.equal(p.cash,0);assert.equal(p.best,0);assert.deepEqual(p.owned,[0]);assert.equal(p.active,0);
});
