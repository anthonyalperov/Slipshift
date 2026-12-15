import {surface} from './sprites.js';
import {generator} from './race.js';
const pick=generator(738);
const ink='#100f2e';
function pine(i){
  return surface(110,217,(c,r,p)=>{
    r('#080e25',49,140,12,77);r('#4277a3',58,162,2,55);
    for(let a=0;a<8;a++){
      const y=180-a*20,w=(8-a)*6+4;
      const dark=a%2?'#071a3e':'#0c2855';
      p(dark,55,y-54,55+w,y,54+w*.77,y-3,52+w*.56,y+6,55,y-1,54-w*.53,y+5,54-w*.69,y-3,55-w,y+1);
      p('#104672',55,y-53,55-w,y,47-w*.34,y-6,48,y-4);
      for(let j=0;j<2;j++){
        c.save();if(j){c.scale(-1,1);c.translate(-110,0)}
        const ht=a*1.4+5;
        p(j?'#198098':'#3679b4',55,y-51,55+w,y,55+w*.68,y-6,55+w*.47,y-3,55,y-12);
        p(j?'#67c3df':'#c3ecff',55,y-50,55+w,y,55+w*.69,y-ht,55+w*.56,y-7,55+w*.36,y-ht-7,55,y-14);
        for(let b=0;b<8;b++)r('#7abedf',55+pick()*w*.77,y-7-pick()*15,1+pick()*5,1);
        c.restore()
      }
    }
    if(i)for(let z=0;z<17;z++)r(z%2?'#ffe486':'#74faff',55+(pick()-.5)*52,75+pick()*95,2,2);
  });
}
function cactus(variant){
  return surface(108,172,(c,r,p)=>{
    const shade='#261437',mid='#5b2644',edge='#ff9251';
    const spire=(x,y,w,h)=>{
      r(shade,x,y+5,w,h-5);r(mid,x+4,y,w-7,5);
      r(mid,x+2,y+5,Math.floor(w*.34),h-6);
      r(edge,x,y+6,2,h-13);r('#ffbc62',x+4,y,w-8,2);
      for(let i=0;i<18;i++)r('#952d39',x+pick()*w,y+5+pick()*(h-8),1,2);
    };
    spire(40,variant?26:1,24,170-(variant?26:1));
    spire(8,variant?50:37,17,55);spire(80,variant?74:31,16,54);
    for(const [x,y] of [[8,variant?98:85],[63,variant?122:79]]){
      p(shade,x,y-9,x+33,y-9,x+33,y+20,x+13,y+17,x+4,y+10);r(mid,x+5,y-8,27,5);
    }
    r('#f9623c',22,variant?89:76,17,2);r('#ff8a3f',64,variant?113:70,19,2);
    p('#321238',3,171,12,159,24,156,33,164,46,155,82,155,106,171);
    r('#ca4d3e',49,155,26,2);
  });
}
function rock(){
  return surface(134,180,(c,r,p)=>{
    p('#2a1135',2,180,4,131,18,122,21,39,34,36,38,12,49,10,53,3,104,3,110,34,119,44,117,103,130,124,134,180);
    p('#752441',3,179,18,120,22,45,39,35,40,15,58,4,47,105,29,121,25,158);
    p('#cf3d3a',34,41,42,21,55,5,39,78,35,130,25,154);
    r('#ff9552',52,4,50,3);r('#ffe691',52,4,10,2);r('#b0353c',73,7,28,12);
    for(let i=0;i<55;i++){
      r(i%3?'#a0384b':'#e25840',36+pick()*63,20+pick()*127,2+pick()*17,1+pick()*2);
    }
    for(let x=53;x<=100;x+=12)r('#561b3d',x,18,3,50+pick()*80);
    p('#461842',0,179,18,170,30,143,55,132,76,151,128,157,134,180);
  });
}
function tower(i){
  return surface(82,225,(c,r,p)=>{
    const glow=i?'#ff2a91':'#17e0ff';
    r(ink,14,32,58,192);r(ink,22,12,30,30);r(ink,27,0,2,20);r(glow,27,1,3,3);
    r('#291d5c',40,32,32,192);r('#362958',25,16,25,19);
    r(glow,14,33,3,175);r(glow,18,29,30,2);r('#453689',14,36,55,2);
    for(let y=40;y<222;y+=7){
      for(let x=20;x<70;x+=6){
        if(pick()>.53)r(pick()<.5?glow:'#7251b0',x,y,3,3)
      }
    }
    r(ink,26,56,41,100);r(glow,27,57,39,98);r('#190d41',30,60,33,92);
    for(let j=0;j<3;j++){
      let y=68+j*28;
      p(glow,34,y+13,46,y,59,y+13,59,y+22,46,y+10,34,y+22);
      r('white',44,y+2,3,3);
    }
    r(glow,69,99,3,122);
  });
}
function marker(scene){
  return surface(50,120,(c,r,p)=>{
    const col=['','#ff8841','#67eeff','#ff47bc'][scene];
    r(ink,16,12,10,108);r('#393a5e',21,4,5,96);
    r(ink,11,0,19,55);r(col,14,4,13,49);r('#ffedf5',17,6,5,43);r(col,14,88,13,5);
  });
}
function item(kind){
  return surface(54,54,(c,r,p)=>{
    const blue=kind==='shield';
    const col=blue?'#33eeff':'#ff389b',light=blue?'#c6fdff':'#ffc9ff';
    for(const [radius,color] of [[26,ink],[24,col],[21,light],[19,blue?'#075bb6':'#89258e']]){
      const a=27-radius,b=27+radius;
      p(color,a,27-radius*.51,27-radius*.5,a,27+radius*.5,a,b,27-radius*.5,b,27+radius*.5,27+radius*.5,b,27-radius*.5,b,a,27+radius*.5);
    }
    if(blue){
      p('white',27,11,41,16,39,31,34,38,27,43,20,38,15,31,13,16);
      p('#43fbff',27,16,36,19,35,29,32,34,27,38);
      p('#0e90c5',27,16,18,19,19,29,22,34,27,38);
    }else{
      r('#fffdf8',14,14,9,7);r('#fffdf8',31,14,9,7);
      p('#ff6586',14,23,23,23,23,32,31,32,31,23,40,23,40,34,33,40,21,40,14,34);
      r('white',15,23,2,9);r('#ffe5cb',20,34,12,2)
    }
    r('white',8,10,8,3);r('#fff',11,7,2,8);
  });
}
function gantry(){
  return surface(440,121,(c,r,p)=>{
    for(let x of [0,428]){
      r(ink,x,12,12,109);r('#544584',x+3,36,5,85);r('#75dbff',x+1,41,2,73);
    }
    r(ink,0,0,440,36);r('#a282e5',1,2,437,3);
    for(let i=0;i<47;i++){
      for(let j=0;j<3;j++){
        if((i+j)%2)r('#f7fdff',9+i*9,6+j*9,9,9);
      }
    }
    r('#200f4a',141,0,158,38);r('#ff2b87',144,34,152,3);
    c.font='italic 900 29px sans-serif';c.textAlign='center';c.fillStyle='#ffe45e';c.fillText('FINISH',220,28);
  });
}
export const skylineAssets=[null,[cactus(0),cactus(1),rock()],[pine(0),pine(1)],[tower(0),tower(1)]];
export const posts=[null,marker(1),marker(2),marker(3)];
export const pickups={shield:item('shield'),magnet:item('magnet')};
export const finishLine=gantry();
