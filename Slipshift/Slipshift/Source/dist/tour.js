// A course's seed and length never change with a player's personal best.
export const COURSES=[
  {name:'Sunset Bay',art:'bay',length:1200,seed:150889,tint:'#ff9950',gold:2340,silver:2650,level:'Rookie',flavor:'Coastal curves'},
  {name:'Red Rock',art:'mesa',length:1800,seed:273975,tint:'#ffcb56',gold:3160,silver:3550,level:'Sport',flavor:'Desert jumps'},
  {name:'Aurora Pass',art:'frost',length:2400,seed:428631,tint:'#60fff6',gold:3850,silver:4390,level:'Expert',flavor:'Alpine snow'},
  {name:'Neon Harbor',art:'city',length:3000,seed:777132,tint:'#fb8afa',gold:4530,silver:5100,level:'Pro',flavor:'Midnight rain'}
];
export const FINAL={name:'Crown Run',length:3200,seed:431761,bonus:150};
export const qualified=p=>p.times.length===COURSES.length&&p.times.every(Boolean);
export function nextRace(p,scene){
  for(let i=1;i<=COURSES.length;i++){
    const index=(scene+i)%COURSES.length;
    if(!p.times[index])return index;
  }
  return null;
}
export const METALS=['','Bronze','Silver','Gold'];
export function medal(scene,centis){
  if(!centis||!COURSES[scene])return 0;
  return centis<=COURSES[scene].gold?3:centis<=COURSES[scene].silver?2:1;
}
export function clock(centis){
  const t=Math.max(0,Math.round(centis));
  return Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+'.'+String(t%100).padStart(2,'0');
}
export const PAINTS=[
  {name:'Factory'},
  {name:'Candy',base:'#ff3470',light:'#ffbc89',dark:'#a31454'},
  {name:'Lagoon',base:'#22f3f0',light:'#bffffe',dark:'#067ba4'},
  {name:'Solar',base:'#ffbb18',light:'#ffff86',dark:'#c65f19'},
  {name:'Acid',base:'#93ee40',light:'#ecff98',dark:'#27815b'},
  {name:'Lilac',base:'#b382ff',light:'#f9bcff',dark:'#512397'},
  {name:'Pearl',base:'#e6edff',light:'#fffedf',dark:'#8190b4'},
  {name:'Carbon',base:'#534c7a',light:'#a490db',dark:'#241c45'},
  {name:'Crown',base:'#ffbb24',light:'#fffbd4',dark:'#bc571c',royal:true}
];
export const CROWN_PAINT=PAINTS.length-1;
export const TRAILS=[
  ['Ruby','#ff2446'],['Ice','#12dfff'],['Citrus','#ffb513'],['Orchid','#dd47ff'],['Mint','#2affad'],['Prism','#ffffff']
];
export const CLEAN_PLATE=s=>typeof s==='string'?s.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6):'';
export const GIFT=25;
export const SPECIAL=6;
const natural=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export const allGold=p=>p.times.every((t,i)=>medal(i,t)===3);
const titles=[
  ['near','Thread the needle','Dodge at the last moment','steer'],
  ['jump','Frequent flyer','Launch from a jump pad','jump'],
  ['save','Second chance','Survive a hit with a shield','shield'],
  ['magnet','Magnetic','Pick up a coin magnet','magnet'],
  ['smash','Unstoppable','Smash 3 cars in one run','bolt'],
  ['chain','On fire','Reach a 5x stunt combo','fire'],
  ['daily','Clocked in','Finish a daily run','day'],
  ['tour','Globetrotter','Finish all four courses','globe'],
  ['gold','Gold rush','Earn four gold medals','cup'],
  ['champion','Tour champion','Beat Ace in Crown Run','crown']
];
export const BADGES=titles.map(([id,name,goal,icon])=>({id,name,goal,icon}));
export function restoreProgress(p,profile){
  const times=COURSES.map((_,i)=>natural(p.times?.[i]));
  const stats={};
  for(const key of ['runs','distance','speed','jumps','misses','smashes','combo','coins','boosts','guards','magnets','dailies']){
    stats[key]=natural(p.stats?.[key]);
  }
  if(profile.cleared)stats.dailies=Math.max(1,stats.dailies);
  if(times.every(Boolean)){
    if(!profile.owned.includes(SPECIAL))profile.owned.push(SPECIAL);
  }else{
    profile.owned=profile.owned.filter(n=>n!==SPECIAL);
    if(profile.active===SPECIAL)profile.active=0;
  }
  const splits=COURSES.map((course,i)=>{
    const a=p.splits?.[i];
    if(!Array.isArray(a)||a.length!==course.length/100||a.at(-1)!==times[i])return [];
    return a.every((t,n)=>natural(t)>0&&(n===0||t>a[n-1]))?a.slice():[];
  });
  const badges=Array.isArray(p.badges)?[...new Set(p.badges.filter(id=>BADGES.some(b=>b.id===id)))]:[];
  if(stats.dailies&&!badges.includes('daily'))badges.push('daily');
  profile.finalBest=qualified({times})?natural(p.finalBest):0;
  profile.champion=Boolean(profile.finalBest&&p.champion===true);
  if(profile.champion&&!badges.includes('champion'))badges.push('champion');
  if(!profile.champion&&badges.includes('champion'))badges.splice(badges.indexOf('champion'),1);
  const paints=Array.from({length:SPECIAL+1},(_,i)=>{
    const id=natural(p.paints?.[i]);
    return PAINTS[id]&&(id!==CROWN_PAINT||profile.champion)?id:0;
  });
  const trail=natural(p.trail);
  Object.assign(profile,{stats,times,splits,badges,paints,plate:CLEAN_PLATE(p.plate)||'SHIFT',trail:TRAILS[trail]&&(trail!==5||allGold({times}))?trail:0});
}
export function awardProgress(p,r){
  const news={newBadges:[],gift:0,medal:0,newCar:false,prism:false,pb:false,firstWin:false};
  if(!r.result&&r.elapsed<1)return news;
  const stats=p.stats;
  stats.runs++;
  stats.distance+=Math.round(r.distance);
  stats.speed=Math.max(stats.speed,Math.round(r.maxSpeed*3.6));
  stats.combo=Math.max(stats.combo,r.peak);
  for(const k of ['jumps','misses','smashes','coins','boosts','magnets','guards'])stats[k]+=r[k];
  if(r.daily&&r.result==='finish')stats.dailies++;
  if(r.crown&&r.result==='finish'&&qualified(p)){
    if(!p.finalBest||r.time<p.finalBest){
      news.pb=true;
      p.finalBest=r.time;
    }
    if(r.victory&&!p.champion){
      news.firstWin=true;
      p.champion=true;
      news.gift=FINAL.bonus;
    }
  }
  if(r.tour&&!r.crown&&r.result==='finish'){
    const i=r.scene,old=p.times[i];
    const hadGold=allGold(p);
    news.medal=medal(i,r.time);
    news.gift=Math.max(0,news.medal-medal(i,old))*GIFT;
    if(!old||r.time<old){
      news.pb=true;
      p.times[i]=r.time;
      p.splits[i]=r.splits.slice();
    }
    if(p.times.every(Boolean)&&!p.owned.includes(SPECIAL)){
      p.owned.push(SPECIAL);news.newCar=true;
    }
    news.prism=!hadGold&&allGold(p);
  }
  const done=[stats.misses,stats.jumps,stats.guards,stats.magnets,r.smashes>=3,stats.combo>=5,stats.dailies,p.times.every(Boolean),allGold(p),p.champion];
  BADGES.forEach((b,i)=>{
    if(done[i]&&!p.badges.includes(b.id)){
      p.badges.push(b.id);news.newBadges.push(b);
    }
  });
  return news;
}
// Recorded split times are in hundredths of a second at 100 metre intervals.
export function ghostDistance(splits,centis){
  if(!splits?.length)return 0;
  const i=splits.findIndex(t=>t>centis);
  if(i<0)return splits.length*100;
  const start=i?splits[i-1]:0;
  return (i+Math.max(0,(centis-start)/(splits[i]-start)))*100;
}
