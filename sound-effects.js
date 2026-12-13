// Reliable gesture-activated Web Audio effects for TikTok Moto Awards.
(function(){
 "use strict";
 function boot(){
  if(window.__tmaSoundReady)return;
  window.__tmaSoundReady=true;
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  let ctx=null,master=null,enabled=false;
  try{enabled=localStorage.getItem("tma-sound-enabled")==="true";}catch(e){}
  function getContext(){
   if(!AudioCtx)throw new Error("Этот браузер не поддерживает Web Audio");
   if(!ctx){
    ctx=new AudioCtx();
    master=ctx.createGain();
    master.gain.value=.85;
    master.connect(ctx.destination);
   }
   return ctx;
  }
  function resume(){
   const c=getContext();
   if(c.state==="suspended")return c.resume();
   return Promise.resolve();
  }
  function tone(freq,end,duration,volume,type,delay){
   const c=getContext(),t=c.currentTime+(delay||0);
   const osc=c.createOscillator(),gain=c.createGain();
   osc.type=type||"sine";
   osc.frequency.setValueAtTime(freq,t);
   if(end)osc.frequency.exponentialRampToValueAtTime(Math.max(1,end),t+duration);
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.linearRampToValueAtTime(volume,t+.025);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   osc.connect(gain);gain.connect(master);
   osc.start(t);osc.stop(t+duration+.04);
  }
  function noise(duration,volume,delay){
   const c=getContext(),n=Math.ceil(c.sampleRate*duration);
   const buffer=c.createBuffer(1,n,c.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);
   const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),t=c.currentTime+(delay||0);
   src.buffer=buffer;filter.type="lowpass";filter.frequency.value=1100;
   gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   src.connect(filter);filter.connect(gain);gain.connect(master);src.start(t);src.stop(t+duration);
  }
  const sounds={
   test(){tone(880,880,.22,.85,"sine");tone(1175,1175,.3,.75,"sine",.2);tone(1568,1568,.38,.7,"sine",.42);},
   click(){tone(720,980,.12,.65,"square");},
   select(){tone(540,810,.18,.7,"triangle");tone(810,1080,.2,.55,"sine",.1);},
   vote(){tone(440,660,.22,.7,"triangle");tone(660,990,.26,.7,"triangle",.16);tone(990,1320,.35,.65,"sine",.34);},
   prize(){tone(523,784,.28,.7,"sine");tone(784,1175,.32,.7,"sine",.18);tone(1175,1568,.45,.65,"sine",.38);},
   squish(){tone(115,48,.48,.95,"sawtooth");tone(72,38,.44,.9,"square",.07);tone(155,65,.32,.7,"triangle",.28);noise(.4,.42,.02);}
  };
  function play(name){
   if(!enabled)return;
   try{
    const c=getContext();
    const ready=c.state==="running"?Promise.resolve():resume();
    ready.then(()=>{if(enabled)(sounds[name]||sounds.click)();}).catch(err=>showError(err));
   }catch(err){showError(err);}
  }
  function showError(err){
   console.error("TMA audio:",err);
   button.textContent="⚠️ ЗВУК НЕДОСТУПЕН";
   button.title=String(err&&err.message||err);
  }
  const button=document.createElement("button");
  button.type="button";button.id="soundToggle";button.className="sound-toggle";
  button.style.cssText="position:fixed;top:16px;right:16px;z-index:2147483647;border:3px solid #fff;border-radius:999px;padding:15px 21px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 6px 26px #000b;cursor:pointer;display:block;visibility:visible;opacity:1";
  function paint(){
   button.textContent=enabled?"🔊 ЗВУК ВКЛЮЧЁН":"🔇 ВКЛЮЧИТЬ ЗВУК";
   button.setAttribute("aria-label",enabled?"Выключить звуковые эффекты":"Включить звуковые эффекты");
  }
  paint();
  function activate(){
   enabled=true;
   try{localStorage.setItem("tma-sound-enabled","true");}catch(e){}
   paint();
   try{resume().then(()=>{if(enabled)sounds.test();}).catch(showError);}catch(err){showError(err);}
  }
  document.body.appendChild(button);
  // Start/resume the audio context directly during the trusted pointer gesture.
  button.addEventListener("pointerdown",()=>{try{resume().catch(showError);}catch(err){showError(err);}},true);
  button.addEventListener("click",()=>{
   if(enabled){
    enabled=false;
    try{localStorage.setItem("tma-sound-enabled","false");}catch(e){}
    paint();
   }else activate();
  });
  function handleTarget(target){
   const t=target&&target.closest?target.closest("#motoSquishTab,.candidate-card,.nomination-row,.prize-card,button,[role=button]"):null;
   if(!t||t.id==="soundToggle"||t.closest("#soundToggle"))return;
   if(t.closest("#motoSquishTab"))return play("squish");
   if(t.closest(".candidate-card")||t.closest(".nomination-row"))return play("select");
   if(t.closest(".prize-card"))return play("prize");
   play("click");
  }
  document.addEventListener("pointerdown",e=>handleTarget(e.target),true);
  document.addEventListener("keydown",e=>{
   if(e.key==="Enter"||e.key===" "){
    const t=e.target;
    if(t&&t.id==="motoSquishTab")play("squish");
    else if(t&&t.closest&&t.closest("button,[role=button]"))handleTarget(t);
   }
  },true);
  document.addEventListener("submit",e=>{
   if(/vote/i.test((e.target.id||"")+" "+(e.target.className||"")))play("vote");
  },true);
  window.TMASounds={play,enable:activate,disable(){enabled=false;try{localStorage.setItem("tma-sound-enabled","false");}catch(e){}paint();}};
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();