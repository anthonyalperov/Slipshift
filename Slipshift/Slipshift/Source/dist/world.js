import {clamp,generator} from './race.js';
import {surface,models,ride,traffic,palms,coin,lamp,bend} from './sprites.js';
const {sin,cos,round,abs,max,min}=Math;
import {COURSES,TRAILS} from './tour.js';
import {skylineAssets,posts,pickups,finishLine} from './props.js';
const skies=[];
function skyFor(scene){
  if(!skies[scene]){
    const sky=new Image();
    sky.src='art/'+COURSES[scene].art+'.png';
    skies[scene]=sky;
  }
  return skies[scene];
}
skyFor(0);
const petals=Array.from({length:140},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
const theme=[
 ['#ff6a38','#fff39d','#ffbaa2','#ff5644','#d33a6f2e'],
 ['#ff9251','#ffee7c','#ffaa43','#ff9d32','#fe722945'],
 ['#3cd0eb','#ddffff','#cffff9','#0bcfff','#4aaaff48'],
 ['#f83398','#fff0fe','#54fdff','#f108ef','#154a974a']
];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const random=generator(77);

function ramp(ctx,x,y,u,v,colors) {
  const g=ctx.createLinearGradient(x,y,u,v);
  for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i]);
  return g;
}
function polygon(c,color,...xy) {
  c.fillStyle=color;c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.closePath();c.fill();
}
function glow(ctx,x,y,w,h,col,a=1){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  const halo=ctx.createRadialGradient(0,0,0,0,0,1);halo.addColorStop(0,col);halo.addColorStop(1,'transparent');
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=a;ctx.fillStyle=halo;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function rect(c,color,x,y,w,h){
  c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
}
function mask(c,x,y,img,w,h,flip=false){
  if(x+w*.52<0||x-w*.52>c.canvas.width||w<1||y-h>c.canvas.height)return;
  if(flip){c.save();c.translate(round(x),round(y));c.scale(-1,1);x=y=0}
  c.drawImage(img,round(x-w/2),round(y-h),round(w),round(h));
  if(flip)c.restore();
}
function tarmac(scene){
return surface(720,512,(c,r,p)=>{
  // Repeating pavement. Row sampling gives both the tarmac and markings
  // the same perspective and velocity, even through a bend.
  r('#211634',0,0,720,512);
  c.fillStyle=ramp(c,0,0,720,0,['#4c2453','#2c173d','#231736','#30183e','#281937','#251637','#422049']);
  c.fillRect(0,0,720,512);
  for(let i=0;i<520;i++){
    let x=random()*720;
    r(random()>.45?'#04071f17':'#9454820b',x,0,random()*6,512);
  }
  for(let i=0;i<14500;i++){
    const x=random()*720|0,y=random()*512|0;
    const col=random()>.5?'#c17dbd14':'#08092233';
    r(col,x,y,1+random()*4,random()*12);
  }
  for(let i=0;i<6;i++){
    r('#090b2329',[58,127,275,346,482,556][i]+12,0,34,512);
  }
  for(const left of [true,false]){
    c.save(); if(!left){c.scale(-1,1);c.translate(-720,0)}
    r('#a64163',0,0,23,512);r('#ff9958',0,0,23,256);
    r('#ffd993',0,0,5,256);r('#ff6a79',6,256,17,256);
    r('#23162b',23,0,4,512);r('#ecacb7',27,0,5,512);r('#f9c9ab',27,0,2,512);
    r('#dbadc5',247,0,8,263);r('#fff5d8',248,0,6,259);
    for(let j=0;j<30;j++){
      r(j%2?'#fc4f7344':'#fda15a25',33+random()*34,random()*512,random()*3,random()*160);
    }
    c.restore();
  }
  if(scene){
    c.globalCompositeOperation='source-atop';
    r(['','#97432038','#155a844d','#0c127d50'][scene],0,0,720,512);
    c.globalCompositeOperation='source-over';
    for(let side of [0,1]){
      c.save();if(side){c.scale(-1,1);c.translate(-720,0)}
      if(scene===3){
        r(side?'#f846a9':'#45dff6',1,0,22,512);
        r(side?'#8c1374':'#1f53ac',1,0,22,256);
        r('#e7fcff',26,0,5,512);
        for(let i=0;i<1300;i++){
          r(side?'#ff13a02e':'#12dbff21',33+random()**2*124,random()*512,1+random()*2,random()*23)
        }
      }else if(scene===2){
        r('#c7f4ff',0,0,21,512);r('#17859c',2,0,19,256);r('#efffff',26,0,6,512);
        for(let i=0;i<700;i++)r('#e5fdff47',random()**3*91,random()*512,random()*4,random()*8);
      }else{
        r('#ffb32c',1,0,14,512);r('#862c1b',1,0,14,256);
        for(let i=0;i<500;i++)r('#ff84402a',random()**2*67,random()*512,random()*6,random()*9);
      }
      c.restore();
    }
  }
});
}
const surfaces=[tarmac(0)];
function backdrop(w,h,scene){
  const sky=skyFor(scene);
  const skyW=round(max(w*1.18,h*2.78));
  const skyH=round(min(h*2.01,max(h,skyW/3)));
  const sea=round(h*1.84);
  return surface(skyW,skyH+sea,(c,r,p)=>{
    const base=skyH-h;
    const ran=generator(104);
    if(sky.complete&&sky.naturalWidth){
      c.imageSmoothingEnabled=true;
      c.drawImage(sky,0,0,skyW,skyH);
      // Continue the water below the vanishing point in rippling rows.
      for(let y=0;y<sea;y+=2){
        const sc=1+y*.0019;
        const row=Math.floor(sky.naturalHeight*(.915+.084*ran()));
        c.drawImage(sky,0,row,sky.naturalWidth,2,skyW*(1-sc)*.5+ran()*8-4,skyH+y,skyW*sc,2);
      }
    }else{
      c.fillStyle=ramp(c,0,base,0,skyH,['#0f0b5c','#ff4686','#ffbb52']);
      c.fillRect(0,0,skyW,skyH);
      r('#32153d',0,skyH,skyW,sea);
    }
    c.fillStyle=ramp(c,0,skyH,0,skyH+h*.53,['#2a0b4800','#1a0f47aa','#110e38ef']);
    c.fillRect(0,skyH,skyW,sea);
    if(scene===1||scene===2){
      const snow=scene===2;
      const cols=snow?['#14477b','#132f64','#0e2549']:['#af4838','#7b2542','#341433'];
      for(let n=0;n<3;n++){
        for(let x=0;x<skyW;x+=3){
          const f=x/skyW;
          const k=.09*cos(14*f+n*3)+.032*cos(52*f+n*7);
          const y=skyH+(n*.21+.13+k+ran()*.028)*h;
          r(cols[n],x,y,4,sea);r(snow?'#2e74a1':'#e16940',x,y,4,1);
          if(snow&&ran()>.35){
            const top=y-(ran()*.22+.04)*h;
            p(cols[n],x-6,y+3,x,top,x+6,y+3);
          }
          if(!snow&&ran()>.28)r('#ff99534c',x,y+12+ran()*30,18,2);
        }
      }
      c.fillStyle=ramp(c,0,skyH,0,skyH+sea,['#11092600','#1008298c','#100821e8']);
      c.fillRect(0,skyH,skyW,sea);return;
    }
    // Inlets and apartment blocks with staggered tiers of lit windows.
    for(let j=0;j<3;j++){
      let x=-8;
      while(x<skyW){
        const edge=abs(x/skyW-.5)*2;
        const offset=x<skyW*.5?.46:.265;
        const floor=skyH+h*(j*.19+offset-.16*edge);
        const w=round((.013+ran()*.07)*h)+4;
        const height=round((.025+ran()**2*(x<skyW*.5?.065:.22)+j*.027)*h*min(edge*2,1));
        const y=round(floor-height);
        const wall=['#301559','#211142','#170e33'][j];
        r(wall,x,y,w,sea);
        if(ran()<.45)r(wall,x+3,y-3,w*.49,6);
        r(['#58226a','#3e175e','#241541'][j],x,y,round(w*.3),height);
        r('#c4417e',x,y,w,1);
        if(height>h*.12 && ran()<.4){
          r('#1b123b',x+3,y-10,1,11);r('#ff4683',x+3,y-10,1,2);
        }
        for(let yy=y+3;yy<y+height+5;yy+=4){
          for(let xx=x+2;xx<x+w-2;xx+=4){
            if(ran()<.63)continue;
            r(['#ff96a1','#6545c1','#a44495','#fb7378','#41bacb','#ffd891'][Math.floor(ran()*6)],xx,yy,ran()>.9?3:2,1+Math.floor(ran()*1.5));
          }
        }
        x+=w;
      }
    }
    for(let i=0;i<2000;i++){
      const x=ran()*skyW, y=skyH+(.59+.21*ran()+.085*cos(x*.041))*h;
      const col=i%4?'#170d30':'#22123e';
      r(col,x,y,4+ran()*14,sea);
    }
    c.fillStyle=ramp(c,0,skyH+h*.22,0,skyH+h*1.25,['#11092600','#1c1034aa','#140e2c']);
    c.fillRect(0,skyH+h*.22,skyW,sea);
  });
}
const aceCar=ride(6,2,'ACE');
const streaks=Array.from({length:62},()=>[random()*6.283,random(),random()*.13+.02,random()]);
export class Highway{
  constructor(canvas){
    this.canvas=canvas;
    this.c=canvas.getContext('2d',{alpha:false});
    this.scene=0;this.sprite=models[0];this.trail=0;
    skyFor(0).addEventListener('load',()=>{if(this.scene===0&&this.W)this.plate=backdrop(this.W,this.yh,0)});
    this.reset();
  }
  configure(r,profile){
    this.sprite=ride(profile.active,profile.paints[profile.active],profile.plate);
    this.trail=profile.trail;
    if(r.crown)COURSES.forEach((_,i)=>skyFor(i));
    this.setScene(r.zone);
  }
  setScene(zone){
    if(this.scene===zone)return;
    this.scene=zone;
    const sky=skyFor(zone);
    if(!sky.complete)sky.addEventListener('load',()=>{
      if(this.scene===zone)this.plate=backdrop(this.W,this.yh,zone);
    },{once:true});
    this.resize();
  }
  reset(){this.bits=[];this.shake=0;this.flash=0;this.flashColor='#ff6536';this.turn=0;this.camera=0}
  resize(poster=false){
    const ratio=poster?1:innerWidth/innerHeight;
    this.H=this.canvas.height=poster?1080:round(min(720,innerHeight*min(1.5,devicePixelRatio),1550/ratio));
    this.W=this.canvas.width=round(this.H*ratio);
    const {W,H,c}=this;
    this.portrait=ratio<.9;
    this.yh=round(H*(poster?.5:this.portrait?.355:.365));
    this.yp=round(H*(this.portrait?.82:.837));
    this.L=min(W*.307,H*.38);
    this.carW=min(this.L*.73,max(this.L*.63,H*.165));
    // Keep apparent bumper contact consistent on short and tall displays.
    this.focal=clamp(7.9*(this.yp-this.yh)/this.carW-3.6,22,50);
    this.follow=clamp((ratio-.9)*.45,0,.36);
    this.plate=backdrop(W,this.yh,this.scene);
    this.paint=surfaces[this.scene]??(surfaces[this.scene]=tarmac(this.scene));
    this.topTint=ramp(c,0,0,0,this.yh,['#09073185','#100a3500','#3e199100']);
    this.roadShade=ramp(c,0,this.yh,0,H,[theme[this.scene][4],'#611e6209','#130e3105','#0a0b29a3']);
    this.fog=ramp(c,0,this.yh,0,this.yh+H*.055,[theme[this.scene][2],theme[this.scene][3]+'66','#e5154400']);
    this.base=ramp(c,0,this.yh,0,H,['#47205a','#251039','#130d30']);
    this.low=ramp(c,0,H*.82,0,H,['#0a072c00','#080626ba']);
    c.imageSmoothingEnabled=false;
  }
  center(q){return this.W/2+this.L*(this.turn*(1-q)**2-this.camera*q)}
  project(z){return this.focal/(this.focal+z)}
  at(q,lane=0){return [this.center(q)+this.L*q*lane,this.yh+(this.yp-this.yh)*q]}
  burst(lane,color,count,scale=1){
    if(reduce)count=Math.min(6,count);
    const [x,y]=this.at(.935,lane);
    for(let i=0;i<count;i++){
      const t=Math.random()*Math.PI*2, v=(.12+Math.random()*.46)*this.H*scale;
      this.bits.push({x,y,dx:cos(t)*v,dy:(sin(t)-.4)*v,life:.17+Math.random()*.32,size:(1+Math.random()*3)*scale,color:i%3?color:'#fff7d3'});
    }
  }
  event(name,lane,race){
    if(name==='zone'){
      this.flash=.26;this.flashColor=COURSES[lane].tint;
      this.burst(-1,this.flashColor,19,.85);this.burst(1,this.flashColor,19,.85);
    }
    if(name==='land'){this.shake=.12;this.burst(race.lane,'#d6ffff',18,.6)}
    if(name==='jump'||name==='shield'||name==='guard'||name==='magnet'){
      this.flash=name==='guard'?.4:.15;
      this.flashColor=name==='magnet'?'#ff4c9b':'#32eaff';
      this.burst(race.lane,this.flashColor,name==='guard'?40:20,1.15);
    }
    if(name==='coin')this.burst(race.magnet?race.lane:lane,'#ffca26',9,.64);
    if(name==='boost'){this.flash=.45;this.flashColor='#46dfff';this.shake=.18;this.burst(race.lane,'#51f6ff',26)}
    if(name==='smash'){this.flash=.24;this.flashColor='#ff994e';this.shake=.24;this.burst(lane,'#ff5b42',46,1.45)}
    if(name==='near')this.burst(race.lane,'#62faff',21,.85);
    if(name==='crash'){this.flash=.57;this.flashColor='#ff6b5c';this.shake=.33;this.burst(lane,'#ff9422',76,1.5)}
    if(name==='finish'){this.burst(0,'#ffbd21',80,2);this.burst(1,'#32eeef',55,2);this.burst(-1,'#cc519b',55,2)}
  }
  ground(race){
    const {W,H,c,L,yh,yp}=this;
    const travel=race.distance;
    const [hot,white,edgeTint,haloColor]=theme[this.scene];
    const camX=this.center(0);
    c.fillStyle=this.base;c.fillRect(0,0,W,H);
    const offset=round((W-this.plate.width)*.5+(camX-W*.5)*.31);
    c.drawImage(this.plate,offset,yh+round(yh*1.84)-this.plate.height);
    // Sunset deepens into violet as the run goes on, returning at dawn.
    const night=(.5-.5*cos(travel/505))*(this.scene?.24:1);
    if(night>.05){
      c.fillStyle='rgba(21,10,76,'+night*.47+')';c.fillRect(0,0,W,H);
      c.globalCompositeOperation='screen';
      c.fillStyle='rgba(0,50,190,'+night*.26+')';c.fillRect(0,0,W,H);
      c.globalCompositeOperation='source-over';
    }
    c.fillStyle=this.topTint;c.fillRect(0,0,W,yh);
    const depth=yp-yh;
    for(let y=yh+1;y<H;y++){
      const q=(y-yh)/depth;
      const t=travel+this.focal*(1-1/q);
      const src=(Math.floor(t*32)%512+512)%512;
      const half=q*L*1.665;
      const x=this.center(q);
      const side=half*1.47;
      c.fillStyle=this.scene===2?(src<256?'#3979a4':'#3a72a9'):this.scene===1?(src<256?'#712540':'#72293f'):(src<256?'#21153a':'#24163d');c.fillRect(round(x-side),y,Math.ceil(2*side),1);
      if(q>.08){
        c.fillStyle=src<36?edgeTint:this.scene===2?'#70c5dd':this.scene===1?'#bd5235':'#381346';
        c.fillRect(round(x-side),y,max(1,round(half*.1)),1);
        c.fillRect(round(x+side-half*.1),y,max(1,round(half*.1)),1);
      }
      c.drawImage(this.paint,0,src,720,1,round(x-half),y,round(half*2)+1,1);
    }
    c.fillStyle=this.roadShade;c.fillRect(0,yh+1,W,H-yh);
    glow(c,camX,yh+H*.04,L*.46,H*.15,haloColor,.42);
    c.fillStyle=this.fog;c.fillRect(round(camX-L*.123),yh,L*.246,H*.055);
    // Rails follow the same perspective as asphalt and cars.
    const end=(H-yh)/(yp-yh)+.16;
    for(const s of [-1,1]){
      const edge=(q,h)=>[this.center(q)+s*L*1.74*q, yh+depth*q-h*q*L];
      const ribbon=(top,bot,col)=>{
        c.beginPath();
        for(let i=0;i<=32;i++){const [x,y]=edge(end*i/32,top);c.lineTo(x,y)}
        for(let i=32;i>=0;i--){const [x,y]=edge(end*i/32,bot);c.lineTo(x,y)}
        c.closePath();c.fillStyle=col;c.fill();
      };
      ribbon(.245,0,'#150d2b');ribbon(.23,.12,'#63416f');ribbon(.23,.213,edgeTint);
      ribbon(.2,.187,'#a65c93');ribbon(.148,.122,'#351d56');ribbon(.032,.012,this.scene?hot:'#a04677');
      for(let z=4-travel%4-8;z<194;z+=4){
        const q=this.project(z),sz=L*q;
        const [x,y]=edge(q,0);
        if(x<0||x>W)continue;
        rect(c,'#160c2e',x-sz*.018,y-sz*.13,sz*.036,sz*.12);
        rect(c,'#8b5489',x-sz*.019,y-sz*.13,sz*.01,sz*.12);
        if((Math.round((z+travel)/4)&1)===0){
          const [rx,ry]=edge(q,.175);
          rect(c,hot,rx-sz*.052,ry-sz*.023,sz*.104,max(1,sz*.046));
          rect(c,white,rx-sz*.04,ry-sz*.011,sz*.08,max(1,sz*.022));
          if(q>.27)glow(c,rx,ry,sz*.15,sz*.105,hot,.65);
        }
      }
    }
    this.roadside(travel);
    if(race.tour){
      const remain=race.course.length-race.distance;
      if(remain<250){
        const q=this.project(remain),[x,y]=this.at(q),w=3.64*L*q;
        c.globalAlpha=clamp((250-remain)/100);
        mask(c,x,y,finishLine,w,w*121/440);
        const sq=L*q*.15;
        for(let i=0;i<22;i++)for(let j=0;j<2;j++)rect(c,(i+j)%2?'#150e27':'#fff',x+sq*(i-11),y+j*sq*.46,sq+.5,sq*.46+1);
        c.globalAlpha=1;
      }
    }
  }
  roadside(travel){
    const {c,L}=this;
    const end=Math.floor((travel+365)/14);
    for(let n=end;n>=(travel-7)/14;n--){
      const z=n*14-travel, q=this.project(z), unit=L*q;
      c.globalAlpha=clamp((360-z)/170);
      for(const s of [-1,1]){
        const [side,y]=this.at(q,2.39*s);
        if(this.scene!==0){
          const set=skylineAssets[this.scene];
          const j=this.scene===1?(n%3===0?2:n%2):n%2;
          if(this.scene===2||(n+s)%3!==0){
            const h=(this.scene===1?(j===2?1.86:.91):this.scene===2?1.42:2.48)*unit*(1+.21*Math.cos(n*13+s));
            const x=this.at(q,(j===2?2.65:2.34)*s)[0];
            mask(c,x,y,set[j],h*set[j].width/set[j].height,h,s>0);
          }
          if(n%4===1){
            const x=this.at(q,1.965*s)[0];
            mask(c,x,y,bend,unit*.52,unit*.61,s>0);
          }else if(this.scene===3&&n%4===0){
            const x=this.at(q,1.86*s)[0];
            mask(c,x-s*unit*.42,y,lamp,unit*1.14,unit*1.81,s>0);
          }else{
            const x=this.at(q,1.86*s)[0],height=unit*(this.scene===3?.97:.69);
            mask(c,x,y,posts[this.scene],height*.42,height,s>0);
          }
          continue;
        }
        if((n+s)%3!==0 && (s<0 || n%4<2)){
          const size=unit*(n%2?2.14:2.61)*(this.portrait?1.20:1);
          rect(c,'#140a2a',side-unit*.12,y-unit*.045,unit*.25,unit*.058);
          mask(c,side,y,palms[n%2],size*.71,size,s===1);
        }
        if(n%2===0){
          const [x]=this.at(q,1.855*s),h=unit*1.82;
          mask(c,x-s*unit*.43,y,lamp,h*.633,h,s>0);
        }else if(n%4===1){
          const [x]=this.at(q,1.95*s);
          mask(c,x,y,bend,unit*.55,unit*.67,s>0);
        }
      }
    }
    c.globalAlpha=1;
  }
  pad(z,lane,phase){
    const {c,L}=this;
    const point=(offset,h=0)=>{
      const q=this.project(z+offset),[x,y]=this.at(q,lane);
      return [x,y-h*L*q,L*q];
    };
    const at=(d,u,h=0)=>{const [x,y,w]=point(d,h);return [x+w*u,y]};
    const color=(Math.floor(phase*8)%2)?'#46ffbc':'#8ffff5';
    polygon(c,'#0b234c',...at(-1,-.41),...at(6,-.41,.1),...at(6,.41,.1),...at(-1,.41));
    for(let j=0;j<3;j++){
      const d=j*2.05;
      polygon(c,color,...at(d-1,-.29,d*.013),...at(d+.05,0,d*.013+.01),...at(d-1,.29,d*.013),...at(d+.14,.29,d*.013),...at(d+1.2,0,d*.013+.025),...at(d+.14,-.29,d*.013));
    }
    for(const s of [-1,1])polygon(c,'#00ffaa',...at(-1,s*.33),...at(6,s*.33,.10),...at(6,s*.41,.10),...at(-1,s*.41));
    const [x,y,w]=point(2);
    glow(c,x,y,w*.6,w*.33,'#00eeac',.3);
  }
  weather(race){
    if(!this.scene||reduce)return;
    const {c,W,H}=this,t=race.elapsed;
    c.save();
    const snow=this.scene===2,rain=this.scene===3;
    c.strokeStyle=rain?'#9eeaff6b':'#ffcd7d70';c.lineWidth=rain?1:1.4;
    c.beginPath();
    for(const [a,b,d,e] of petals){
      if(this.scene===1&&e<.56)continue;
      const f=(b+t*(rain?1.1+d:snow?.12+d*.27:.34+d*.51))%1;
      const x=W*((a+f*(rain?-.095:snow?.072*cos(t+d*23):.42)+1)%1);
      const y=rain||snow?H*f:H*(.27+f*.73);
      if(snow){
        const s=1+Math.round(d*2);
        rect(c,d>.55?'#ebfaffc5':'#b1d5fa85',x,y,s,s);
      }else if(rain){c.moveTo(x,y);c.lineTo(x-1.4,y+H*(.012+.018*e))}
      else {c.moveTo(x,y);c.lineTo(x+d*W*.016,y+1.5)}
    }
    c.stroke();c.restore();
  }
  pack(race){
    const {c,L,H}=this;
    for(let i=race.waves.length-1;i>=0;i--){
      const w=race.waves[i],z=w.pos-race.track;
      if(z< -10||z>270)continue;
      c.globalAlpha=clamp((270-z)/130);
      const q=this.project(z);
      for(const v of w.cars){
        if(v.broken)continue;
        const [x,y]=this.at(q,v.lane),spr=traffic[v.style];
        const wid=this.carW*.91*q,ht=wid*(spr.height/spr.width);
        rect(c,'#100a27bd',x-wid*.52,y-wid*.04,wid*1.04,wid*.07);
        if(q>.25){
          for(const i of [-.31,.31])glow(c,x+wid*i,y,wid*.17,wid*.16,'#ff1a32',.41);
        }
        mask(c,x,y,spr,wid,ht);
      }
      const obj=w.pickup;
      if(obj&&!obj.taken){
        const gap=z+obj.offset;
        if(gap>-3){
          if(obj.kind==='jump')this.pad(gap,obj.lane,race.elapsed);
          else{
            const qp=this.project(gap),[x,y]=this.at(qp,obj.lane);
            const size=qp*min(L*.43,this.carW*.65),yy=y-size*(.25+sin(race.elapsed*4)*.08);
            glow(c,x,yy-size*.5,size*1.25,size*1.25,obj.kind==='shield'?'#00caff':'#fb2199',.72);
            mask(c,x,yy,pickups[obj.kind],size,size);
          }
        }
      }
      for(const item of w.coins){
        const zc=z+item.offset;
        if(item.taken || zc< -5)continue;
        const pull=race.magnet?clamp((30-zc)/22)**1.6:0;
        const qc=this.project(zc),[x,y]=this.at(qc,item.lane+pull*(race.lane-item.lane));
        const size=qc*min(L*.265,this.carW*.38);
        const cy=y-size*(.85+sin(race.elapsed*5+item.offset)*.1);
        glow(c,x,cy,size,size,'#ff7e19',.48);
        rect(c,'#1a0c29ac',x-size*.34,y,size*.68,size*.13);
        mask(c,x,cy+size*.5,coin,size*(.57+.43*abs(sin(race.elapsed*4.2+item.offset*.04))),size);
      }
    }
    c.globalAlpha=1;
    if(race.draft){
      const {z,lane}=race.draft;
      const intense=clamp(1-z/34);
      const from=this.project(z);
      const ready=z<=3.6+race.rate*.42;
      c.save();
      c.globalAlpha=.18+.25*intense;
      for(let side of [-1,1]){
        const f=side*.37;
        const [x1,y1]=this.at(from,lane+f*.78),[x2,y2]=this.at(.985,lane+f);
        const [x3,y3]=this.at(.985,lane+f*1.16);
        const shine=ramp(c,x1,y1,x2,y2,ready?['#ffb7330a','#ffb733','#ff6a00']:['#11deff00','#11deff','#a6fbff']);
        polygon(c,shine,x1,y1,x2,y2,x3,y3);
      }
      c.restore();
      for(let i=0;i<12;i++){
        const t=(i*.173+race.elapsed*1.9)%1;
        let q=from+(1-from)*t;
        const [x,y]=this.at(q,lane+(i%2?1:-1)*(.27+.04*sin(i*2)+t*.15));
        rect(c,i%3?'#78e6ff':'#fff7da',x,y,max(1,q*L*.009),H*.02*q*intense);
      }
    }
  }
  ghost(race){
    const ace=race.ace;
    if(!ace)return;
    const gap=ace.distance-race.distance;
    if(gap< -8||gap>175)return;
    const {c,H}=this;
    const q=this.project(gap),[x,y]=this.at(q,ace.lane);
    const w=this.carW*q,h=w*100/176;
    const lift=ace.air*min(H*.209*q,w*1.05);
    const proximity=clamp(abs(ace.lane-race.lane)*1.85+abs(gap)*.063);
    c.save();
    const visibility=clamp((gap+8)/5)*clamp((175-gap)/60);
    c.globalAlpha=visibility*(.14+.55*proximity);
    glow(c,x,y-lift-h*.24,w*.69,h*.86,'#24eaff',.5);
    mask(c,x,y-lift,aceCar,w,h);
    for(let j=0;j<10;j++){
      rect(c,'#87faff77',x-w*.42,y-lift-h*(j+.5)/10,w*.84,1);
    }
    const u=clamp(H*.019,10,16)*(.83+min(.2,q*.23));
    const top=y-lift-h-u*1.66;
    c.globalAlpha=visibility*(.52+.48*proximity);
    rect(c,'#0a0b32',x-u*1.8,top,u*3.6,u*1.34);
    rect(c,'#62faff',x-u*1.8,top+u*1.34,u*3.6,2);
    c.fillStyle='#8dffff';c.textAlign='center';c.font=u+'px Racer, sans-serif';
    c.fillText('ACE',x,top+u);
    c.restore();
  }
  driver(race,id){
    const {c,H,carW:width}=this;
    const drift=clamp(race.vx/7,-1,1);
    let [x,y]=this.at(1,race.lane);
    const ht=width*100/176, t=race.elapsed;
    const tint=this.trail===5?'hsl('+Math.floor(t*125%360)+' 100% 58%)':TRAILS[this.trail][1];
    const power=race.turbo>0, boost=race.rush,tail=power?'#05dfff':'#fc1640';
    const jiggle=reduce?0:sin(t*33)*.54+sin(t*49)*.34;
    y+=jiggle;
    const reach=width*(.6+boost*.7);
    let g=ramp(c,x,y,x,y+reach,[power?'#1ccdfa':tint,'transparent']);
    c.save();c.globalAlpha=power?.74:.46;
    for(let s of [-1,1]){
      const a=x+s*width*.316;
      polygon(c,g,a-width*.072,y-9,a+width*.072,y-9,a+width*.16+s*width*.08,y+reach,a-width*.16+s*width*.08,y+reach);
      if(abs(drift)>.18 && !reduce){
        polygon(c,'#140e2d97',a-width*.035,y-5,a+width*.045,y-5,a+width*.05-drift*width*.56,y+width*.54,a-width*.06-drift*width*.56,y+width*.54);
      }
    }
    c.restore();
    c.fillStyle='#0a081ecf';c.beginPath();c.ellipse(x,y-width*.02,width*(.55-race.air*.15),width*.072,0,0,Math.PI*2);c.fill();
    if(this.trail)glow(c,x,y,width*.74,width*.18,tint,.64);
    if(race.air>0){
      glow(c,x,y,width*.7,width*.09,'#54fcd6',.47);
      y-=race.air*min(this.H*.209,width*1.05);
    }
    if(power||race.draft)glow(c,x,y,width*.74,width*.41,'#00ddee',power?.85:.37);
    c.save();c.translate(round(x),round(y));
    c.rotate(-drift*(race.air?.092:.044));
    c.transform(1,0,-drift*.18,1,0,0);
    if(power){
      for(let i=0;i<2;i++){
        c.globalAlpha=.28-i*.13;
        c.drawImage(this.sprite,-width*.51,heightBias(ht,i),width*1.02,ht);
      }
      c.globalAlpha=1;
    }
    mask(c,0,0,this.sprite,width,ht);
    for(const s of [-1,1])glow(c,s*width*.278,-ht*.49,width*.196,width*.099,tail,power?.62:.41);
    if(power || abs(drift)>.75){
      for(const v of ([0,3].includes(id)?[-.19]:[-.26,.26])){
        let fx=v*width,fy=-.12*ht;
        let length=width*(power?.24:.08)*(.6+.4*sin(48*t)**2);
        polygon(c,power?'#37deff':'#ff802c',fx-width*.036,fy,fx+width*.031,fy,fx+width*.042,fy+length*.42,fx,fy+length,fx-width*.04,fy+length*.5);
        polygon(c,'#fffce5',fx-width*.026,fy,fx+width*.022,fy,fx,fy+length*.71);
        glow(c,fx,fy,width*.16,width*.195,power?'#36fafd':'#ff982d',.8);
      }
    }
    c.restore();
    if(race.shield || race.magnet>0){
      c.save();c.translate(x,y-ht*.47);
      if(race.shield){
        c.strokeStyle='#5defff';c.fillStyle='#44bfff17';c.lineWidth=max(1.5,width*.01);
        c.beginPath();c.ellipse(0,0,width*.6,ht*.745,0,0,Math.PI*2);c.fill();c.stroke();
        c.strokeStyle='#defeff';
        for(let i=0;i<2;i++){
          const a=t*1.7+i*Math.PI;
          c.beginPath();c.ellipse(0,0,width*.575,ht*.704,0,a,a+.65);c.stroke();
        }
      }
      if(race.magnet>0){
        for(let i=0;i<9;i++){
          const a=t*4+(i/9)*Math.PI*2;
          rect(c,i%3?'#ff65d2':'#fff2cc',cos(a)*width*.65,sin(a)*ht*.72,max(2,width*.02),max(2,width*.02));
        }
      }
      c.restore();
    }
    if(boost>.1&&!reduce){
      c.save();c.globalAlpha=boost*.64;
      for(const [angle,start,speed,size] of streaks){
        const r0=(start+t*(1.6+speed))%1;
        const cx=cos(angle)*this.W,cy=sin(angle)*H;
        const r=.3+r0*.5;
        const a=this.W*.5,b=H*.5;
        c.strokeStyle=size>.5?'#7af6ff':'#fceeff';
        c.lineWidth=.5+size*1.4;c.beginPath();c.moveTo(a+cx*r,b+cy*r);c.lineTo(a+cx*(r+speed),b+cy*(r+speed));c.stroke();
      }
      c.restore();
    }
  }
  draw(race,model,dt=0) {
    this.setScene(race.zone);
    const {c,W,H}=this;
    this.turn=(sin(race.distance*.0055)*.55+sin(race.distance*.0021)*.46)*clamp(race.distance/170)*(this.portrait?.67:1)*(reduce?.55:1);
    this.camera=race.cam*this.follow;
    c.save();
    if(this.shake>0&&!reduce){
      this.shake=Math.max(this.shake-dt,0);
      const p=this.shake*H*.031;
      c.translate(round(Math.random()*p-p*.5),round(Math.random()*p-p*.5));
    }
    this.ground(race);
    if(race.crown)this.ghost(race);
    this.pack(race);
    this.driver(race,model);
    this.weather(race);
    for(let b of this.bits){
      b.life-=dt; b.dy+=dt*H*.75; b.x+=b.dx*dt; b.y+=b.dy*dt;
      c.globalAlpha=clamp(b.life*5);
      rect(c,b.color,b.x,b.y,b.size,b.size*1.37);
    }
    c.globalAlpha=1;this.bits=this.bits.filter(b=>b.life>0);
    c.fillStyle=this.low;c.fillRect(0,H*.82,W,H*.18);
    if(this.flash>0){
      this.flash=max(0,this.flash-dt*1.86);
      c.globalAlpha=this.flash*(reduce?.1:.58);
      c.fillStyle=this.flashColor;c.fillRect(0,0,W,H);
    }
    c.restore();
  }
}
function heightBias(h,i){return -h+3+i*3}

// Render a clean scorecard without disturbing the race or exposing a custom plate.
export async function postcard(canvas,scene,profile){
  const sky=skyFor(scene);
  try{await sky.decode()}catch{}
  const view=new Highway(canvas);
  view.scene=scene;
  view.resize(true);
  view.sprite=ride(profile.active,profile.paints[profile.active],'SHIFT');
  view.trail=profile.trail;
  const car={lane:0,elapsed:1.5,vx:0,rush:0,air:0,distance:34};
  view.ground(car);
  view.yp=868;
  view.carW=420;
  view.driver(car,profile.active);
}
