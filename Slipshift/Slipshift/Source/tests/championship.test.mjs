import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Race,Playback,loadProfile,settle,aceRun,STEP,PRIZE} from '../dist/race.js';
import {FINAL,COURSES,CROWN_PAINT,qualified,nextRace} from '../dist/tour.js';

const entered=()=>loadProfile({best:4242,cash:50,times:[2700,3620,4444,5250]});
function run(plan='race',events=[]){
  const r=new Race(0,false,(type,arg)=>{if(type==='zone')events.push(arg)},{crown:true});
  let index=0;
  const reference=aceRun();
  while(!r.result&&r.elapsed<100){
    if(plan==='tie'){
      while(reference.inputs[index]===r.steps){
        r.steer(reference.inputs[index+1]);index+=2;
      }
    }else if(plan!=='idle'){
      const w=r.waves.find(w=>!w.passed);
      const d=w.pos-r.track;
      let line=w.safe;
      if(plan==='race'){
        if(r.turbo)line=w.cars[0].lane;
        else if(!w.protected&&d>3.6){
          if(w.pickup?.kind==='jump'&&d>15)line=w.pickup.lane;
          else if(d>3.6+r.rate*.32)line=r.aim;
        }
      }
      if(d>3.6&&r.aim!==line)r.steer(Math.sign(line-r.aim));
    }
    r.tick();
  }
  return r;
}

test('a pre-update save with four finishes can race immediately and keeps the old records',()=>{
  const profile=entered();
  assert.ok(qualified(profile));assert.equal(profile.champion,false);assert.equal(profile.finalBest,0);
  assert.equal(nextRace(profile,3),null);
  assert.equal(profile.best,4242);assert.equal(profile.cash,50);
  assert.deepEqual(profile.times,[2700,3620,4444,5250]);
  assert.ok(profile.owned.includes(6));assert.equal(profile.trail,0);
});
test('next race loops around and skips finished courses',()=>{
  const p=loadProfile({times:[0,3150,0,5070]});
  assert.ok(!qualified(p));assert.equal(nextRace(p,1),2);assert.equal(nextRace(p,3),0);
  p.times[0]=2314;assert.equal(nextRace(p,3),2);
  p.times[2]=4000;assert.equal(nextRace(p,2),null);
});
test('the opponent runs the entire course on valid lane inputs, with no teleports',()=>{
  const {frames,time}=aceRun();
  assert.equal(frames[0].distance,0);assert.equal(frames.at(-1).distance,FINAL.length);
  assert.equal(time,Math.round((frames.length-1)*STEP*100));
  assert.equal(time,5634);
  for(let i=1;i<frames.length;i++){
    const frame=frames[i],last=frames[i-1];
    assert.ok(Math.abs(frame.lane)<=1);
    assert.ok(Math.abs(frame.lane-last.lane)<.07);
    assert.ok(frame.distance>last.distance&&frame.distance-last.distance<.8);
  }
});
test('the race changes location exactly three times, in order, and records independent splits',()=>{
  const events=[],r=run('race',events);
  assert.equal(r.result,'finish');assert.equal(r.distance,FINAL.length);
  assert.equal(r.zone,COURSES.length-1);assert.deepEqual(events,[1,2,3]);
  assert.equal(r.splits.length,FINAL.length/100);
  assert.ok(r.victory);assert.ok(r.time<r.rival.time);
});
test('the championship pays a single first-win bonus and unlocks paint on every car',()=>{
  const p=entered(),r=run();
  const original=structuredClone(p);
  const news=settle(p,r);
  assert.ok(news.firstWin);assert.equal(news.gift,FINAL.bonus);
  assert.equal(news.medal,0);assert.equal(news.pb,true);
  assert.equal(p.cash,original.cash+r.coins+FINAL.bonus);
  assert.equal(p.finalBest,r.time);assert.ok(p.champion);
  assert.ok(p.badges.includes('champion'));assert.equal(p.best,original.best);
  assert.deepEqual(p.splits,original.splits);assert.deepEqual(p.times,original.times);
  assert.equal(settle(p,r),news);assert.equal(p.stats.runs,1);
  p.paints.fill(CROWN_PAINT);
  const restored=loadProfile(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(restored,p);
  const again=run(),next=settle(restored,again);
  assert.ok(!next.firstWin&&!next.pb&&!next.gift);
  assert.equal(restored.cash,p.cash+again.coins);assert.deepEqual(next.newBadges,[]);
});
test('a crash, a tie, and a slow finish cannot grant the champion reward',()=>{
  const p=entered();
  for(const plan of ['idle','safe','tie']){
    const r=run(plan),news=settle(p,r);
    assert.equal(r.result,plan==='idle'?'crash':'finish');
    assert.ok(!news.gift&&!news.firstWin&&!p.champion&&!r.victory);
    if(plan==='idle')assert.equal(p.finalBest,0);
    if(plan==='safe')assert.ok(r.time>r.rival.time);
    if(plan==='tie')assert.equal(r.time,r.rival.time);
    assert.equal(p.badges.includes('champion'),false);
  }
  assert.ok(settle(p,run()).firstWin);
  const best=p.finalBest;
  settle(p,run('safe'));assert.equal(p.finalBest,best);
});
test('the locked paint and championship cannot be restored from incomplete progress',()=>{
  const p=loadProfile({paints:[CROWN_PAINT],times:[2000,0,0,0],badges:['champion'],champion:true,finalBest:5000});
  assert.ok(!qualified(p)&&!p.champion&&!p.finalBest&&!p.paints[0]);
  assert.ok(!p.badges.includes('champion'));assert.equal(settle(p,run()).gift,0);
});
test('the final replay reproduces every zone and both drivers while leaving rewards alone',()=>{
  const p=entered(),r=run();
  settle(p,r);const original=structuredClone(p),events=[];
  const replay=new Playback(r,(e,a)=>{if(e==='zone')events.push(a)});
  for(let i=0;i<=r.steps;i++)replay.tick();
  assert.ok(replay.done);assert.deepEqual(events,[1,2,3]);
  assert.deepEqual(replay.race.ace,r.ace);
  assert.ok(replay.race.victory);assert.equal(replay.race.time,r.time);
  assert.equal(replay.race.score,r.score);assert.equal(settle(p,replay.race),null);
  assert.deepEqual(p,original);
});
test('a duel from yesterday cannot roll progress back and cause a second daily prize',()=>{
  const p=loadProfile();
  const complete=key=>{
    const r=new Race(key,true);
    while(!r.result&&r.elapsed<61){
      const w=r.waves.find(row=>!row.passed);
      if(w.safe!==r.aim)r.steer(Math.sign(w.safe-r.aim));
      r.tick();
    }
    assert.equal(r.result,'finish');
    return settle(p,r);
  };
  assert.equal(complete(20261214).prize,PRIZE);
  assert.equal(complete(20261215).prize,PRIZE);
  const today=p.today;
  assert.equal(complete(20261214).prize,0);
  assert.equal(p.day,20261215);assert.equal(p.today,today);
  assert.equal(complete(20261215).prize,0);
});
