(() => {
'use strict';
const voices = [
  [139,43,.12,1400,.36], [210,56,.13,2650,.46], [680,65,.13,4100,.45],
  [910,210,.13,6300,.24], [108,30,.35,940,.66], [350,82,.17,4800,.57],
  [510,180,.24,2800,.33], [190,54,.19,720,.36], [112,28,.33,1300,.51],
  [486,57,.24,1620,.46], [294,45,.27,3200,.59], [245,70,.15,1980,.43]
];
const soundtrack = {
  battle:'impact-sector.mp3',
  boss:'core-breach.mp3'
};
function make(volume) {
  let ctx, master, fx, noise, tracks, playing, suspended=false;
  let lastHit=-1,lastKill=-1,lastBlast=-1,lastRubble=-1;
  const getLevel=()=>(+volume.value/100)**1.4;
  function unlock(){
    if(!ctx){
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Audio)return;
      try{ctx=new Audio();}catch{return;}
      master=ctx.createGain();fx=ctx.createGain();
      const compressor=ctx.createDynamicsCompressor();
      compressor.threshold.value=-15;compressor.ratio.value=4;
      master.gain.value=getLevel();fx.gain.value=.62;
      fx.connect(master);master.connect(compressor);compressor.connect(ctx.destination);
      noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*.90),ctx.sampleRate);
      const data=noise.getChannelData(0);
      let low=0;
      for(let i=0;i<data.length;i++){
        const x=Math.random()*2-1;low=low*.86+x*.14;
        data[i]=x*.72+low*.44;
      }
      tracks=Object.fromEntries(Object.entries(soundtrack).map(([scene,url])=>{
        const track=new globalThis.Audio();
        track.loop=true;
        track.preload='auto';
        track.volume=0;
        track.src=url;
        return [scene,track];
      }));
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    if(playing?.paused && !suspended && !document.hidden)play(playing);
  }
  function play(track){track.play().catch(()=>{});}
  function setVolume(){if(ctx)master.gain.setTargetAtTime(getLevel(),ctx.currentTime,.055);}
  function gain(when,length,level,attack=.021){
    const g=ctx.createGain();
    g.gain.setValueAtTime(.0001,when);
    g.gain.exponentialRampToValueAtTime(level,when+Math.min(attack,length*.18));
    g.gain.exponentialRampToValueAtTime(.0001,when+length);
    g.connect(fx);return g;
  }
  function tone(when,f,end,length,v,type='sine'){
    const o=ctx.createOscillator();o.type=type;
    o.frequency.setValueAtTime(f,when);
    o.frequency.exponentialRampToValueAtTime(Math.max(16,end),when+length);
    o.connect(gain(when,length,v));o.start(when);o.stop(when+length+.01);
  }
  function burst(when,length,cut,end,v,type='lowpass',attack=.021){
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    src.buffer=noise;filter.type=type;filter.Q.value=type==='bandpass'?2.4:.75;
    filter.frequency.setValueAtTime(cut,when);
    filter.frequency.exponentialRampToValueAtTime(end,when+length);
    src.connect(filter);filter.connect(gain(when,length,v,attack));
    src.start(when,Math.random()*.25);src.stop(when+length+.01);
  }
  function shot(id,t){
    const [f,end,len,cut,power]=voices[id];
    const variation=.92+Math.random()*.16;
    const mechanical=id<2||id===5;
    // The sharp muzzle crack precedes the pressure tail and cycling mechanism.
    burst(t,.016+(id===1?.011:0),6800*variation,1580,mechanical?.49:.29,'highpass',.0007);
    burst(t,.062+len*.39,390*variation,70,power*.84,'lowpass',.0015);
    burst(t+.002,len*.86,cut*variation,Math.max(180,cut*.17),power*.62,'bandpass',.002);
    burst(t+.026,.14+len*.65,970*variation,175,power*.24,'lowpass',.006);
    if(mechanical){
      burst(t+.026,.031,3500*variation,1800,.115,'bandpass',.001);
      if(id!==1)burst(t+.052,.022,4600,2400,.08,'bandpass',.001);
    }else{
      tone(t+.007,f*variation,end,len,power*.26,id===2||id===8?'sawtooth':'triangle');
      tone(t+.018,f*1.9*variation,end*1.7,len*.52,power*.058,'sine');
    }
  }
  function event(e){
    if(!ctx||ctx.state!=='running')return;
    const t=ctx.currentTime;
    if(e.type==='shot'){
      shot(e.id,t);
    }else if(e.type==='collapse'&&t-lastRubble>.095){
      lastRubble=t;
      burst(t,.40,980,86,e.heavy?.58:.37,'lowpass',.004);
      if(e.heavy)tone(t,93,24,.41,.35,'triangle');
      for(let i=0;i<4;i++)burst(t+i*.050,.075,1800+Math.random()*1800,420,.19,'bandpass',.002);
    }else if(e.type==='structure-hit'&&t-lastHit>.058){
      lastHit=t;
      burst(t,.073,3150,750,.22,'bandpass',.0015);
      tone(t,365,148,.06,.048,'triangle');
    }else if(e.type==='blast'&&t-lastBlast>.078){
      lastBlast=t;tone(t,117,23,.42,e.heavy?.44:.24,'triangle');
      burst(t,.43,3000,185,.43,'lowpass');burst(t+.035,.29,830,290,.17,'bandpass');
    }else if(e.type==='hit'&&t-lastHit>.058){
      lastHit=t;tone(t,185,61,.075,.12,'triangle');burst(t,.075,1750,615,.11,'bandpass');
    }else if(e.type==='kill'&&t-lastKill>.085){
      lastKill=t;
      const f=155+(e.typeId??0)*15;
      tone(t,f,51,e.heavy?.32:.17,e.heavy?.25:.14,'triangle');
      burst(t,.19,f*5,210,e.heavy?.46:.24,'bandpass');
      tone(t+.027,f*.69,38,.14,.10,'sine');
    }else if(e.type==='edge-warning'){
      tone(t,235,338,.14,.12,'triangle');tone(t+.17,285,420,.17,.10,'sine');
    }else if(e.type==='alpha-signal'){
      tone(t,185,305,.21,.12,'triangle');tone(t+.08,277,491,.25,.09,'sine');
    }else if(e.type==='boss-phase'){
      tone(t,82,165,.42,.32,'triangle');tone(t+.09,171,68,.49,.18,'sine');
      burst(t,.48,1300,360,.21,'bandpass');
    }else if(e.type==='mutation'){
      tone(t,75,321,.34,.17,'sawtooth');tone(t+.03,138,665,.36,.09,'triangle');
      burst(t,.38,400,3600,.16,'bandpass');
    }else if(e.type==='pickup'||e.type==='shield'||e.type==='warp'){
      const base=e.kind==='essence'?267:e.kind==='kit'?490:e.kind==='heart'?595:e.kind==='gun'?320:390+(e.id||0)*37;
      tone(t,base,base*1.36,.17,.15,'sine');
      tone(t+.045,base*1.5,base*2.1,.23,.09,'triangle');
      if(e.kind==='essence'||e.kind==='heart'||e.type==='warp')tone(t+.12,base*2,base*2.66,.31,.11,'sine');
    }else if(e.type==='arc')tone(t,715,94,.09,.039,'triangle');
    else if(e.type==='attack'){tone(t,e.heavy?103:157,35,.25,.11,'triangle');burst(t,.16,1060,220,.095);}
    else if(e.type==='hurt'){
      const heavy=e.amount>=4;
      tone(t,heavy?145:183,37,.25,heavy?.46:.36,'triangle');
      burst(t,.088,2800,240,heavy?.44:.34,'lowpass',.001);
      if(e.source==='monster'){
        burst(t+.008,.11,1200,420,.25,'bandpass',.002);
        tone(t+.042,280,112,.16,.18,'triangle');
      }
    }
    else if(e.type==='reload'){burst(t,.12,4500,880,.13,'bandpass');tone(t+.06,185,421,.06,.075,'triangle');}
    else if(e.type==='win'||e.type==='dead'){
      const notes=e.type==='win'?[165,247,329,493,659]:[171,129,85];
      notes.forEach((n,i)=>tone(t+i*.14,n,n,.59,.17,'triangle'));
    }
  }
  function tick(s,mode,dt=0){
    if(!tracks)return;
    if(mode==='paused'||(mode==='playing'&&document.hidden)){
      if(playing&&!playing.paused)playing.pause();
      suspended=true;
      return;
    }
    const boss=s?.final?.hp>0;
    const next=mode==='playing' ? tracks[boss?'boss':'battle'] : undefined;
    if(next!==playing){
      if(playing){
        playing.pause();
        playing.currentTime=0;
      }
      playing=next;
      if(playing){
        playing.volume=0;
        play(playing);
      }
    }else if(suspended&&playing){
      play(playing);
    }
    suspended=false;
    if(playing){
      const mix=boss?.38:s.enemies.length>18?.32:.28;
      const target=getLevel()*mix;
      const volume=playing.volume+(target-playing.volume)*Math.min(1,dt*8);
      if(Math.abs(volume-playing.volume)>.0001)playing.volume=volume;
    }
  }
  return {unlock,setVolume,event,tick};
}
globalThis.PlanetSound={make};
})();
