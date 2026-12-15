import {COURSES,FINAL,restoreProgress,awardProgress,SPECIAL} from './tour.js';
export const MAGNET=7;
export const CHAIN=5;
// Fixed-step simulation in metres. Location along the road, not render time,
// determines the placement of traffic, coins and the daily route.
export const STEP = 1 / 120;
export const TURBO = 3.4;
export const DAILY = 60;
export const clamp = (x,a=0,b=1)=>Math.min(b,Math.max(a,x));

export function generator(seed) {
  let s=seed>>>0;
  return ()=>{
    s=(s+0x6d2b79f5)>>>0;
    let t=Math.imul(s^(s>>>15),1|s);
    t^=t+Math.imul(t^(t>>>7),61|t);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
export function dailyKey(d=new Date()) {
  return d.getFullYear()*10000 + (d.getMonth()+1)*100 + d.getDate();
}
export const dailyScene=key=>Math.floor(generator(key+216)()*COURSES.length);
export const dailyTitle=key=>COURSES[dailyScene(key)].name;
export class Race {
  constructor(seed, daily=false, emit=()=>{}, options={}) {
    this.crown=!daily&&Boolean(options.crown);
    this.tour=this.crown||(!daily&&Boolean(options.tour));
    this.scene=this.crown?0:daily?dailyScene(seed):Number.isInteger(options.scene)&&COURSES[options.scene]?options.scene:0;
    this.course=this.crown?FINAL:this.tour?COURSES[this.scene]:null;
    this.rival=this.crown&&!options.pacer?aceRun():null;
    this.splits=[];
    this.steps=this.jumps=this.magnets=this.guards=this.maxSpeed=0;
    this.combo=this.peak=this.chainTime=this.magnet=0;
    this.shield=false;this.jumpAt=null;this.air=0;
    this.inputs=[];
    // All time trials use the same layout for a given course, including retries.
    this.seed=this.course?.seed??seed;
    this.daily=daily;
    this.random=generator(this.seed);
    this.emit=emit;
    this.lane=this.aim=this.vx=this.cam=0;
    this.elapsed=this.distance=this.track=this.bonus=this.coins=0;
    this.passes=this.misses=this.smashes=this.boosts=0;
    this.speed=32; this.rate=20;
    this.fuel=this.turbo=this.rush=0;
    this.draft=null;this.result=null;
    this.waves=[]; this.next=daily?61:72; this.count=0;
    this.fill();
  }
  get zone(){return this.crown?Math.min(3,Math.floor(4*this.distance/FINAL.length)):this.scene}
  get ace(){return this.rival?.frames[Math.min(this.steps,this.rival.frames.length-1)]}
  get victory(){return Boolean(this.rival&&this.result==='finish'&&this.time<this.rival.time)}
  get time(){return Math.round(this.elapsed*100)}
  get score(){return Math.floor(this.distance)+this.bonus}
  get remaining(){return Math.max(0,DAILY-this.elapsed)}
  fill(){
    while(this.next-this.track<330){
      const r=this.random;
      const n=this.count++;
      const challenge=clamp(n/(this.daily?27:47));
      const two=n>=3 && r()<.20+challenge*.53;
      const blocked=n===0?0:Math.floor(r()*3)-1;
      const lanes=[-1,0,1];
      const rest=lanes.filter(x=>x!==blocked);
      const safeIndex=r()<.5?0:1;
      const safe=n===0 && !this.daily?-1:rest[safeIndex];
      const wave={pos:this.next,num:n,safe,passed:false,cars:[],coins:[]};
      for(const lane of (two ? [blocked,rest[1-safeIndex]]:[blocked])){
        wave.cars.push({lane,style:Math.floor(r()*7),close:false,broken:false});
      }
      // Never hide a pickup in a car. Every row leaves a clear lane.
      if(n<2 || r()<.58){
        const qty=n<2?4:r()<.36?3:2;
        for(let i=0;i<qty;i++)wave.coins.push({lane:safe,offset:5-i*8.7,taken:false});
      }
      // Item placement uses row numbers so it consumes no traffic RNG.
      const interval=this.scene===1?5:8;
      if(n>0&&n%interval===2){
        wave.pickup={kind:'jump',lane:blocked,offset:-18,taken:false};
      }else if(n%12===1||n%12===6||n%12===10){
        const kind=n%12===1?'shield':'magnet';
        wave.pickup={kind,lane:safe,offset:-10,taken:false};
        wave.coins=wave.coins.filter(c=>Math.abs(c.offset+10)>8);
      }
      this.waves.push(wave);
      this.next+=n===0?54:Math.round(48-12*challenge+r()*12);
    }
  }
  steer(dir) {
    if(this.result)return;
    const newAim=clamp(this.aim+dir,-1,1);
    if(newAim!==this.aim){
      this.inputs.push(this.steps,dir);
      this.aim=newAim; this.emit('steer',dir);
    }
  }
  charge(value) {
    if(this.turbo>0)return;
    this.fuel+=value;
    if(this.fuel>=100){
      this.fuel=0; this.turbo=TURBO; this.boosts++;
      this.draft=null;
      this.emit('boost');
    }
  }
  stunt(kind,points,lane){
    this.combo=Math.min(5,this.combo+1);
    this.peak=Math.max(this.peak,this.combo);
    this.chainTime=CHAIN;
    this.bonus+=points*this.combo;
    this.emit(kind,lane,points*this.combo);
  }
  pickup(item,wave){
    item.taken=true;
    if(item.kind==='shield'){
      if(this.shield){this.coins+=4;this.emit('spare',item.lane);return}
      this.shield=true;this.emit('shield',item.lane);
    }else if(item.kind==='magnet'){
      this.magnets++;this.magnet=MAGNET;this.emit('magnet',item.lane);
    }else{
      this.jumps++;this.jumpAt=wave.pos-18;
      this.coins+=2;this.stunt('jump',250,item.lane);this.charge(14);
    }
  }
  tick(dt=STEP){
    if(this.result)return;
    this.steps++;
    this.elapsed+=dt;
    this.magnet=Math.max(0,this.magnet-dt);
    this.chainTime=Math.max(0,this.chainTime-dt);
    if(!this.chainTime)this.combo=0;
    const difficulty=clamp(this.elapsed/(this.daily?62:92));
    const old=this.lane;
    this.lane+=clamp((this.aim-this.lane)*dt*22,-dt*7.3,dt*7.3);
    if(Math.abs(this.lane-this.aim)<.004)this.lane=this.aim;
    this.vx+=((this.lane-old)/dt-this.vx)*(1-Math.exp(-dt*24));
    this.cam+=(this.lane-this.cam)*(1-Math.exp(-dt*8));
    const routePace=this.crown?4.4:this.tour?this.scene*3.1:0;
    const cruising=21+(this.daily?4:0)+routePace+(this.daily?17:23)*difficulty+Math.min(2.5,this.elapsed*1.2);
    if(this.turbo>0){
      this.turbo-=dt;
      // Let the last boosted pack clear the player before returning to normal.
      if(this.turbo<=0 && this.waves.some(w=>w.pos-this.track>=-3.2 && w.pos-this.track<cruising*.61)){
        this.turbo=.04;
      }else if(this.turbo<=0){
        this.turbo=0; this.emit('cool');
      }
    }
    this.rush+=((this.turbo>0?1:0)-this.rush)*Math.min(1,dt*6);
    this.rate=cruising+this.rush*24;
    this.speed=this.rate+16;
    this.maxSpeed=Math.max(this.maxSpeed,this.speed);
    const delta=this.rate*dt;
    const previous=this.zone;
    this.distance+=this.speed*dt; this.track+=delta;
    if(this.zone!==previous)this.emit('zone',this.zone);
    if(this.tour){
      if(this.distance>=this.course.length){
        this.distance=this.course.length;
        this.splits.push(this.time);
        this.result='finish';this.emit('finish');return;
      }
      if(this.distance>=(this.splits.length+1)*100)this.splits.push(this.time);
    }
    // Jump height follows a parabola in road coordinates. Each pad clears
    // exactly one traffic pack even when boost starts or ends in midair.
    if(this.jumpAt!==null){
      const u=clamp((this.track-this.jumpAt)/36);
      this.air=4*u*(1-u);
      if(u===1){this.jumpAt=null;this.emit('land',this.lane)}
    }
    this.draft=null;
    for(const wave of this.waves){
      const z=wave.pos-this.track;
      if(z>62)break;
      const item=wave.pickup;
      if(item&&!item.taken){
        const gap=z+item.offset;
        if(gap<=1.25&&gap>=-2.8&&Math.abs(this.lane-item.lane)<.52)this.pickup(item,wave);
      }
      for(const c of wave.coins){
        const cz=z+c.offset;
        if(!c.taken && cz<(this.magnet?8:4.3) && cz>-2.5 && (this.magnet||Math.abs(this.lane-c.lane)<.52)){
          c.taken=true; this.coins++; this.bonus+=15;
          this.emit('coin',c.lane);
          this.charge(2);
        }
      }
      if(wave.passed)continue;
      for(const car of wave.cars){
        if(car.broken||wave.protected||this.jumpAt!==null)continue;
        const d=Math.abs(this.lane-car.lane);
        if(z>3.6 && z<34 && d<.43 && !this.turbo){
          this.draft={z,lane:car.lane};
          this.charge(delta*1.35);
          if(z<3.6+cruising*.42)car.close=true;
        }
        if(z<=3.6 && z>=-2.8 && d<.575){
          if(this.turbo>0){
            car.broken=true;
            this.coins+=3; this.smashes++;this.stunt('smash',400,car.lane);
          }else if(this.shield){
            this.shield=false;this.guards++;this.combo=this.chainTime=0;
            wave.protected=true;car.broken=true;this.emit('guard',car.lane);
          }else{
            this.result='crash';
            this.emit('crash',car.lane);
            return;
          }
        }
      }
      if(z< -2.8){
        wave.passed=true;
        const near=!wave.protected&&this.jumpAt===null&&wave.cars.some(c=>c.close&&!c.broken);
        const passed=wave.cars.filter(c=>!c.broken).length;
        this.passes+=passed;
        this.bonus+=passed*50;
        if(near){
          this.misses++;
          this.coins+=3;
          this.stunt('near',200,this.lane);
        }else if(passed)this.emit('pass',wave.cars[0].lane-this.lane);
        this.charge(5+(near?21:0));
      }
    }
    while(this.waves[0]?.pos<this.track-35)this.waves.shift();
    this.fill();
    if(this.daily && this.elapsed>=DAILY-1e-7){
      this.elapsed=DAILY;this.result='finish';this.emit('finish');
    }
  }
}
export const FLEET=[
  {name:'Ruby GT',cost:0,base:'#fe2145',light:'#ff914b',dark:'#881035',kind:0},
  {name:'Glacier',cost:35,base:'#18c7f4',light:'#a5fbff',dark:'#1455af',kind:1},
  {name:'Hornet',cost:90,base:'#ffb30c',light:'#ffef85',dark:'#cb4122',kind:2},
  {name:'Haze RS',cost:160,base:'#ae63ff',light:'#f2b6ff',dark:'#562aa8',kind:0},
  {name:'Viper X',cost:250,base:'#36f6a6',light:'#d6ff6e',dark:'#088379',kind:2},
  {name:'Phantom',cost:400,base:'#554f82',light:'#cac4f6',dark:'#282243',kind:1},
  {name:'Nova Z',cost:null,base:'#f3eefb',light:'#f1fffc',dark:'#7985b7',kind:3}
];
export function loadProfile(data){
  const p=data&&typeof data==='object'?data:{};
  const natural=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const owned=FLEET.map((_,i)=>i).filter(i=>i===0 || (Array.isArray(p.owned)&&p.owned.includes(i)));
  const profile={best:natural(p.best),cash:natural(p.cash),owned,active:owned.includes(p.active)?p.active:0,
    sound:p.sound!==false,day:natural(p.day),today:natural(p.today),cleared:natural(p.cleared)};
  restoreProgress(p,profile);
  return profile;
}
export function selectCar(profile,id){
  const model=FLEET[id];
  if(!model || !Number.isInteger(id))return false;
  if(!profile.owned.includes(id)){
    if(id===SPECIAL||model.cost===null||profile.cash<model.cost)return false;
    profile.cash-=model.cost; profile.owned.push(id);
  }
  profile.active=id;return true;
}
export const PRIZE=75;
export function settle(profile,race){
  if(race.isPlayback)return null;
  if(race.paid)return race.paid;
  if(race.daily&&profile.day<race.seed){profile.day=race.seed;profile.today=0}
  const key=race.daily?'today':'best';
  const record=!race.tour&&(!race.daily||profile.day===race.seed)&&race.score>profile[key];
  let prize=0;
  if(race.daily && race.result==='finish' && race.seed===profile.day && profile.cleared<race.seed){
    profile.cleared=race.seed;
    prize=PRIZE;
  }
  if(record)profile[key]=race.score;
  const news=awardProgress(profile,race);
  profile.cash+=race.coins+prize+news.gift;
  race.paid={prize,record,best:profile[key],...news};
  return race.paid;
}


// Recreate steering at the original simulation ticks, independent of display FPS.
export class Playback {
  constructor(original,emit=()=>{}){
    this.original=original;
    this.race=new Race(original.seed,original.daily,emit,{scene:original.scene,tour:original.tour,crown:original.crown});
    this.race.isPlayback=true;
    this.index=0;
  }
  tick(){
    const {race:r,original:o}=this;
    if(r.result||r.steps>=o.steps)return;
    while(this.index<o.inputs.length&&o.inputs[this.index]===r.steps){
      r.steer(o.inputs[this.index+1]);this.index+=2;
    }
    r.tick();
  }
  get done(){return !!this.race.result||this.race.steps>=this.original.steps}
}

// Ace is a non-contact replay. Build one run with the same steering, traffic,
// collision and boost rules as the player. Each frame corresponds to one tick.
let aceTape;
export function aceRun(){
  if(aceTape)return aceTape;
  const r=new Race(FINAL.seed,false,undefined,{crown:true,pacer:true});
  const frames=[];
  while(!r.result&&r.elapsed<100){
    frames.push({distance:r.distance,lane:r.lane,air:r.air});
    // Start alongside the player before moving into the first slipstream.
    if(r.steps===0)r.steer(1);
    if(r.steps===108)r.steer(-1);
    const row=r.waves.find(w=>!w.passed);
    const gap=row.pos-r.track;
    const line=row.pickup?.kind==='jump'?row.pickup.lane:row.safe;
    const lead=row.pickup?.kind==='jump'?1.05:.76;
    if(gap>3.6&&gap<r.rate*lead+3.6&&line!==r.aim)r.steer(Math.sign(line-r.aim));
    r.tick();
  }
  if(r.result!=='finish')throw new Error('Invalid Crown Run pace line');
  frames.push({distance:FINAL.length,lane:r.lane,air:0});
  aceTape={frames,time:r.time,inputs:r.inputs};
  return aceTape;
}
