import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Race,Playback,STEP,CHAIN,MAGNET,loadProfile,settle,selectCar,dailyTitle} from '../dist/race.js';
import {COURSES,SPECIAL,medal,clock,GIFT,allGold,ghostDistance,CLEAN_PLATE} from '../dist/tour.js';

// Use ordinary lane changes to reach the three tiers. The fastest route
// follows traffic until a late dodge, aiming for pads and boosted smashes.
function timeTrial(scene,plan='fast'){
  const r=new Race(0,false,()=>{},{scene,tour:true});
  while(!r.result&&r.elapsed<90){
    const w=r.waves.find(w=>!w.passed),gap=w.pos-r.track;
    let aim=w.safe;
    if(r.turbo&&plan!=='safe')aim=w.cars[0].lane;
    else if(!w.protected&&gap>3.6){
      if(plan==='fast'){
        if(w.pickup?.kind==='jump'&&gap>15)aim=w.pickup.lane;
        else if(gap>3.6+r.rate*.27){
          aim=w.cars.reduce((a,c)=>Math.abs(c.lane-w.safe)<Math.abs(a.lane-w.safe)?c:a).lane;
        }
      }else if(plan==='normal'&&gap>3.6+.55*r.rate)aim=r.aim;
    }
    if(gap>3.6&&aim!==r.aim)r.steer(Math.sign(aim-r.aim));
    r.tick();
  }
  assert.equal(r.result,'finish');
  return r;
}
for(const [scene,course] of COURSES.entries()){
  test(course.name+' has fixed traffic, all three medal times are attainable',()=>{
    const options={tour:true,scene};
    const a=new Race(112,false,undefined,options),b=new Race(234,false,undefined,options);
    assert.equal(a.seed,course.seed);assert.deepEqual(a.waves,b.waves);
    for(const [plan,tier] of [['fast',3],['normal',2],['safe',1]]){
      const r=timeTrial(scene,plan);
      assert.equal(r.distance,course.length);assert.equal(medal(scene,r.time),tier);
      assert.equal(r.splits.length,course.length/100);assert.equal(r.splits.at(-1),r.time);
      r.splits.forEach((ms,i)=>assert.equal(ghostDistance(r.splits,ms),(i+1)*100));
    }
    assert.equal(medal(scene,course.gold),3);assert.equal(medal(scene,course.gold+1),2);
    assert.equal(medal(scene,course.silver),2);assert.equal(medal(scene,course.silver+1),1);
  });
}
test('the first hit consumes one shield, a spare converts to coins, the next hit ends the run',()=>{
  const r=new Race(36);
  r.pickup({kind:'shield',lane:0});
  r.pickup({kind:'shield',lane:0});
  assert.ok(r.shield);assert.equal(r.coins,4);
  while(r.elapsed<3.25&&!r.result)r.tick();
  assert.equal(r.guards,1);assert.equal(r.shield,false);assert.equal(r.result,null);
  const next=r.waves[1].cars[0].lane;
  if(next)r.steer(next);
  while(r.elapsed<6&&!r.result)r.tick();
  assert.equal(r.result,'crash');assert.equal(r.guards,1);
  const p=loadProfile();settle(p,r);assert.ok(p.badges.includes('save'));
});
test('a magnet collects across lanes for seven seconds and expires',()=>{
  const r=new Race(44);
  r.steer(1);r.pickup({kind:'magnet',lane:0});
  assert.equal(r.magnet,MAGNET);
  while(r.elapsed<3.35&&!r.result)r.tick();
  assert.equal(r.lane,1);assert.equal(r.coins,4);
  while(r.elapsed<7.1&&!r.result){
    const aim=r.waves.find(w=>!w.passed).safe;
    if(r.aim!==aim)r.steer(Math.sign(aim-r.aim));
    r.tick();
  }
  assert.equal(r.result,null);assert.equal(r.magnet,0);
});
test('taking a real jump pad clears the blocked lane, peaks at the car and lands',()=>{
  const events=[];
  const r=new Race(135,false,e=>events.push(e));
  let peak=0,passedAbove=false;
  while(!r.result&&r.elapsed<11&&!events.includes('land')){
    const row=r.waves.find(w=>!w.passed);
    const lane=row.num===2?row.pickup.lane:row.safe;
    if(lane!==r.aim&&row.num<=2)r.steer(Math.sign(lane-r.aim));
    r.tick();peak=Math.max(peak,r.air);
    if(row.num===2&&Math.abs(row.pos-r.track)<1&&r.air>.9&&r.lane===row.cars[0].lane)passedAbove=true;
  }
  assert.equal(r.result,null);assert.ok(peak>.99&&passedAbove);
  assert.equal(r.jumps,1);assert.equal(r.air,0);assert.deepEqual(events.filter(e=>['jump','land'].includes(e)),['jump','land']);
});
test('the combo tops out at 5 and drops after the stunt window',()=>{
  const r=new Race(12);
  for(let i=0;i<6;i++)r.stunt('near',200,0);
  assert.equal(r.combo,5);assert.equal(r.bonus,200*(1+2+3+4+5+5));
  r.steer(-1);
  for(let i=0;i<CHAIN/STEP+2;i++)r.tick();
  assert.equal(r.result,null);assert.equal(r.combo,0);assert.equal(r.peak,5);
});
test('the same medal pays once, a faster result pays the difference and a slower run preserves splits',()=>{
  const p=loadProfile({cash:5,best:100});
  const first=timeTrial(0,'safe');
  const a=settle(p,first);assert.equal(a.gift,GIFT);assert.ok(a.pb);
  assert.equal(settle(p,first),a);assert.equal(p.stats.runs,1);assert.equal(p.cash,5+first.coins+GIFT);
  assert.equal(settle(p,timeTrial(0,'safe')).gift,0);
  const fast=timeTrial(0),b=settle(p,fast);assert.equal(b.gift,2*GIFT);
  const slow=settle(p,timeTrial(0,'normal'));assert.equal(slow.gift,0);assert.equal(slow.pb,false);
  assert.deepEqual(p.splits[0],fast.splits);assert.equal(p.times[0],fast.time);assert.equal(p.best,100);
});
test('four finishes unlock the Nova Z and four golds unlock Prism, both lasting across reloads',()=>{
  let p=loadProfile({cash:90000,owned:[0,6],active:6,trail:5});
  assert.equal(p.active,0);assert.equal(selectCar(p,SPECIAL),false);assert.equal(p.trail,0);
  COURSES.forEach((_,i)=>{
    const gift=settle(p,timeTrial(i,'safe'));
    assert.equal(gift.newCar,i===3);assert.equal(gift.prism,false);
    assert.equal(selectCar(p,SPECIAL),i===3);
  });
  assert.ok(p.badges.includes('tour'));assert.ok(!allGold(p));
  COURSES.forEach((_,i)=>{
    const gift=settle(p,timeTrial(i));assert.equal(gift.newCar,false);assert.equal(gift.prism,i===3);
  });
  p.trail=5;p.paints[6]=2;p.plate='WAVE';
  assert.ok(allGold(p)&&p.badges.includes('gold'));
  assert.deepEqual(loadProfile(JSON.parse(JSON.stringify(p))),p);
  const again=settle(p,timeTrial(3));
  assert.equal(again.gift,0);assert.equal(again.newCar,false);assert.equal(again.prism,false);assert.deepEqual(again.newBadges,[]);
});
test('a full replay matches every finish, event count and split, without paying or logging another race',()=>{
  for(const scene of [0,1,2,3]){
    const original=timeTrial(scene);
    const p=loadProfile();settle(p,original);const before=structuredClone(p);
    const replay=new Playback(original);
    for(let i=0;i<=original.steps&&!replay.done;i++)replay.tick();
    assert.ok(replay.done);
    for(const k of ['inputs','steps','distance','score','coins','result','time','splits','guards','magnets','smashes','peak','jumps','boosts','misses']){
      assert.deepEqual(replay.race[k],original[k],k);
    }
    assert.equal(settle(p,replay.race),null);assert.deepEqual(p,before);
  }
});
test('replay includes simultaneous inputs and a crash on the same tick for daily and endless',()=>{
  for(const daily of [true,false]){
    const r=new Race(20261103,daily,undefined,{scene:2});
    if(daily)assert.equal(COURSES[r.scene].name,dailyTitle(r.seed));
    r.steer(-1);r.steer(1);r.steer(1);r.steer(-1);
    for(let i=0;i<600&&!r.result;i++)r.tick();
    const replay=new Playback(r);
    for(let i=0;i<600;i++)replay.tick();
    assert.equal(replay.race.result,'crash');assert.equal(r.steps,replay.race.steps);
    assert.equal(r.score,replay.race.score);assert.deepEqual(replay.race.inputs,r.inputs);
  }
});
test('old saves retain their balance, records, sound and garage, and malformed new data is discarded',()=>{
  const old={day:20261112,today:456,cleared:20261112,best:789,cash:300,owned:[0,3],active:3,sound:false};
  const p=loadProfile(old);
  for(const [k,v] of Object.entries(old))assert.deepEqual(p[k],v);
  assert.deepEqual(p.times,[0,0,0,0]);assert.equal(p.plate,'SHIFT');
  assert.equal(p.stats.dailies,1);assert.equal(p.stats.runs,0);
  const bad=loadProfile({plate:'<>&',times:[-222,null,'a',-1],badges:['fake'],splits:[[50,9]],paints:[999],trail:22});
  assert.deepEqual(bad.badges,[]);assert.deepEqual(bad.splits[0],[]);
  assert.equal(bad.plate,'SHIFT');assert.equal(bad.trail,0);assert.equal(bad.paints[0],0);
  assert.equal(CLEAN_PLATE('p-x!123xZ9'),'PX123X');
});
test('split marker interpolates in metres and the clock rolls over at a minute',()=>{
  assert.equal(ghostDistance([],20),0);assert.equal(ghostDistance([200,360],100),50);
  assert.equal(ghostDistance([200,360],240),125);assert.equal(ghostDistance([200,360],400),200);
  assert.equal(clock(5999),'0:59.99');assert.equal(clock(6000),'1:00.00');
});
test('quitting a race saves earned coins and stunts once and grants no medal',()=>{
  const p=loadProfile();
  const r=new Race(7,false,undefined,{tour:true,scene:1});
  r.steer(-1);
  for(let i=0;i<120*5;i++)r.tick();
  r.steer(1);
  for(let i=0;i<120;i++)r.tick();
  assert.equal(r.result,null);assert.equal(r.jumps,1);
  assert.equal(settle(p,r).gift,0);settle(p,r);
  assert.equal(p.stats.runs,1);assert.equal(p.cash,r.coins);
  assert.ok(p.badges.includes('jump'));assert.equal(p.times[1],0);
});
