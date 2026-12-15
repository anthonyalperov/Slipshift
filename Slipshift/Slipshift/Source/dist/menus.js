import {ride} from './sprites.js';
import {FLEET,selectCar,aceRun} from './race.js';
import {COURSES,FINAL,CROWN_PAINT,qualified,clock,medal,METALS,BADGES,CLEAN_PLATE,TRAILS,PAINTS,allGold,GIFT,SPECIAL} from './tour.js';

export function screens(ui){
  const {$,profile:p,fmt,icon,action,bind,headline,overlay,eyebrow,home,save,sound,start,stats}=ui;
  const art=i=>'style="--scene:url(art/'+COURSES[i].art+'.png);--tint:'+COURSES[i].tint+'"';
  const rating=i=>medal(i,p.times[i]);
  const medals=()=>p.times.reduce((total,t,i)=>total+medal(i,t),0);
  function trophy(i){
    const place=rating(i);
    return '<span class="metal m'+place+'" aria-label="'+(METALS[place]||'Unfinished')+'">'+icon(place?'cup':'flag')+'</span>';
  }
  function tour(){
    const done=p.times.filter(Boolean).length;
    const open=qualified(p);
    const label=p.champion?'Tour champion':open?'Race Ace in the final':'Final race · Locked';
    const hint=allGold(p)?'Prism trail unlocked':open?'Earn four golds for the Prism trail':'Finish all four to unlock the Nova Z';
    overlay('tour',headline('World Tour')+
      '<div class="tourSub">'+icon('cup')+' '+medals()+' / 12 <span>'+done+' of 4 finished</span></div>'+
      '<div class="routes">'+COURSES.map((route,i)=>
        '<button class="route" '+art(i)+' id="course'+i+'"><span><b>'+route.name+'</b><small>'+(route.length/1000).toFixed(1)+' km · '+route.level+'</small></span>'+
        '<span class="tag">'+trophy(i)+(p.times[i]?'<small>'+clock(p.times[i])+'</small>':'')+'</span></button>'
      ).join('')+'</div>'+
      '<button id="finale" class="cup-row" '+(open?'':'disabled')+'>'+icon('crown')+
        '<span><b>Crown Run</b><small>'+label+'</small></span>'+
        '<em>'+(p.finalBest?clock(p.finalBest):open?'3.2 km':done+' / 4')+'</em></button>'+
      '<div class="tourReward">'+icon(open?'star':'auto')+'<span>'+hint+'</span></div>');
    COURSES.forEach((_,i)=>bind('course'+i,()=>course(i)));
    bind('finale',finale);
  }
  function finale(){
    if(!qualified(p)){tour();return}
    const ace=aceRun();
    overlay('finale',eyebrow('Tour Final','crown')+headline(FINAL.name)+
      '<div class="versus-grid">'+
        '<div id="myGrid"><b>You</b></div><div id="aceGrid"><b>Ace</b></div><i>VS</i>'+
      '</div>'+
      stats(['Distance','3.2 km'],['Ace',clock(ace.time)],['Your best',p.finalBest?clock(p.finalBest):'--'])+
      '<p class="sub">Race all four courses in one run. You can drive through Ace’s blue ghost.</p>'+
      '<div class="rewardLine">'+icon('crown')+(p.champion?'Crown paint unlocked':'Win Crown paint and '+FINAL.bonus+' coins')+'</div>'+
      action('startFinal','Race Ace',true,'flag')+
      '<button class="text-link" id="allTracks">Back to courses</button>');
    $('myGrid').prepend(miniModel(p.active));
    $('aceGrid').prepend(miniModel(SPECIAL,2,'ACE'));
    bind('startFinal',()=>start(false,null,{crown:true}));
    bind('allTracks',tour);
  }
  function podium(){
    const box=$('podium');
    if(!box)return;
    box.append(miniModel(p.active,CROWN_PAINT));
    const colors=['#ffd028','#ff549e','#5ff8ff','#fcf9e0'];
    for(let i=0;i<44;i++){
      const bit=document.createElement('i');
      bit.style.cssText='left:'+((i*47)%100)+'%;background:'+colors[i%4]+';animation-delay:-'+(i*31%205)/100+'s;animation-duration:'+(1.6+i%8*.18)+'s';
      box.append(bit);
    }
  }
  function equipCrown(){
    if(!p.champion)return;
    p.paints[p.active]=CROWN_PAINT;
    save();
    garage();
    garageTab('paint');
  }
  function course(i){
    const course=COURSES[i],best=p.times[i];
    const ranks=['Finish',clock(course.silver),clock(course.gold)];
    overlay('course',eyebrow('World Tour','globe')+headline(course.name)+
      '<div class="routeHero" '+art(i)+'><small>'+course.flavor+' · '+(course.length/1000).toFixed(1)+' km</small></div>'+
      '<div class="goals">'+ranks.map((v,n)=>'<div class="goal m'+(n+1)+(rating(i)>n?' earned':'')+'">'+icon('cup')+'<strong>'+METALS[n+1]+'</strong><small>'+v+'</small></div>').join('')+'</div>'+
      '<div class="rewardLine">'+(best?'Best time '+clock(best):icon('coin')+' '+GIFT+' coins per new medal')+'</div>'+
      '<p class="sub">'+(best?'The blue marker tracks your best run. Check your lead every 100 m.':'Draft behind traffic to charge boost. Beat the clock to earn silver or gold.')+'</p>'+
      action('raceCourse','Start race',true,'flag')+
      '<div class="two">'+action('backToMap','Courses')+action('rideForever','Endless')+'</div>');
    bind('raceCourse',()=>start(false,null,{tour:true,scene:i}));
    bind('backToMap',tour);
    bind('rideForever',()=>start(false,null,{scene:i}));
  }
  function career(){
    const s=p.stats;
    overlay('career',headline('Records')+
      stats(['Runs',fmt(s.runs)],['Distance',(s.distance/1000).toFixed(1)+' km'],['Top km/h',s.speed])+
      '<div class="careerNumbers">'+[['Best combo',s.combo+'x'],['Near misses',s.misses],['Jumps',s.jumps],['Smashes',s.smashes]].map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>'+
      '<h3 class="badgeTitle">Badges '+p.badges.length+' / '+BADGES.length+'</h3><div class="badges">'+
      BADGES.map(b=>'<div class="badge '+(p.badges.includes(b.id)?'lit':'')+'">'+icon(b.icon)+'<div><b>'+b.name+'</b><small>'+b.goal+'</small></div><span>'+icon('star')+'</span></div>').join('')+'</div>');
  }
  function guide(){
    const lines=[
      ['steer','<strong>Steer.</strong> Tap either half of the screen, or use A / D or the arrow keys. One tap moves one lane.'],
      ['bolt','<strong>Slipstream.</strong> Follow a car to build boost. Dodge late for a near miss. Full boost lets you smash through traffic.'],
      ['jump','<strong>Jump.</strong> Hit green chevrons to leap over a row of traffic. You can still steer in midair.'],
      ['fire','<strong>Combo.</strong> Chain near misses, jumps and smashes within five seconds for up to 5x stunt points.'],
      ['shield','<strong>Shield.</strong> A blue shield blocks one crash. A spare gives four coins.'],
      ['magnet','<strong>Magnet.</strong> Collect coins across all lanes for seven seconds. Spend coins in the garage.']
    ];
    overlay('how',headline('How to play')+lines.map(([s,line])=>'<div class="info-line">'+icon(s)+'<p>'+line+'</p></div>').join('')+action('go','Play',true,'play'));
    bind('go',()=>start(false));
  }
  let select=0,tab='cars';
  function miniModel(i,paint=p.paints[i],plate=p.plate){
    const current=ride(i,paint,plate),cv=current.cloneNode(false);
    cv.getContext('2d').drawImage(current,0,0);cv.setAttribute('aria-hidden','true');
    return cv;
  }
  function showModel(){
    const item=FLEET[select],owned=p.owned.includes(select),active=p.active===select;
    const special=select===SPECIAL;
    const short=Math.max(0,item.cost-p.cash);
    const box=$('carBox');
    box.replaceChildren(miniModel(select));
    box.style.setProperty('--trail',TRAILS[p.trail][1]);box.classList.toggle('prism',p.trail===5);
    $('funds').textContent=fmt(p.cash);
    $('carName').textContent=item.name;
    const btn=$('choose');
    let text='';
    if(tab==='cars'){
      FLEET.forEach((v,i)=>{
        const slot=$('slot'+i);
        slot.setAttribute('aria-pressed',String(i===select));
        slot.replaceChildren(miniModel(i));slot.title=v.name;
        if(!p.owned.includes(i)){
          slot.insertAdjacentHTML('beforeend','<span class="lock" aria-hidden="true"></span>');
          slot.title+=i===SPECIAL?' · World Tour reward':' · '+v.cost+' coins';
        }
      });
      text=active?'Equipped for your next run':owned?'Ready to equip':special?'Finish all four World Tour races to unlock.':short?'Collect '+short+' more coins to unlock.':'Unlock and equip with racing coins.';
    }else{
      const picked=tab==='paint'?p.paints[select]:p.trail;
      document.querySelectorAll('.swatch').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===picked)));
      text=tab==='paint'?PAINTS[picked].name+' paint':TRAILS[picked][0]+' trail';
      if(tab==='paint'&&!p.champion)text+=' · Beat Ace for Crown.';
      if(tab==='trails'&&!allGold(p))text+=' · Win four golds for Prism.';
    }
    $('description').textContent=text;
    btn.innerHTML='<i>'+(active?'Done':owned?'Equip':special?'World Tour':'Unlock '+icon('coin')+item.cost)+'</i>';
    btn.disabled=!owned&&!special&&short>0;
    btn.classList.toggle('disabled',btn.disabled);
  }
  function garageTab(next){
    tab=next;
    if(!p.owned.includes(select)&&tab!=='cars')select=p.active;
    for(const name of ['cars','paint','trails'])$('tab'+name).setAttribute('aria-pressed',String(next===name));
    const box=$('garageBody');
    if(tab==='cars'){
      box.innerHTML='<div class="slots">'+FLEET.map((v,i)=>'<button class="slot" id="slot'+i+'" aria-label="'+v.name+'"></button>').join('')+'</div>';
      FLEET.forEach((v,i)=>bind('slot'+i,()=>{select=i;showModel()}));
    }else{
      const paints=tab==='paint';
      const list=paints?PAINTS.map(v=>[v.name,v.base||FLEET[select].base]):TRAILS;
      box.innerHTML='<div class="swatches">'+list.map(([name,color],i)=>{
        const prism=!paints&&i===5,royal=paints&&i===CROWN_PAINT,locked=prism&&!allGold(p)||royal&&!p.champion;
        return '<button id="sw'+i+'" aria-label="'+name+'" class="swatch'+(prism?' prism':'')+'" style="--swatch:'+color+'" title="'+name+'" '+(locked?'disabled':'')+'><span></span>'+(royal?icon('crown'):locked?icon('cup'):paints&&i===0?'F':'')+'</button>';
      }).join('')+'</div>';
      list.forEach((_,i)=>bind('sw'+i,()=>{
        if(paints)p.paints[select]=i;else p.trail=i;
        save();showModel();
      }));
    }
    showModel();
  }
  function garage(){
    select=p.active;
    overlay('garage',headline('Garage')+
      '<div class="preview" id="carBox"></div>'+
      '<div class="garageLine"><h3 id="carName"></h3><div class="coin-count">'+icon('coin')+'<span id="funds"></span></div></div>'+
      '<div class="garageTabs">'+['cars','paint','trails'].map(n=>'<button id="tab'+n+'">'+n+'</button>').join('')+'</div>'+
      '<div id="garageBody"></div><p id="description" class="sub"></p>'+
      '<label class="plateLabel" for="plate">License plate <input autocomplete="off" type="text" autocapitalize="characters" spellcheck="false" id="plate" maxlength="6" placeholder="SHIFT" aria-label="License plate" value="'+p.plate+'"></label>'+
      action('choose','Done',true));
    for(const n of ['cars','paint','trails'])bind('tab'+n,()=>garageTab(n));
    const edit=$('plate');
    edit.onfocus=()=>edit.select();
    edit.oninput=()=>{
      const cleaned=CLEAN_PLATE(edit.value);
      edit.value=cleaned;p.plate=cleaned||'SHIFT';save();showModel();
    };
    edit.onblur=()=>{edit.value=p.plate};
    edit.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();edit.blur()}};
    bind('choose',()=>{
      if(select===p.active){home();return}
      const fresh=!p.owned.includes(select);
      if(select===SPECIAL&&fresh){tour();return}
      if(selectCar(p,select)){
        if(fresh)sound.fx('buy');
        save();showModel();
      }
    });
    garageTab('cars');
  }
  function moveGarage(dir){
    if(tab==='cars'){
      select=(select+dir+FLEET.length)%FLEET.length;sound.fx('pick');showModel();
    }else{
      const total=tab==='paint'?PAINTS.length-(p.champion?0:1):TRAILS.length-(allGold(p)?0:1);
      const chosen=tab==='paint'?p.paints[select]:p.trail;
      $('sw'+((chosen+dir+total)%total)).click();
    }
  }
  return {tour,course,finale,podium,equipCrown,garage,career,guide,moveGarage};
}
