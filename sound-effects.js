// Short generated WAV effects: playback starts synchronously inside user gestures.
(function(){
 function init(){
  if(window.__tmaSoundReady)return;window.__tmaSoundReady=true;
  let enabled=true;try{enabled=localStorage.getItem("tma-sound-enabled")!=="false";}catch(e){}
  const rate=22050;
  function wav(notes){
   const duration=Math.max(...notes.map(n=>(n[1]||.2)+(n[3]||0)))+.08,count=Math.ceil(rate*duration);
   const b=new ArrayBuffer(44+count*2),v=new DataView(b);
   const s=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i));};
   s(0,"RIFF");v.setUint32(4,36+count*2,true);s(8,"WAVE");s(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,"data");v.setUint32(40,count*2,true);
   for(let i=0;i<count;i++){const t=i/rate;let sample=0;for(const n of notes){const f=n[0],d=n[1]||.2,a=n[2]||.2,delay=n[3]||0,end=n[4]||f,local=t-delay;if(local<0||local>d)continue;const p=local/d,env=Math.min(1,local/.012)*Math.pow(1-p,.8),freq=f*Math.pow(end/f,p);sample+=Math.sin(2*Math.PI*freq*local)*a*env;if(n[5])sample+=Math.sin(2*Math.PI*freq*2*local)*a*.18*env;}v.setInt16(44+i*2,Math.max(-1,Math.min(1,sample*.72))*32767,true);}
   let binary="";const bytes=new Uint8Array(b);for(let i=0;i<bytes.length;i++)binary+=String.fromCharCode(bytes[i]);return "data:audio/wav;base64,"+btoa(binary);
  }
  const notes={click:[[740,.09,.38,0,740],[990,.11,.32,.055,990]],select:[[520,.15,.4,0,520],[780,.18,.34,.09,780]],vote:[[523,.2,.4,0,523],[659,.2,.4,.14,659],[784,.32,.42,.28,784]],prize:[[392,.22,.38,0,392],[523,.24,.4,.14,523],[659,.4,.42,.28,659]],squish:[[112,.3,.5,0,66],[70,.32,.4,.08,48],[185,.22,.32,.3,115]]};
  const players={};for(const key of Object.keys(notes)){players[key]=new Audio(wav(notes[key]));players[key].preload="auto";players[key].volume=1;}
  function play(name){if(!enabled||!players[name])return;const a=players[name];try{a.pause();a.currentTime=0;const p=a.play();if(p&&p.catch)p.catch(()=>{});}catch(e){console.warn("TMA audio error",e);}}
  const button=document.createElement("button");button.type="button";button.id="soundToggle";button.className="sound-toggle";button.style.cssText="position:fixed;top:16px;right:16px;z-index:2147483647;border:3px solid #fff;border-radius:999px;padding:15px 21px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 6px 26px #000b;cursor:pointer;display:block;visibility:visible;opacity:1";
  function paint(){button.textContent=enabled?"🔊 ЗВУК ВКЛЮЧЁН":"🔇 ЗВУК ВЫКЛЮЧЕН";button.setAttribute("aria-label",enabled?"Выключить звуковые эффекты":"Включить звуковые эффекты");}
  paint();document.body.appendChild(button);
  button.addEventListener("click",()=>{enabled=!enabled;try{localStorage.setItem("tma-sound-enabled",String(enabled));}catch(e){}paint();if(enabled)play("prize");});
  document.addEventListener("click",e=>{const t=e.target&&e.target.closest?e.target.closest("button,[role=button],.candidate-card,.prize-card,.nomination-row,#motoSquishTab"):null;if(!t||t.id==="soundToggle"||t.closest("#soundToggle"))return;if(t.closest("#motoSquishTab"))return play("squish");if(t.closest(".candidate-card"))return play("select");if(t.closest(".nomination-row"))return play("select");if(t.closest(".prize-card"))return play("prize");play("click");},true);
  document.addEventListener("submit",e=>{if(e.target.matches("#voteForm,#votingForm,.vote-form"))play("vote");},true);
  const toy=document.getElementById("motoSquishTab");if(toy)toy.addEventListener("pointerdown",()=>play("squish"),{capture:true});
  window.TMASounds={play};
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();