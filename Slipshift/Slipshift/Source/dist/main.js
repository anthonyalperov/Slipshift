import {Race,Playback,CHAIN,STEP,TURBO,DAILY,PRIZE,clamp,generator,loadProfile,dailyKey,dailyScene,settle} from './race.js';
import {screens} from './menus.js';
import {COURSES,clock,METALS,ghostDistance,nextRace,qualified} from './tour.js';
import {Highway} from './world.js';
import {scorecard,cardLabel} from './poster.js';
import {Tape} from './sound.js';

const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-US');
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>';
const panel=$('panel'),content=$('content'),game=$('game'),cover=$('cover');
const touch=matchMedia('(pointer:coarse), (max-aspect-ratio: 4/5)');
const less=matchMedia('(prefers-reduced-motion: reduce)');
const SAVE='slipshift.v1';
let raw=null;
try{raw=JSON.parse(localStorage.getItem(SAVE))}catch{}
const profile=loadProfile(raw);
const sound=new Tape(profile.sound);
const world=new Highway($('road'));
let target=null,playback=null,rate=1,halted=false,prior=[];
let mode='home', race=null, timeBank=0, last=0, ending=0, frozen=0;
let message='',messageUntil=0,tone='',returnFocus;
let toastTimer,tipText='',saved=true;
const menuFX=$('skyFX'),mc=menuFX.getContext('2d');
const sparkSeed=generator(166);
const stars=Array.from({length:35},()=>[sparkSeed(),sparkSeed()*.374,sparkSeed()*10,sparkSeed()*1.5+.7]);
let lastDecor=0;
function paintMenu(ms) {
  if(ms-lastDecor<45||less.matches||mode!=='home')return;
  lastDecor=ms;
  const W=menuFX.width,H=menuFX.height,t=ms/1000;
  mc.clearRect(0,0,W,H);
  for(const [px,py,speed,r] of stars){
    const v=.5+.5*Math.cos(t*1.35+speed*8);
    if(v<.6)continue;
    mc.fillStyle='rgba(255,248,235,'+((v-.6)*1.9)+')';
    const x=Math.floor(px*W),y=Math.floor(py*H);
    const a=Math.round(v*r);
    mc.fillRect(x-a,y,2*a+1,1);mc.fillRect(x,y-a,1,2*a+1);
  }
  const img=cover.getBoundingClientRect(),mob=innerWidth/innerHeight<=.8;
  const x=k=>(img.left+img.width*k)*W/innerWidth,y=k=>(img.top+img.height*k)*H/innerHeight;
  const lights=mob?[.382,.425,.601,.645]:[.454,.474,.555,.574];
  mc.globalCompositeOperation='lighter';
  for(let p of lights){
    const yy=y(mob?.649:.643), xx=x(p), size=img.width*W/innerWidth*(mob?.051:.025);
    const glow=mc.createRadialGradient(xx,yy,0,xx,yy,size);
    glow.addColorStop(0,'rgba(255,30,23,'+(.23+.15*Math.sin(3.4*t))+')');glow.addColorStop(1,'rgba(255,26,12,0)');
    mc.fillStyle=glow;mc.fillRect(xx-size,yy-size,size*2,size*2);
  }
  mc.globalCompositeOperation='source-over';
}
function change(next){
  mode=next;game.dataset.mode=next;
  const road=['race','paused','ending','result','handoff','replay'].includes(next);
  $('menu').hidden=road;
  $('road').hidden=!road;
  $('records').hidden=road;
  $('guide').hidden=road;
  $('daily').hidden=road;
  $('video').hidden=next!=='replay';
  $('stop').hidden=!['race','replay'].includes(next);
  $('hud').hidden=!road||next==='result'||next==='handoff';
}
function notify(str){
  clearTimeout(toastTimer);
  $('toast').textContent=str;
  toastTimer=setTimeout(()=>$('toast').textContent='',2700);
}
function updateProfile(){
  $('cash').textContent=fmt(profile.cash);
  $('best').textContent=fmt(profile.best);
  $('career').setAttribute('aria-label','Records and achievements. Best '+fmt(profile.best));
  $('records').classList.toggle('dense',profile.best>=10000||profile.cash>=1000);
  $('cash').setAttribute('aria-label',profile.cash+' coins');
  $('volume').innerHTML=icon(profile.sound?'loud':'quiet');
  $('volume').title=profile.sound?'Mute sound':'Enable sound';
  $('volume').setAttribute('aria-label',$('volume').title);
}
function save(){
  updateProfile();
  try{localStorage.setItem(SAVE,JSON.stringify(profile))}catch{saved=false}
}
function action(id,label,primary=false,mark=''){
  return '<button class="action '+(primary?'big gold':'')+'" id="'+id+'"><i>'+(mark?icon(mark):'')+'<span>'+label+'</span></i></button>';
}
const duo=(a,b)=>'<div class="two">'+a+b+'</div>';
const headline=t=>'<h2 id="panelTitle">'+t+'</h2>';
const eyebrow=(t,art)=>'<div class="eyebrow">'+(art?icon(art):'')+t+'</div>';
const stats=(...items)=>'<div class="stats">'+items.map(([k,v])=>'<div class="stat"><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>';
function bind(id,fn){$(id).onclick=()=>{sound.unlock();sound.fx('pick');fn()}}
function overlay(next,html,close=true) {
  if(!panel.open)returnFocus=document.activeElement;
  change(next);
  $('close').hidden=!close;
  content.className='panel-'+next;
  content.innerHTML=html;
  content.parentElement.scrollTop=0;
  if(!panel.open)panel.showModal();
  const el=content.querySelector('button.big:not(:disabled)')||$('close');
  if(el)el.focus({preventScroll:true,focusVisible:false});
}
function hidePanel(){
  if(panel.open)panel.close();
  content.innerHTML='';
}
function home(){
  hidePanel();sound.stop();change('home');
  race=null;playback=null;world.reset();updateProfile();
  if(!saved)notify('Storage is unavailable. Progress lasts until you close the game.');
  if(returnFocus&&returnFocus.isConnected&&returnFocus.offsetParent)returnFocus.focus({preventScroll:true,focusVisible:false});
}
const {tour,course,finale,podium,equipCrown,career,garage,guide,moveGarage}=screens({$,profile,fmt,icon,action,bind,headline,overlay,eyebrow,home,save,sound,start,stats});
function daily(){
  const date=new Date(),key=dailyKey(date);
  const shortDate=date.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const cleared=profile.cleared===key;
  overlay('daily',eyebrow(shortDate,'day')+headline('Daily Run')+
    '<div class="vista" style="background-image:url(art/'+COURSES[dailyScene(key)].art+'.png)"></div><h3>'+COURSES[dailyScene(key)].name+'</h3>'+
    '<p>Stay on the road for 60 seconds. Today’s traffic stays the same on every attempt.</p>'+
    stats(['Today’s best',fmt(profile.day===key?profile.today:0)],['Finish bonus',cleared?'Claimed':icon('coin')+'+'+PRIZE])+
    action('go','Start daily',true,'play'));
  bind('go',()=>start(true));
}
function start(isDaily,duel=null,options={}){
  if(options.crown&&!qualified(profile)){tour();return}
  playback=null;halted=false;
  hidePanel();document.activeElement?.blur();$('toast').textContent='';
  target=duel;
  const seed=duel?.seed??(isDaily?dailyKey():options.tour||options.crown?0:Math.floor(Math.random()*4294967295));
  race=new Race(seed,isDaily,signal,duel||options);
  prior=race.crown?[]:profile.splits[race.scene].slice();
  world.configure(race,profile);
  $('stop').innerHTML=icon('pause');
  $('stop').setAttribute('aria-label','Pause');$('stop').title='Pause';
  change('race');
  message='';messageUntil=0;tone='';tipText='';$('tip').textContent='';
  frozen=0;timeBank=0;ending=0;last=performance.now();
  $('runKind').textContent=race.crown?'To finish':'Score';
  $('hud').classList.toggle('final-run',race.crown);
  $('timer').hidden=!isDaily&&!race.tour;
  $('timer').classList.remove('low');
  $('lap').hidden=!race.tour;
  $('hud').classList.toggle('touring',race.tour);
  $('rival').classList.toggle('versus',!!target);
  $('rival').hidden=!target;
  $('rival').classList.remove('beaten');
  if(target)$('rival').textContent='Beat '+fmt(target.score);
  world.reset();world.draw(race,profile.active);display();
  sound.unlock();sound.play(true,race.scene);
}
function retry(){
  start(race.daily,target,{tour:race.tour,scene:race.scene,crown:race.crown});
}
function pause(){
  if(mode==='replay'){togglePlayback();return}
  if(mode!=='race')return;
  sound.stop();
  overlay('paused',eyebrow(target?'Duel':race.tour?race.course.name:race.daily?'Daily run':'Endless','flag')+headline('Paused')+
    stats(['Score',fmt(race.score)],['Passed',race.passes],['Coins',icon('coin')+race.coins])+
    '<p class="sub">'+(race.tour?clock(race.time)+' · '+fmt(Math.ceil(race.course.length-race.distance))+' m remaining':'Draft behind a car to charge boost. Dodge at the last moment for a combo.')+'</p>'+
    action('resume','Resume',true,'play')+duo(action('retry','Restart'),action('quit',race.tour?'Courses':'Menu')));
  bind('resume',resume);
  bind('retry',()=>{settle(profile,race);save();retry()});
  bind('quit',()=>{settle(profile,race);save();leaveRun()});
}
function leaveRun(){
  if(race.tour){sound.stop();race=null;tour()}
  else home();
}
function resume(){
  if(mode!=='paused')return;
  hidePanel();document.activeElement?.blur();change('race');
  last=performance.now();frozen=.53;sound.unlock();sound.play();display();
}
function closeOverlay(){
  if(mode==='paused')resume();
  else if(mode==='handoff')result();
  else if(mode==='course'||mode==='finale')tour();
  else home();
}
function say(text,seconds,color=''){
  message=text;messageUntil=race.elapsed+seconds;tone=color;
}
function signal(event,arg,points){
  world.event(event,arg,race);
  sound.fx(event);
  switch(event){
    case 'zone':sound.scene=arg;break;
    case 'boost':say('Boost!',.86,'ice');break;
    case 'smash':say('Smash  +'+points,.65,'gold');break;
    case 'near':say('Near miss  +'+points,.82,'gold');break;
    case 'jump':say('Air time  +'+points,.78,'ice');break;
    case 'guard':say('Shield saved you',.78,'ice');break;
    case 'shield':say('Shield on',.86,'ice');break;
    case 'spare':say('Spare shield  +4',.65,'gold');break;
    case 'magnet':say('Coin magnet',.7,'gold');break;
    case 'cool':say('Dodge!',.42);break;
    case 'crash':case 'finish':
      if(playback)return;
      sound.stop();ending=event==='finish'?.86:.53;change('ending');
      settle(profile,race);save();break;
  }
}
function setText(el,value){const s=String(value);if(el.textContent!==s)el.textContent=s}
function display(){
  const r=race;
  const digits=r.crown?1:r.score>999999?2:r.score>99999?1:0;
  if($('points').dataset.size!==String(digits))$('points').dataset.size=digits;
  setText($('points'),r.crown?Math.ceil(r.course.length-r.distance)+' m':fmt(r.score));
  setText($('speedNum'),Math.round(r.speed*3.6));
  const stage=$('stage');
  stage.hidden=!r.crown||r.result!==null||r.distance%(r.course.length/4)>87;
  if(!stage.hidden){
    setText(stage,(r.zone+1)+' / 4   '+COURSES[r.zone].name);
    stage.style.color=COURSES[r.zone].tint;
  }
  setText($('raceCoins'),r.coins);
  const on=r.turbo>0,v=on?clamp(r.turbo/TURBO):r.fuel/100;
  $('power').classList.toggle('live',on);
  setText($('powerLabel'),on?'Boosting':r.draft?'Charging':'Boost');
  $('boost').firstElementChild.style.transform='scaleX('+v.toFixed(3)+')';
  $('boost').setAttribute('aria-valuenow',Math.floor(v*100));
  if(target){
    const ahead=r.score>target.score;
    $('rival').classList.toggle('beaten',ahead);
    setText($('rival'),ahead?'Ahead +'+fmt(r.score-target.score):'Beat '+fmt(target.score));
  }
  $('guarded').hidden=!r.shield;
  $('attract').hidden=!r.magnet;
  $('combo').hidden=r.combo<2;
  if(r.magnet)setText($('attract').querySelector('span'),Math.ceil(r.magnet)+'s');
  if(r.combo>1){
    setText($('combo').querySelector('span'),r.combo+'x');
    $('combo').querySelector('i').style.transform='scaleX('+clamp(r.chainTime/CHAIN).toFixed(3)+')';
  }
  if(r.tour){
    const total=r.course.length;
    setText($('timer'),clock(r.time));
    $('lapBar').style.transform='scaleX('+clamp(r.distance/total).toFixed(4)+')';
    $('bestDot').hidden=!r.crown&&!prior.length;
    if(r.crown){
      const lead=Math.round(r.distance-r.ace.distance);
      $('bestDot').style.left=clamp(r.ace.distance/total)*100+'%';
      const status=r.result==='finish'?(r.victory?'First place':r.time===r.rival.time?'Tie':'Second place'):
        r.ace.distance>=total?'Ace finished':lead===0?'Neck and neck':Math.abs(lead)+' M '+(lead>0?'ahead':'behind');
      setText($('lapInfo'),status);
      $('lapInfo').classList.toggle('winning',lead>0);
    }else{
      if(prior.length)$('bestDot').style.left=clamp(ghostDistance(prior,r.time)/total)*100+'%';
      const split=r.splits.length-1;
      const delta=prior.length&&split>=0?r.splits[split]-prior[split]:null;
      const liveSplit=delta===null?'':(delta>0?' +':' ')+(delta/100).toFixed(2)+'s';
      setText($('lapInfo'),Math.ceil(Math.max(0,total-r.distance))+' M'+liveSplit);
      $('lapInfo').classList.toggle('winning',delta<0);
    }
  }
  if(r.daily){
    let s=Math.ceil(r.remaining);
    setText($('timer'),Math.floor(s/60)+':'+String(s%60).padStart(2,'0'));
    $('timer').classList.toggle('low',s<=10);
  }
  let text='',color='',help=false;
  const first=r.waves[0]?.num===0&&!r.waves[0]?.passed;
  if(r.result){text=r.victory?'Victory!':r.result==='finish'?'Finish!':'Crash!';color='gold'}
  else if(frozen>0)text='Ready';
  else if(playback&&halted){text='Paused';color='gold'}
  else if(!on&&r.draft&&r.draft.z<3.6+r.rate*.53){text='Dodge!';color='gold'}
  else if(r.elapsed<messageUntil){text=message;color=tone}
  else if(!playback&&first&&r.aim===0&&r.lane===0&&(!r.draft||r.draft.z>3.6+r.rate*.65)){
    text=touch.matches?'Tap left or right to dodge':'Steer with A / D or the arrow keys';help=true;
  }else if(r.draft){
    text=r.draft.z<3.6+r.rate*.53?'Dodge!':'Slipstream';color=text==='Dodge!'?'gold':'ice';
  }else if(on){text='Smash through traffic';color='ice'}
  else if(!playback&&r.elapsed>3.6&&r.elapsed<5.2&&r.waves.some(w=>w.num===1&&w.pickup&&!w.pickup.taken)){
    text='Blue shield blocks one hit';help=true;
  }else if(!playback&&r.elapsed<9&&r.waves.some(w=>w.num===2&&w.pickup&&!w.pickup.taken&&w.pos-r.track<55&&w.pos-r.track>18)){
    text='Hit green chevrons to jump';help=true;
  }else if(!playback&&!r.daily&&r.elapsed>9.5&&r.elapsed<12.2&&!r.boosts){
    text='Follow a car to charge your boost';help=true;
  }
  if(text!==tipText){
    tipText=text;const el=$('tip');el.textContent=text;
    el.className=help?'help':text?'show':'';
    el.setAttribute('special',color);
  }
}
function finalResult(){
  const r=race,{firstWin,gift,pb}=r.paid;
  const finish=r.result==='finish',win=r.victory,tie=finish&&r.time===r.rival.time;
  const gap=(Math.abs(r.time-r.rival.time)/100).toFixed(2)+' s';
  const title=win?'Tour champion':!finish?'Run over':tie?'Photo finish':'Ace wins';
  const note=!finish?fmt(Math.ceil(r.course.length-r.distance))+' m from the finish':
    tie?'Tie! Beat Ace by 0.01 s to win.':win?'You beat Ace by '+gap:'You finished '+gap+' behind Ace';
  const label=firstWin?'Equip Crown paint':'Race again';
  overlay('result',eyebrow(r.course.name,'crown')+headline(title)+
    (win?'<div id="podium" aria-hidden="true">'+icon('crown')+'</div>':'')+
    '<p class="record-label final-gap">'+note+'</p>'+
    stats(['Your time',clock(r.time)],['Ace',clock(r.rival.time)],['Coins',icon('coin')+'+'+fmt(r.coins+gift)])+
    '<p class="sub">'+(firstWin?'Crown paint unlocked · +'+gift+' bonus coins':pb?'Your fastest Crown Run yet!':win?'World Tour complete.':'Draft behind traffic, then dodge late to build boost.')+'</p>'+
    action('primary',label,true,firstWin?'crown':'play')+
    duo(action('quit','Courses'),action('share',navigator.share?'Share score':'Save score'))+
    '<div class="extras"><button id="watch" class="text-link">'+icon('film')+'Replay</button><button id="extra" class="text-link">'+
      (firstWin?icon('flag')+'Race again':icon('auto')+'Garage')+'</button></div>');
  if(win){
    podium();
    if(!r.celebrated){r.celebrated=true;sound.fx('champion')}
  }
  bind('primary',firstWin?equipCrown:retry);
  bind('extra',firstWin?retry:garage);
  bind('quit',leaveRun);bind('share',shareScore);bind('watch',watch);
}
function result(){
  if(race.crown){finalResult();return}
  const {record,prize,best,gift,newBadges,newCar,prism,pb,medal}=race.paid;
  const difference=target?race.score-target.score:0;
  const won=race.result==='finish';
  const title=target?(difference===0?'Tie!':difference>0?'You win!':'Rival wins'):race.tour&&won?METALS[medal]+' medal':won?'Finish!':'Run over';
  const early=race.elapsed<6;
  let detail=fmt(Math.round(race.distance))+' m  ·  '+race.boosts+' boosts  ·  '+race.peak+'x combo';
  if(early)detail='Tap a side or press A / D to switch lanes.';
  if(race.daily)detail=prize?'Daily finish bonus  +'+prize+' coins':Math.floor(race.elapsed)+' / '+DAILY+' seconds';
  if(race.tour)detail=won?fmt(race.score)+' points'+(gift?'  ·  +'+gift+' medal coins':''):fmt(Math.ceil(race.course.length-race.distance))+' m from the finish';
  if(target)detail='Rival '+fmt(target.score)+'  ·  '+(difference===0?'Dead even':fmt(Math.abs(difference))+' points '+(difference>0?'ahead':'behind'));
  const highlight=race.tour&&!target?clock(race.time):fmt(race.score);
  const subtitle=race.tour?(target?clock(race.time):pb?'New best time!':profile.times[race.scene]?'Best  '+clock(profile.times[race.scene]):fmt(race.score)+' points'):record?'New best!':(race.daily?'Daily best  ':'Best  ')+fmt(best);
  const awards=[newCar?'Nova Z unlocked':'',prism?'Prism unlocked':'',newBadges.length===1?newBadges[0].name+' badge':newBadges.length>1?newBadges.length+' new badges':''].filter(Boolean);
  const advance=race.tour&&won&&!target;
  const next=advance?nextRace(profile,race.scene):null;
  const label=advance?(next===null?'Crown Run':'Next race'):'Play again';
  overlay('result',eyebrow(target?'Duel':race.tour?race.course.name:race.daily?'Daily run':'Endless','flag')+headline(title)+
    '<div class="result">'+highlight+'</div><p class="record-label">'+subtitle+'</p>'+
    stats(['Passes',fmt(race.passes)],['Near misses',race.misses],['Coins',icon('coin')+'+'+fmt(race.coins+prize+gift)])+
    '<p class="sub">'+detail+'</p>'+
    (awards.length?'<div class="earnedNow">'+icon('star')+awards.join(' · ')+'</div>':'')+
    action('primary',label,true,advance&&next===null?'crown':'play')+
    duo(action('quit',race.tour?'Courses':'Menu'),action('share',navigator.share?'Share score':'Save score'))+
    '<div class="extras">'+(advance?'<button id="retry" class="text-link">Retry</button>':'')+
    '<button id="watch" class="text-link">'+icon('film')+'Replay</button><button id="handoff" class="text-link">'+icon('flag')+(target?'Pass it back':advance?'Duel':'Challenge a friend')+'</button></div>');
  if(advance)bind('retry',retry);
  bind('primary',advance?()=>{if(next===null)finale();else course(next)}:retry);
  bind('quit',leaveRun);bind('share',shareScore);bind('handoff',handoff);bind('watch',watch);
}
function watch(){
  hidePanel();
  playback=new Playback(race,signal);
  race=playback.race;rate=1;halted=false;ending=0;frozen=0;timeBank=0;messageUntil=0;
  last=performance.now();
  $('stop').innerHTML=icon('pause');$('stop').title='Pause';$('stop').setAttribute('aria-label','Pause');
  $('rate').textContent='1x';
  $('runKind').textContent=race.crown?'To finish':'Score';
  change('replay');world.reset();world.draw(race,profile.active);display();
  sound.play(true,race.scene);
}
function togglePlayback(){
  if(!playback||playback.done)return;
  halted=!halted;
  $('stop').innerHTML=icon(halted?'play':'pause');
  $('stop').title=halted?'Resume replay':'Pause';$('stop').setAttribute('aria-label',$('stop').title);
  if(halted)sound.stop();else{last=performance.now();sound.play()}
  display();
}
function exitPlayback(){
  if(!playback)return;
  race=playback.original;playback=null;halted=false;sound.stop();ending=0;
  world.reset();world.draw(race,profile.active);result();
}
function replayFrame(dt){
  if(halted)return;
  if(playback.done){
    ending+=dt;
    if(ending>.64){exitPlayback();return}
    world.draw(race,profile.active,dt);return;
  }
  timeBank+=dt*rate;
  while(timeBank>=STEP&&!playback.done){playback.tick();timeBank-=STEP}
  if(playback.done)sound.stop();else sound.update(race);
  world.draw(race,profile.active,dt*rate);display();
}
function handoff(){
  const duel={seed:race.seed,scene:race.scene,tour:race.tour,score:Math.max(race.score,target?.score||0)};
  overlay('handoff',eyebrow('Local duel','flag')+headline('Pass the phone')+
    '<p>Hand your device to a friend. They get the same car and the exact same traffic.</p>'+
    '<div class="small-title">Score to beat</div><div class="result">'+fmt(duel.score)+'</div>'+
    action('accept','Start duel',true,'play')+'<button class="text-link" id="back">Back to results</button>');
  bind('accept',()=>start(race.daily,duel));bind('back',result);
}
async function shareScore(){
  const r=race;
  const btn=$('share');btn.disabled=true;
  const label=cardLabel(r);
  const text='I scored '+fmt(r.score)+' in Slipshift ('+label+') with '+r.misses+(r.misses===1?' near miss.':' near misses.')+' Can you beat it?';
  const fallback=()=>{
    if($('scoreText')||mode!=='result')return;
    const p=document.createElement('p');p.id='scoreText';p.className='copybox';p.textContent=text;content.append(p);
  };
  try{
    const canvas=await scorecard(r,profile);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(r!==race||mode!=='result'||!btn.isConnected)return;
    if(!blob)throw Error();
    const file=new File([blob],'Slipshift-'+r.score+'.png',{type:'image/png'});
    if(navigator.share&&navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file],title:'Slipshift',text});return}catch(e){if(e.name==='AbortError')return}
    }
    if(navigator.share){
      try{await navigator.share({title:'Slipshift',text});return}catch(e){if(e.name==='AbortError')return}
    }
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=file.name;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch{fallback()}finally{btn.disabled=false}
}
function resize(){
  menuFX.width=Math.min(innerWidth,1600);menuFX.height=Math.round(menuFX.width*innerHeight/innerWidth);
  world.resize();
  if(race)world.draw(race,profile.active);
}
function frame(ms){
  const dt=clamp((ms-last)/1000,0,.1);last=ms;
  if(mode==='home')paintMenu(ms);
  else if(mode==='replay')replayFrame(dt);
  else if(mode==='race'){
    if(frozen>0)frozen=Math.max(0,frozen-dt);
    else{
      timeBank+=dt;
      while(timeBank>=STEP&&mode==='race'){race.tick();timeBank-=STEP}
    }
    if(mode==='race')sound.update(race);
    world.draw(race,profile.active,dt);display();
  }else if(mode==='ending'){
    ending-=dt;world.draw(race,profile.active,dt);
    if(ending<=0)result();
  }
  requestAnimationFrame(frame);
}

bind('start',()=>start(false));bind('daily',daily);bind('garage',garage);bind('guide',guide);bind('stop',pause);
bind('close',closeOverlay);
bind('tour',tour);bind('career',career);
bind('exit',exitPlayback);bind('rate',()=>{rate=rate===1?2:rate===2?.5:1;$('rate').textContent=rate+'x'});
$('volume').onclick=()=>{
  profile.sound=!profile.sound;sound.set(profile.sound);save();
  if(mode==='race'||!document.activeElement.matches(':focus-visible'))document.activeElement?.blur();
};
panel.addEventListener('cancel',e=>{e.preventDefault();closeOverlay()});
panel.addEventListener('click',e=>{if(e.target===panel)closeOverlay()});
$('road').addEventListener('pointerdown',e=>{
  if(e.button!==0||mode!=='race')return;
  e.preventDefault();race.steer(e.clientX<innerWidth/2?-1:1);
});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target instanceof HTMLInputElement)return;
  const key=e.key.toLowerCase();
  if(key==='m'){e.preventDefault();$('volume').click();return}
  if(mode==='replay'){
    if(key==='escape'){e.preventDefault();exitPlayback()}
    else if(key===' '||key==='p'){e.preventDefault();togglePlayback()}
    return;
  }
  if(mode==='race'){
    if(['a','arrowleft','d','arrowright'].includes(key)){
      e.preventDefault();race.steer(key==='a'||key==='arrowleft'?-1:1);
    }else if(['escape','p',' '].includes(key)){e.preventDefault();pause()}
    return;
  }
  if(mode==='paused'&&key==='p'){e.preventDefault();resume();return}
  if(mode==='garage'&&(key==='arrowleft'||key==='arrowright')){
    e.preventDefault();
    moveGarage(key==='arrowleft'?-1:1);return;
  }
  if(key===' '||key==='enter'){
    if(document.activeElement instanceof HTMLButtonElement&&document.activeElement.matches(':focus-visible'))return;
    const target={home:'start',result:'primary',finale:'startFinal',daily:'go',paused:'resume',how:'go',garage:'choose',handoff:'accept',course:'raceCourse'}[mode];
    if(target){e.preventDefault();$(target).click()}
  }
});
window.addEventListener('resize',resize);
function autoPause(){
  if(mode==='race')pause();
  else if(mode==='replay'&&!halted)togglePlayback();
}
window.addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
window.addEventListener('pagehide',e=>{if(!e.persisted&&race&&!playback&&!race.paid){settle(profile,race);save()}});
window.addEventListener('pageshow',e=>{if(e.persisted)autoPause()});
updateProfile();resize();game.removeAttribute('inert');requestAnimationFrame(frame);
