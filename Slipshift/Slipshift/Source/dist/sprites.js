import {PAINTS} from './tour.js';
import {FLEET,generator} from './race.js';

export function surface(w,h,draw) {
  const o=document.createElement('canvas');
  o.width=w;o.height=h;
  const c=o.getContext('2d');c.imageSmoothingEnabled=false;
  const r=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const p=(col,...xy)=>{
    c.fillStyle=col;c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.closePath();c.fill();
  };
  const disk=(col,x,y,radius)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill()};
  draw(c,r,p,disk);
  return o;
}
const outline='#0a0720',shadow='#241032',glass='#291335',flame='#ff3844',gold='#fff7a0';
const both=(ctx,fn,width=176)=>{
  fn(false);
  ctx.save();ctx.translate(width,0);ctx.scale(-1,1);fn(true);ctx.restore();
};
const glow=(ctx,x,y,sz,col)=>{
  let g=ctx.createRadialGradient(x,y,0,x,y,sz);
  g.addColorStop(0,col);g.addColorStop(1,'transparent');
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;
  ctx.fillRect(x-sz,y-sz,sz*2,sz*2);ctx.restore();
};
function player(body,idx,plate='SHIFT') {
  return surface(176,100,(ctx,r,p,c)=>{
    const {base:b,light:l,dark:d,kind:k}=body;
    const a=k===0?0:k===2?1:6;
    // Tires and road-facing chassis
    r(outline,16,60,144,34);
    both(ctx,()=>{
      p(outline,3,60,9,48,29,53,28,96,24,100,5,100,2,96);
      r('#20112d',5,71,3,24);r('#573053',5,74,1,12);
      r(shadow,15,92,10,3);
      for(let j=0;j<4;j++)r('#190e26',7+j*4,95,2,4);
    });
    // Cabin, window frame, rear glass and dashboard reflections
    p(outline,14,45,35+a,5+a,42+a,1+a,133-a,1+a,141-a,5+a,164,45);
    p(d,16,46,37+a,6+a,45+a,2+a,131-a,2+a,139-a,6+a,160,46);
    p(b,17,41,38+a,5+a,45+a,2+a,131-a,2+a,138-a,5+a,159,41,143,31,132-a,7+a,44+a,7+a,32,34);
    r(l,43+a,2+a,90-2*a,2);r(gold,50+a,2+a,53,1);
    p(outline,24,37,42+a,6+a,134-a,6+a,152,37);
    p(glass,29,34,44+a,8+a,131-a,8+a,147,34);
    p('#4d295a',29,33,44+a,8+a,94,8+a,74,14+a,60,16+a,53,25+a);
    p('#342353',119,9+a,130-a,9+a,146,33,137,27);
    r('#0c0a22',73,9+a,30,5);r(shadow,78,14+a,20,2);
    both(ctx,()=>{
      p(outline,38,34,44,20+a,50,17+a,64,17+a,69,24+a,70,34);
      r('#381947',49,17+a,14,2);
      p(l,21,35,37+a,6+a,43+a,3+a,37+a,10+a,24,34);
      p(outline,4,26,15,26,22,32,29,34,23,39,4,35,2,33,2,28);
      r(d,4,28,10,6);r(l,4,27,11,1);r(b,4,28,3,5);
      r('#331433',8,30,8,4);
    });
    // Fenders, trunk, rear skirt
    p(outline,4,52,16,39,30,30,146,30,161,39,172,52,172,80,165,92,11,92,4,80);
    p(b,6,52,20,39,33,31,143,31,157,39,170,52,170,79,163,89,13,89,6,79);
    p(d,7,55,15,50,31,45,145,45,163,50,169,55,168,79,162,87,14,87,8,79);
    r(shadow,16,60,144,22);
    r(b,20,48,136,23);r(d,24,50,128,16);
    r(l,34,33,108,2);r(d,34,36,108,2);
    r(d,27,41,122,6);r(outline,32,46,112,2);
    r(shadow,35,48,106,13);r(outline,23,60,130,3);
    r(b,33,63,110,2);
    r('#361435',55,52,66,6);r(outline,58,54,60,2);
    both(ctx,()=>{
      p(l,6,53,21,38,33,31,37,32,22,42,17,50);
      p(gold,8,51,21,38,28,36,15,47);
      p(d,8,52,18,49,27,39,31,44,24,57,15,56,10,68);
      p(shadow,9,61,14,52,18,53,17,77,11,80);
      r(outline,19,57,2,21);
      p(l,5,60,7,52,13,50,8,54,6,63);
      r(l,8,63,12,2);r(b,10,65,7,2);
      p(outline,10,83,27,79,55,84,55,90,14,90);
      r(b,13,86,16,2);r(d,14,88,20,2);
      r('#ff3f52',21,63,35,2);r('#ffe888',22,63,20,1);
    });
    r(d,23,68,130,12);
    r(b,24,67,128,3);r(outline,42,82,92,7);r(d,46,84,84,3);
    r(shadow,18,78,140,2);
    r(outline,67,71,42,11);r('#3b234b',72,73,32,13);r('#18102f',74,74,28,10);
    r('#6c4a79',75,84,26,1);
    ctx.fillStyle='#ffe495';ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.fillText(plate,88,81,25);
    for(const x of k===0?[54]:[41,135]){
      c(outline,x,88,9);c('#594466',x,88,7);c('#dda1a5',x,88,6);c('#100c1b',x,88,5);
      r('#faaf79',x-3,81,7,1);
    }
    if(k===0){
      both(ctx,()=>{
        p(outline,30,22,38,22,36,35,33,38,29,38);
        r(d,30,26,2,10);r(l,30,31,1,4);
        p(shadow,26,41,54,41,59,47,59,58,54,63,26,63,20,56,20,48);
        for(let x of [32,50]){
          c(outline,x,52,9);c('#a50831',x,52,8);c('#ff0e29',x,52,7);
          c('#ff6440',x,52,6);c('#fffaa4',x,52,5.2);c('#ff312c',x,52,4.2);c('#b81131',x,52,3);
          glow(ctx,x,52,15,'#ff101095');
        }
      });
      r(outline,18,18,140,7);r(b,20,18,136,2);r(l,20,18,87,1);
      r(d,25,21,126,2);
      for(let x of [18,154]){r(outline,x,17,5,13);r(b,x+1,18,2,10);r(l,x+1,18,2,3)}
      r('#ff2440',67,29,42,2);
    }else if(k===1){
      r(outline,26,38,124,23);r('#513372',30,39,116,1);
      for(let i=0;i<4;i++){r(outline,42-i*4,15+i*5,92+i*8,3);r(d,42-i*4,15+i*5,92+i*8,1)}
      r(flame,26,45,124,3);r('#ffe17c',27,45,122,1);
      both(ctx,()=>{
        p(flame,25,44,63,44,52,57,23,57);p(gold,26,47,58,47,52,52,25,52);
        for(let x=0;x<4;x++)r('#541634',31+x*6,49,2,8);
        r('#191029',24,71,32,4);r('#715092',26,72,28,1);glow(ctx,39,51,18,'#fc132669');
      });
    }else{
      r(outline,20,33,136,5);r('#63537f',20,33,136,1);
      r(outline,20,41,136,21);r(shadow,23,42,130,2);
      both(ctx,()=>{
        for(let x of [28,39,50]){
          p(flame,x,44,x+8,44,x+10,58,x+2,58);r(gold,x+3,46,4,10);glow(ctx,x+4,50,12,'#ef031150');
        }
        r(outline,75,63,10,7);r(outline,75,37,10,5);r(outline,75,2,10,4);
      });
    }
    c('#0e0c20',88,45,3);c(l,88,45,1.5);
    if(k===3){
      // Wide carbon wing, split running lights and a twin cyan accent.
      both(ctx,()=>{
        p(outline,26,17,32,17,36,32,30,36);r(l,29,19,2,10);r(outline,20,17,6,7);
        p(outline,13,42,83,43,76,54,45,53,40,59,22,59);
        p('#00f2fb',16,43,84,43,79,47,40,47,36,52,24,52);
        r('#eefeff',19,43,56,2);
        r('#ff3771',26,56,12,2);
        p(outline,3,78,26,82,16,93,2,91);
        p('#31fcff',3,89,18,89,16,91,3,91);
        p(outline,20,70,62,73,36,76,24,75);
        r(outline,31,32,14,4);r(l,34,33,11,1);
        r('#262846',64,18,10,4);r('#6bdce7',76,32,2,8);
        r('#1b1037',59,88,22,3);r('#98fcff',48,91,34,1);
        glow(ctx,34,46,18,'#00d7ff55');
      });
      r(outline,10,12,156,7);r(b,9,13,158,2);r(l,13,12,150,1);
      for(const x of [9,162]){r(outline,x,10,5,15);r('#32fcff',x,10,3,12)}
      r('#120e2a',78,33,20,8);r('#3ff6fa',86,34,4,6);
      r('#f5347a',67,27,42,2);
    }
    if(body.royal){
      both(ctx,()=>{
        r('#20163e',65,2+a,7,5);r('#ffeec3',73,2+a,2,5);
        r('#1b1134',65,32,7,7);r('#fff8bf',73,32,2,7);
        r('#241339',66,64,7,5);r('#fff0c2',74,64,2,5);
        p('#271032',15,70,27,70,32,75,46,75,50,79,22,79);
        r('#fff5b3',21,71,3,3);r('#f8991c',24,74,7,2);
        r('#fff8dd',33,87,11,2);
      });
      r('#170f27',78,39,20,14);
      p('#ffdc34',81,42,85,45,88,40,91,45,95,42,93,49,83,49);
      r('#fff296',83,50,10,1);r('#ee176f',87,45,2,2);
    }
    if(idx===5){r('#ff395f',53,64,70,2);r('#fe3061',72,88,32,2)}
  });
}
const trafficColors=[
  ['#bbb9ee','#7c689d','#ffe3c0'],['#3c81f7','#27356d','#80deff'],['#ffb331','#b6451f','#fff48e'],
  ['#9858b4','#482257','#fdc9f4'],['#28b5b7','#195287','#abffff'],['#fc6325','#ae1e42','#ffdb75'],['#64678a','#303059','#dad8fb']
];
function civilian([b,d,l],i){
  const van=i===1||i===3, wagon=i===0||i===6;
  return surface(108,van?86:68,(ctx,r,p,c)=>{
    const w=van?12:wagon?18:23,y=van?18:0;
    r(outline,7,39+y,16,29);r(outline,85,39+y,16,29);r(outline,9,52+y,90,10);
    p(outline,4,29+y,w,4,w+6,1,102-w,1,108-w,4,104,29+y,104,57+y,98,61+y,10,61+y,4,57+y);
    p(b,6,29+y,w+2,4,106-w,4,102,29+y,101,55+y,97,59+y,11,59+y,7,54+y);
    p(outline,12,27+y,w+4,7,104-w,7,96,27+y);
    p('#39205c',15,25+y,w+6,9,102-w,9,93,25+y);
    p('#583775',16,25+y,w+6,9,87-w,9,50,14+y,35,15+y,31,22+y);
    r(l,w+2,3,104-2*w,2);
    r('#ff3350',42,7,24,2);
    if(van||wagon){r(outline,w,3,108-2*w,4);r(d,w,3,108-2*w,1);r('#f24e47',46,5,16,2)}
    if(i===2){r(outline,41,0,26,6);r('#ffc733',43,1,22,4);r('#ffea9e',48,2,12,2)}
    ctx.translate(0,y);
    r(d,8,32,92,23);r(l,12,28,84,2);
    r(outline,7,51,94,6);r(d,10,52,88,2);
    r(shadow,35,35,38,6);r(outline,43,41,22,10);r('#f5bc87',46,43,16,5);r('#774563',49,45,10,2);
    both(ctx,()=>{
      r(outline,0,20,11,7);r(d,1,21,8,4);r(b,1,20,9,2);
      r(l,7,30,4,17);r(b,9,44,27,3);
      if(van){
        r(outline,10,13,13,32);r('#bc1745',11,14,11,29);r('#ff4252',12,15,9,24);r('#fff795',13,17,7,9);r('#ffbd84',13,31,7,2);
        r(shadow,27,31,2,19);r('#231233',40,29,14,2);
      }else{
        r(outline,10,32,29,11);r('#fa2951',11,33,27,8);r('#ffc653',12,34,24,4);r('#ffe7b4',12,34,19,2);
        if(wagon){r(outline,11,23,7,9);r('#ff2852',12,24,5,10);r(gold,12,26,3,7)}
        if(i===5||i===2)for(let x=14;x<36;x+=7)r(shadow,x,33,2,8);
      }
      r(flame,12,53,11,2);r(outline,19,57,13,5);r('#8e7793',21,58,9,2);
      glow(ctx,19,36,14,'#ff212765');
    },108);
  });
}
function palm(variant) {
  const random=generator(730+variant);
  return surface(170,240,(ctx,r,p)=>{
    const core='#110a2b';
    const cx=85,cy=57;
    p('#301039',cx-2,cy,cx+5,cy,82,111,85,165,103,240,88,240,76,163,76,110);
    p(core,cx-3,cy,cx+3,cy,80,112,82,165,99,240,88,240,76,163,76,110);
    for(let j=0;j<13;j++){
      const t=j*.47+random()*.21;
      const endX=Math.cos(t)*(57+24*random()),endY=Math.sin(t)*54+12;
      const height=10+random()*26;
      const color=j%2?'#180c34':core;
      let bx=cx,by=cy;
      for(let i=1;i<=28;i++){
        const f=i/28,tx=Math.round(cx+endX*f),ty=Math.round(cy+endY*f-4*height*f*(1-f));
        const le=(.6+random()*.7)*(4+Math.sin(f*Math.PI)*17);
        p(color,bx,by-2,tx,ty-2,tx+1,ty+2,bx,by+2);
        if(i%2||random()>.25)p(color,bx-2,by+1,tx+2,ty-1,tx+Math.sign(endX)*le*.37,ty+le,tx,ty+le*.6);
        bx=tx;by=ty;
      }
    }
  });
}
function streetLamp(){
  return surface(114,180,(ctx,r,p)=>{
    p(outline,10,180,13,32,15,23,22,14,33,8,43,6,95,6,96,10,41,10,34,12,25,17,19,26,17,39,17,180);
    r('#79416e',16,35,1,145);r('#392353',11,79,2,101);r('#a93661',19,28,1,8);
    r('#ff994a',44,9,32,1);
    r(outline,68,4,35,9);r('#63153d',72,10,31,4);r('#ff652e',72,12,30,4);
    glow(ctx,87,14,28,'#ff511680');r('#ffe45c',74,13,26,3);r('#ffffbd',76,14,22,2);
  });
}
function sign(){
  return surface(65,72,(ctx,r,p)=>{
    r(outline,28,39,8,33);r('#583879',31,39,2,33);
    r(outline,2,3,61,40);r('#fe9154',4,5,57,36);r('#402052',6,7,53,32);
    for(const x of [8,32])p('#ffbb37',x,9,x+11,9,x+22,23,x+11,37,x,37,x+10,23);
  });
}
function token(){
  return surface(32,34,(ctx,r,p,c)=>{
    c('#480e3a',16,17,16);c('#f38124',16,17,15);c('#ffe538',15,16,14);c('#ffa619',15,16,11);c('#ffbd18',16,17,10);
    p('#ff8a26',16,8,23,8,18,16,22,16,12,26,14,19,10,19);
    p('#fff987',15,7,22,7,17,14,21,14,11,25,14,17,9,17);
    r('#fffdbc',7,5,6,3);r('#fffdbc',5,8,3,4);r('#fffacb',22,24,3,3);
  });
}
export const models=FLEET.map((v,i)=>player(v,i));
const customized=new Map();
export function ride(id,paint,plate){
  if(!paint&&plate==='SHIFT')return models[id];
  const key=[id,paint,plate].join('.');
  if(!customized.has(key)){
    if(customized.size>=36)customized.delete(customized.keys().next().value);
    const body=paint?{...FLEET[id],...PAINTS[paint]}:FLEET[id];
    customized.set(key,player(body,id,plate));
  }
  return customized.get(key);
}
export const traffic=trafficColors.map(civilian);
export const palms=[palm(0),palm(1)];
export const lamp=streetLamp();
export const bend=sign();
export const coin=token();
