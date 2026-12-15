import {postcard} from './world.js';
import {COURSES,clock,METALS,medal} from './tour.js';

const logo=new Image();
logo.src='art/logo.svg';
export function cardLabel(r){
  if(r.crown)return (r.victory?'Tour champion':'Crown Run')+'  /  '+(r.result==='finish'?clock(r.time):Math.floor(r.distance)+' m');
  const track=COURSES[r.scene].name;
  if(r.tour){
    const note=r.result==='finish'?METALS[medal(r.scene,r.time)]+'  /  '+clock(r.time):Math.floor(r.distance)+' m';
    return track+'  /  '+note;
  }
  return (r.daily?'Daily':'Endless')+'  /  '+track;
}
export async function scorecard(r,profile){
  const canvas=document.createElement('canvas');
  await Promise.all([postcard(canvas,r.zone,profile),logo.decode(),document.fonts.load('35px Racer')]);
  const c=canvas.getContext('2d'),wash=c.createLinearGradient(0,0,0,1080);
  for(const [at,color] of [[0,'#08032ed0'],[.25,'#14073791'],[.375,'#14073700'],[.78,'#0d063300'],[1,'#0d0633fa']])wash.addColorStop(at,color);
  c.fillStyle=wash;c.fillRect(0,0,1080,1080);
  c.imageSmoothingEnabled=true;c.drawImage(logo,141,40,798,141);
  c.textAlign='center';c.shadowColor='#140632';c.shadowOffsetY=6;
  c.fillStyle='white';c.font='34px Racer';c.fillText(cardLabel(r).toUpperCase(),540,236,950);
  c.fillStyle='#ffe050';c.font='108px Racer';c.fillText(r.score.toLocaleString('en-US'),540,354,950);
  const feats=[r.misses+(r.misses===1?' NEAR MISS':' NEAR MISSES'),r.jumps+(r.jumps===1?' JUMP':' JUMPS'),r.boosts+(r.boosts===1?' BOOST':' BOOSTS')];
  c.fillStyle='white';c.font='33px Racer';c.fillText(feats.join('  /  '),540,952,952);
  c.fillStyle='#9af8ff';c.font='32px Racer';c.fillText('CAN YOU BEAT IT?',540,1024);
  return canvas;
}
