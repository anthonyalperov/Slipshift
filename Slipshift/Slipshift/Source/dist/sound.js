// All sound is generated in the browser. The sequencer schedules a small
// lookahead so audio timing stays independent of the road's frame rate.
export class Tape {
  constructor(enabled){
    this.on=enabled;this.ctx=null;this.driving=false;
  }
  unlock(){
    if(!this.on)return;
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    try{
      const c=this.ctx=new Context();
      const main=this.out=c.createGain();main.gain.value=.34;
      const compressor=c.createDynamicsCompressor();
      main.connect(compressor);compressor.connect(c.destination);
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const d=this.noise.getChannelData(0);
      for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      this.motor=c.createOscillator();this.motor.type='sawtooth';this.motor.frequency.value=48;
      const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=165;
      this.rpm=c.createGain();this.rpm.gain.value=0;
      this.motor.connect(lp);lp.connect(this.rpm);this.rpm.connect(main);this.motor.start();
      this.ctx.resume().catch(()=>{});
    }catch{this.ctx=null}
  }
  set(state){
    this.on=state;
    if(state)this.unlock();
    if(!this.ctx)return;
    this.out.gain.setTargetAtTime(state?.34:0,this.ctx.currentTime,.016);
    if(state)this.fx('pick');
    if(state&&this.driving)this.next=this.ctx.currentTime+.05;
  }
  note(f,dur,amp,type='triangle',delay=0,end=0){
    const c=this.ctx;if(!this.on||!c)return;
    const time=c.currentTime+delay,osc=c.createOscillator(),env=c.createGain();
    osc.type=type;osc.frequency.setValueAtTime(f,time);
    if(end)osc.frequency.exponentialRampToValueAtTime(end,time+dur*.96);
    env.gain.setValueAtTime(.0001,time);
    env.gain.linearRampToValueAtTime(amp,time+Math.min(.015,dur*.12));
    env.gain.exponentialRampToValueAtTime(.0001,time+dur);
    osc.connect(env);env.connect(this.out);osc.start(time);osc.stop(time+dur+.01);
  }
  air(dur,amp,f=650,delay=0,sweep=0){
    const c=this.ctx;if(!this.on||!c)return;
    const time=c.currentTime+delay,n=c.createBufferSource(),env=c.createGain(),bp=c.createBiquadFilter();
    n.buffer=this.noise;bp.type='bandpass';bp.frequency.setValueAtTime(f,time);bp.Q.value=.72;
    if(sweep)bp.frequency.exponentialRampToValueAtTime(sweep,time+dur);
    env.gain.setValueAtTime(.0001,time);env.gain.linearRampToValueAtTime(amp,time+dur*.14);env.gain.exponentialRampToValueAtTime(.0001,time+dur);
    n.connect(bp);bp.connect(env);env.connect(this.out);n.start(time);n.stop(time+dur+.01);
  }
  fx(id){
    if(!this.on||!this.ctx)return;
    switch(id){
      case 'zone':[440,660,880].forEach((f,i)=>this.note(f,.25,.18,'triangle',.068*i));break;
      case 'champion':
        [330,494,659,740,988,880,988,1318].forEach((f,i)=>{
          this.note(f,i===7?1.2:.41,.23,'triangle',i*.098);
          this.note(f/2,.58,.15,'sine',i*.098);
        });break;
      case 'jump':this.note(190,.49,.24,'triangle',0,1140);this.air(.31,.12,620,0,2600);break;
      case 'land':this.note(129,.22,.42,'sine',0,36);this.air(.14,.16,380);break;
      case 'guard':this.air(.5,.32,1970,0,95);this.note(750,.4,.15,'triangle',0,70);break;
      case 'shield':case 'spare':[440,659,880].forEach((f,i)=>this.note(f,.29,.21,'sine',i*.05));break;
      case 'magnet':[988,740,988,1318].forEach((f,i)=>this.note(f,.18,.13,'triangle',i*.052));break;
      case 'pick':this.note(554,.13,.22,'sine',0,880);break;
      case 'buy':case 'finish':[330,440,554,659,880,1108].forEach((x,i)=>this.note(x,.36,.23,'triangle',.073*i));break;
      case 'steer':this.air(.17,.12,1000,0,340);break;
      case 'pass':this.air(.24,.17,580,0,160);break;
      case 'near':this.air(.29,.27,1500,0,180);this.note(830,.23,.18,'triangle',.015,1108);this.note(1108,.23,.13,'sine',.09);break;
      case 'coin':this.note(988,.11,.21,'sine');this.note(1318,.22,.16,'triangle',.048);break;
      case 'boost':this.note(88,.7,.24,'sawtooth',0,704);this.air(.84,.27,340,0,3400);this.note(220,.72,.23,'sine',0,990);break;
      case 'cool':this.air(.3,.16,1650,0,200);break;
      case 'crash':this.air(.66,.65,3100,0,210);this.note(174,.57,.75,'triangle',0,32);this.note(112,.69,.22,'sawtooth',.02,29);break;
      case 'smash':this.air(.38,.43,2000,0,180);this.note(155,.33,.49,'triangle',0,26);break;
    }
  }
  play(reset=false,scene=this.scene||0){
    this.scene=scene;
    this.driving=true;
    if(reset||this.beat===undefined)this.beat=0;
    if(!this.ctx)return;
    this.next=this.ctx.currentTime+.045;
  }
  stop(){
    this.driving=false;
    if(this.ctx)this.rpm.gain.setTargetAtTime(0,this.ctx.currentTime,.02);
  }
  update(race){
    const c=this.ctx;if(!c||!this.on||!this.driving)return;
    this.motor.frequency.setTargetAtTime(35+race.speed*.9+Math.sin(race.distance*.1)*2,c.currentTime,.062);
    this.rpm.gain.setTargetAtTime(.08+race.rush*.04,c.currentTime,.072);
    if(this.next<c.currentTime-.02)this.next=c.currentTime;
    const tick=60/[117,126,109,133][this.scene||0]/4;
    while(this.next<c.currentTime+.135){
      const i=this.beat%128,j=i%16;
      const n=[[42,38,45,40],[45,41,43,40],[40,36,43,38],[38,34,41,36]][this.scene||0][Math.floor(i/32)];
      const chord=i<32?[0,3,7,10]:[0,4,7,11];
      const freq=x=>440*2**((x-69)/12),delay=Math.max(0,this.next-c.currentTime);
      if(j%4===0)this.note(134,.24,.58,'sine',delay,37);
      if(j%8===4){this.air(.19,.18,2100,delay);this.note(180,.15,.1,'triangle',delay,120)}
      if(j%4===2)this.air(.09,.095,7700,delay);
      if(j%2===0)this.note(freq(n-12+(j===10||j===14?12:0)),.26,.31,'triangle',delay);
      if([0,6,12].includes(j)){
        for(const v of chord)this.note(freq(n+12+v),.67,.047,'triangle',delay);
      }
      if(j%2===1){
        const v=[0,2,3,2,1,2,3,2][j>>1];
        const f=freq(n+(i>63?24:12)+chord[v]);
        this.note(f,.23,.092,'triangle',delay);this.note(f,.24,.029,'sine',delay+tick*3);
      }
      this.next+=tick;this.beat++;
    }
  }
}
