// Gesture-started Web Audio engine. All effects are synthesized live (no remote files).
(function(){
 function boot(){
  if(window.__tmaSoundReady)return;window.__tmaSoundReady=true;
  let enabled=true;try{enabled=localStorage.getItem("tma-sound-enabled")!=="false";}catch(e){}
  let ctx=null,master=null;
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  function getContext(){
   if(!AudioCtx)throw new Error("Web Audio API is not supported in this browser");
   if(!ctx){ctx=new AudioCtx();master=ctx.createGain();master.gain.value=1;master.connect(ctx.destination);}
   if(ctx.state==="suspended")ctx.resume().catch(err=>console.warn("Audio resume failed",err));
   return ctx;
  }
  function tone(freq,end,duration,volume,type,delay){
   const c=getContext(),start=c.currentTime+(delay||0),osc=c.createOscillator(),gain=c.createGain();
   osc.type=type||"sawtooth";osc.frequency.setValueAtTime(freq,start);
   if(end)osc.frequency.exponentialRampToValueAtTime(Math.max(1,end),start+duration);
   gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.001,volume),start+.018);
   gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
   osc.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+duration+.03);
  }
  function noise(duration,volume,delay){
   const c=getContext(),length=Math.ceil(c.sampleRate*duration),buffer=c.createBuffer(1,length,c.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/length,1.8);
   const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),start=c.currentTime+(delay||0);
   src.buffer=buffer;filter.type="lowpass";filter.frequency.value=950;gain.gain.setValueAtTime(volume,start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
   src.connect(filter);filter.connect(gain);gain.connect(master);src.start(start);src.stop(start+duration);
  }
  const sounds={
   click(){tone(680,920,.11,.45,"square");},
   select(){tone(520,780,.17,.55,"triangle");tone(780,1040,.16,.35,"sine",.1);},
   vote(){tone(440,660,.2,.6,"triangle");tone(660,990,.26,.55,"triangle",.16);tone(990,1320,.32,.5,"sine",.34);},
   prize(){tone(392,523,.28,.55,"sine");tone(523,784,.35,.55,"sine",.18);tone(784,1175,.48,.5,"sine",.38);},
   squish(){tone(105,48,.42,.9,"sawtooth");tone(68,38,.38,.8,"square",.08);tone(150,75,.25,.55,"triangle",.3);noise(.34,.28,.02);}
  };
  function play(name){
   if(!enabled)return;
   try{(sounds[name]||sounds.click)();}catch(e){console.error("TMA sound playback failed",e);status("Ошибка звука: "+e.message);}
  }
  const button=document.createElement("button");button.type="button";button.id="soundToggle";button.className="sound-toggle";
  button.style.cssText="position:fixed;top:16px;right:16px;z-index:2147483647;border:3px solid #fff;border-radius:999px;padding:15px 21px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 6px 26px #000b;cursor:pointer;display:block;visibility:visible;opacity:1";
  function paint(){button.textContent=enabled?"🔊 ЗВУК ВКЛЮЧЁН":"🔇 ЗВУК ВЫКЛЮЧЕН";button.setAttribute("aria-label",enabled?"Выключить звуковые эффекты":"Включить звуковые эффекты");}
  function status(message){button.title=message;console.info(message);}
  paint();document.body.appendChild(button);
  button.addEventListener("pointerdown",()=>{try{getContext();}catch(e){status(e.message);}},true);
  button.addEventListener("click",()=>{enabled=!enabled;try{localStorage.setItem("tma-sound-enabled",String(enabled));}catch(e){}paint();if(enabled){play("prize");status("Звук включён. Нажми на мотоцикл для проверки.");}});
  document.addEventListener("pointerdown",e=>{
   const t=e.target&&e.target.closest?e.target.closest("#motoSquishTab,.candidate-card,.nomination-row,.prize-card,button,[role=button]"):null;
   if(!t||t.id==="soundToggle"||t.closest("#soundToggle"))return;
   if(t.closest("#motoSquishTab"))return play("squish");
   if(t.closest(".candidate-card")||t.closest(".nomination-row"))return play("select");
   if(t.closest(".prize-card"))return play("prize");
   play("click");
  },true);
  document.addEventListener("submit",e=>{if(/vote/i.test((e.target.id||"")+" "+(e.target.className||"")))play("vote");},true);
  window.TMASounds={play,enable(){enabled=true;paint();play("prize");},disable(){enabled=false;paint();}};
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();