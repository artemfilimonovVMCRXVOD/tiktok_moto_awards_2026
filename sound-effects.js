// Audio effects using short PCM WAV clips played by HTMLAudioElement on real user gestures.
// This avoids WebAudio autoplay/resume restrictions that silenced the previous implementation.
(function(){
 "use strict";
 function boot(){
  if(window.__tmaSoundReady)return;
  window.__tmaSoundReady=true;
  let enabled=false;
  try{enabled=localStorage.getItem("tma-sound-enabled")==="true";}catch(e){}
  const RATE=22050;
  function makeWav(kind){
   const duration=kind==="squish"?.78:kind==="prize"?.72:kind==="vote"?.62:.22;
   const count=Math.floor(RATE*duration),bytes=new Uint8Array(44+count*2);
   const view=new DataView(bytes.buffer);
   function str(pos,value){for(let i=0;i<value.length;i++)bytes[pos+i]=value.charCodeAt(i);}
   str(0,"RIFF");view.setUint32(4,36+count*2,true);str(8,"WAVE");str(12,"fmt ");
   view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
   view.setUint32(24,RATE,true);view.setUint32(28,RATE*2,true);view.setUint16(32,2,true);
   view.setUint16(34,16,true);str(36,"data");view.setUint32(40,count*2,true);
   for(let i=0;i<count;i++){
    const t=i/RATE,progress=i/count;
    let v=0;
    if(kind==="squish"){
     const f=105-66*progress;
     v=.48*Math.sin(2*Math.PI*f*t)+.23*Math.sin(2*Math.PI*f*2.03*t)+.12*Math.sin(2*Math.PI*f*3.1*t);
     v+=.13*(Math.random()*2-1)*Math.max(0,1-progress);
    }else if(kind==="prize"||kind==="test"||kind==="vote"){
     const notes=kind==="vote"?[440,554,659,880]:[523,659,784,1047];
     const segment=Math.min(3,Math.floor(progress*4));
     const f=notes[segment];
     v=.55*Math.sin(2*Math.PI*f*t)+.18*Math.sin(2*Math.PI*f*2*t);
    }else{
     const f=kind==="select"?640:kind==="click"?880:740;
     v=.55*Math.sin(2*Math.PI*f*t)+.12*Math.sin(2*Math.PI*(f*1.5)*t);
    }
    const attack=Math.min(1,t/.018),release=Math.min(1,(duration-t)/.06);
    let envelope=Math.max(0,Math.min(attack,release));
    if(kind==="squish")envelope*=.85+.15*Math.sin(progress*Math.PI);
    const sample=Math.max(-1,Math.min(1,v*envelope*.88));
    view.setInt16(44+i*2,Math.round(sample*32767),true);
   }
   let binary="";
   for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+0x8000,bytes.length)));
   return "data:audio/wav;base64,"+btoa(binary);
  }
  const clips={};
  ["test","click","select","vote","prize","squish"].forEach(k=>clips[k]=makeWav(k));
  let active=[];
  function play(name){
   if(!enabled)return;
   try{
    const audio=new Audio(clips[name]||clips.click);
    audio.volume=1;
    active.push(audio);
    audio.addEventListener("ended",()=>{active=active.filter(x=>x!==audio);},{once:true});
    const result=audio.play();
    if(result&&typeof result.catch==="function")result.catch(err=>showError(err));
   }catch(err){showError(err);}
  }
  const button=document.createElement("button");
  button.type="button";button.id="soundToggle";button.className="sound-toggle";
  button.style.cssText="position:fixed;top:16px;right:16px;z-index:2147483647;border:3px solid #fff;border-radius:999px;padding:15px 21px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 6px 26px #000b;cursor:pointer;display:block;visibility:visible;opacity:1";
  function paint(){
   button.textContent=enabled?"🔊 ЗВУК ВКЛЮЧЁН":"🔇 ВКЛЮЧИТЬ ЗВУК";
   button.setAttribute("aria-label",enabled?"Выключить звуковые эффекты":"Включить звуковые эффекты");
  }
  function showError(err){
   console.error("TMA audio playback error",err);
   button.textContent="⚠️ ОШИБКА ЗВУКА";
   button.title="Браузер не разрешил воспроизведение: "+(err&&err.message||err);
  }
  paint();document.body.appendChild(button);
  button.addEventListener("click",function(){
   if(enabled){
    enabled=false;
    try{localStorage.setItem("tma-sound-enabled","false");}catch(e){}
    paint();
   }else{
    enabled=true;
    try{localStorage.setItem("tma-sound-enabled","true");}catch(e){}
    paint();
    // play() is called synchronously inside the trusted click handler.
    play("test");
   }
  });
  document.addEventListener("pointerdown",function(event){
   const target=event.target&&event.target.closest?event.target.closest("#soundToggle,#motoSquishTab,.candidate-card,.nomination-row,.prize-card,button,[role=button],a,input,select"):null;
   if(!target||target.id==="soundToggle"||target.closest("#soundToggle"))return;
   if(target.closest("#motoSquishTab"))return play("squish");
   if(target.closest(".candidate-card")||target.closest(".nomination-row"))return play("select");
   if(target.closest(".prize-card"))return play("prize");
   play("click");
  },true);
  document.addEventListener("submit",function(event){
   if(/vote/i.test((event.target.id||"")+" "+(event.target.className||"")))play("vote");
  },true);
  window.TMASounds={play,enable:function(){if(!enabled){enabled=true;try{localStorage.setItem("tma-sound-enabled","true");}catch(e){}paint();}play("test");},disable:function(){enabled=false;try{localStorage.setItem("tma-sound-enabled","false");}catch(e){}paint();}};
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();