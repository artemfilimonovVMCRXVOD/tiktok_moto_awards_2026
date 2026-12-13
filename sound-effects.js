// Independent, gesture-unlocked sound effects for TikTok Moto Awards.
(function(){
  function init(){
    if(window.__tmaSoundReady)return;
    window.__tmaSoundReady=true;
    let enabled=true,ctx=null,master=null,resumePromise=Promise.resolve();
    try{enabled=localStorage.getItem("tma-sound-enabled")!=="false";}catch(e){}
    function unlock(){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return Promise.resolve(false);
      try{
        if(!ctx){
          ctx=new AC();
          master=ctx.createGain();
          master.gain.value=1;
          master.connect(ctx.destination);
        }
        if(ctx.state!=="running") { try { resumePromise=ctx.resume().catch(()=>{}); } catch(e) {} }
        return resumePromise.then(()=>ctx.state==="running");
      }catch(e){return Promise.resolve(false);}
    }
    function tone(freq,dur,vol,type,delay,slide){
      if(!ctx||!master||!enabled)return;
      const t=ctx.currentTime+(delay||0);
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=type||"sine";
      osc.frequency.setValueAtTime(freq,t);
      if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(35,slide),t+dur);
      gain.gain.setValueAtTime(0.0001,t);
      gain.gain.exponentialRampToValueAtTime(Math.min(vol||0.1,0.28),t+0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001,t+dur);
      osc.connect(gain);gain.connect(master);
      osc.start(t);osc.stop(t+dur+0.03);
    }
    const sounds={
      click(){tone(740,.10,.13);tone(990,.12,.11,"sine",.06);},
      select(){tone(520,.15,.17,"triangle");tone(780,.19,.15,"triangle",.10);},
      vote(){tone(523,.22,.19);tone(659,.22,.19,"sine",.15);tone(784,.38,.21,"sine",.30);},
      prize(){tone(392,.24,.18,"triangle");tone(523,.26,.19,"triangle",.15);tone(659,.44,.22,"triangle",.30);},
      squish(){tone(115,.30,.23,"sawtooth",0,72);tone(68,.32,.21,"sine",.10,48);tone(190,.22,.17,"triangle",.32,115);}
    };
    function play(name){
      if(!enabled||!sounds[name])return;
      // Wait until the browser has actually resumed the audio context.
      unlock().then(ok=>{
        if(!ok||!enabled)return;
        try{sounds[name]();}catch(e){console.warn("TMA sound error",e);}
      });
    }
    const button=document.createElement("button");
    button.type="button";button.id="soundToggle";button.className="sound-toggle";
    button.style.cssText="position:fixed;top:16px;right:16px;z-index:2147483647;border:3px solid #fff;border-radius:999px;padding:15px 21px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 6px 26px #000b;cursor:pointer;display:block;visibility:visible;opacity:1";
    function paint(){button.textContent=enabled?"🔊 ЗВУК ВКЛЮЧЁН":"🔇 ЗВУК ВЫКЛЮЧЕН";button.setAttribute("aria-label",enabled?"Выключить звуковые эффекты":"Включить звуковые эффекты");}
    paint();document.body.appendChild(button);
    button.addEventListener("click",()=>{
      enabled=!enabled;
      try{localStorage.setItem("tma-sound-enabled",String(enabled));}catch(e){}
      paint();
      if(enabled)play("prize");
    });
    // Unlock the audio engine directly inside the user's first physical interaction.
    document.addEventListener("pointerdown",()=>{unlock();},{capture:true,passive:true});
    document.addEventListener("keydown",()=>{unlock();},{capture:true});
    document.addEventListener("click",e=>{
      if(e.target.closest("#soundToggle"))return;
      const t=e.target.closest("button,[role=button],.candidate-card,.prize-card,.nomination-row,#motoSquishTab");
      if(!t)return;
      if(t.closest("#motoSquishTab"))return play("squish");
      if(t.closest(".candidate-card"))return play("select");
      if(t.closest(".nomination-row"))return play("select");
      if(t.closest(".prize-card"))return play("prize");
      play("click");
    },true);
    document.addEventListener("submit",e=>{
      if(e.target.matches("#voteForm,#votingForm,.vote-form"))play("vote");
    },true);
    window.TMASounds={play,unlock};
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();