(() => {
 'use strict';
 let ctx,bus,amb,ambFilter,gain,noiseBuf,phase=0,stepIdx=0;
 // 16-step cozy winter music-box & warm electric piano progression (C - G - Am - F).
 const bass=[130.81,130.81,196.00,196.00,196.00,196.00,246.94,196.00,220.00,220.00,164.81,220.00,174.61,174.61,196.00,130.81];
 const chime=[523.25,659.25,783.99,659.25,587.33,783.99,987.77,783.99,659.25,880.00,1046.50,880.00,698.46,880.00,783.99,659.25];
 function wake(){if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ctx=new A();bus=ctx.createGain();bus.connect(ctx.destination);settings();
   const length=ctx.sampleRate*2,buffer=ctx.createBuffer(1,length,ctx.sampleRate),v=buffer.getChannelData(0);let last=0;
   for(let i=0;i<length;i++){last=(last+.024*(Math.random()*2-1))/1.032;v[i]=last;}
   const nLen=Math.max(1,Math.floor(ctx.sampleRate*.5)),nb=ctx.createBuffer(1,nLen,ctx.sampleRate),nv=nb.getChannelData(0);
   for(let i=0;i<nLen;i++)nv[i]=Math.random()*2-1;
   noiseBuf=nb;
   amb=ctx.createBufferSource();amb.buffer=buffer;amb.loop=true;
   ambFilter=ctx.createBiquadFilter();ambFilter.type='lowpass';ambFilter.frequency.value=520;
   gain=ctx.createGain();gain.gain.value=0;amb.connect(ambFilter);ambFilter.connect(gain);gain.connect(bus);amb.start();}catch{return;}}
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function settings(){if(ctx&&bus){const p=RainSave.data.prefs;bus.gain.setTargetAtTime(p.mute?0:p.volume*.52,ctx.currentTime,.03);}}
 function noiseBurst(dur,freq,q=1.2,level=.09,type='bandpass',delay=0){
   if(!ctx||!noiseBuf||ctx.state!=='running'||RainSave.data.prefs.mute)return;
   const t=ctx.currentTime+delay,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
   s.buffer=noiseBuf;f.type=type;f.frequency.setValueAtTime(freq,t);f.Q.setValueAtTime(q,t);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
   s.connect(f);f.connect(g);g.connect(bus);s.start(t);s.stop(t+dur+.015);
   s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};
 }
 function tone(freq,dur,type='sine',level=.23,delay=0,end=0){
   if(!ctx||ctx.state!=='running'||RainSave.data.prefs.mute)return;
   const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+dur);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+.015);o.onended=()=>{o.disconnect();g.disconnect();};
 }
 function play(name){
   switch(name){
    case 'clear':case 'win':[294,370,440,587].forEach((f,i)=>tone(f,.27,'triangle',.24,i*.09));break;
    case 'celebrate':case 'treat':[392,493.88,587.33,783.99,987.77,1174.66].forEach((f,i)=>tone(f,.28,'triangle',.21,i*.07));break;
    case 'step':tone(440,.10,'sine',.14,0,660);tone(660,.14,'triangle',.16,.07,880);break;
    case 'switch':case 'click':tone(560,.095,'sine',.11,0,830);break;
    case 'order':tone(420,.09,'triangle',.13,0,540);break;
    case 'damage':case 'hurt':case 'fall':noiseBurst(.16,420,.9,.14,'lowpass');tone(130,.24,'sawtooth',.12,0,49);break;
    case 'brace':tone(340,.12,'triangle',.23,0,510);break;
    case 'jump':tone(200,.14,'sine',.18,0,400);break;
    case 'land':noiseBurst(.055,680,1.0,.055,'lowpass');tone(150,.08,'sine',.10,0,90);break;
    case 'grab':tone(290,.12,'triangle',.18,0,460);break;
    case 'chip':tone(523,.12,'sine',.17,0,784);tone(784,.15,'triangle',.15,.08);break;
    case 'depart':tone(185,.32,'triangle',.20,0,277);tone(277,.28,'sine',.14,.12,370);break;
    case 'launch':case 'relay':tone(225,.27,'triangle',.25,0,850);break;
    case 'airRelay':tone(523.25,.14,'triangle',.19,0,783.99);tone(783.99,.18,'sine',.18,.07,1046.5);break;
    case 'perfectBeat':tone(392,.18,'triangle',.22,0,587.33);tone(783.99,.22,'sine',.18,.04,1174.66);break;
    case 'bell':tone(1046.5,.24,'sine',.18,0,987.77);tone(1567.98,.26,'triangle',.12,.03);break;
    case 'ice':tone(920,.11,'triangle',.10,0,520);tone(1320,.09,'sine',.07,.02,740);break;
    case 'toss':noiseBurst(.08,1200,1.2,.055,'bandpass');tone(330,.12,'sine',.15,0,660);break;
    case 'banter':tone(480,.07,'sine',.07,0,640);break;
    case 'rescue':case 'revive':tone(330,.18);tone(660,.27,'sine',.23,.14);break;
    case 'gate':case 'lever':tone(294,.16);tone(440,.24,'triangle',.21,.10);break;
    case 'swipe':case 'attack':noiseBurst(.11,1450,1.4,.09,'bandpass');tone(240,.11,'triangle',.18,0,95);break;
    case 'slide':noiseBurst(.14,2400,1.1,.075,'highpass');tone(560,.13,'sine',.09,0,220);break;
    case 'pulse':case 'wave':tone(160,.20,'sine',.24,0,52);tone(320,.24,'triangle',.11,.015,640);break;
    case 'hit':noiseBurst(.065,1900,1.8,.12,'bandpass');tone(220,.11,'triangle',.22,0,58);break;
    case 'bossWarn':tone(145,.24,'sawtooth',.16,0,115);tone(220,.26,'triangle',.12,.14,165);break;
    case 'bossHit':noiseBurst(.12,920,1.1,.18,'lowpass');tone(190,.18,'square',.13,0,72);tone(520,.16,'triangle',.14,.04,780);break;
    case 'bossBreak':noiseBurst(.16,2200,1.6,.15,'bandpass');[392,523.25,659.25,987.77].forEach((f,i)=>tone(f,.18,'triangle',.16,i*.04));break;
    case 'bossDefeat':[261.63,329.63,392,523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.34,'triangle',.2,i*.07));break;
    case 'checkpoint':tone(523.25,.14,'sine',.17,0,659.25);tone(783.99,.24,'triangle',.18,.08,1046.5);break;
    default:tone(370,.09,'sine',.10);
   }
 }
 function tick(dt,active){if(!ctx||!gain)return;const target=active?.075:0;if(Math.abs(gain.gain.value-target)>.006)gain.gain.setTargetAtTime(target,ctx.currentTime,.14);
   if(!active)return;phase+=dt;if(phase>=1.05){phase-=1.05;const i=stepIdx++%16;const f=bass[i],c=chime[i];tone(f,.78,'sine',.058);tone(c,.42,'triangle',i%2?.024:.034,.22);if(i%4===0)tone(c*2,.26,'sine',.012,.22);}
 }
 window.RainSound={wake,play,tick,settings};
})();
