// Independent site sound effects runtime. Loaded separately from app.js.
(function(){
  function init(){
    if(window.__tmaSoundReady)return;
    window.__tmaSoundReady=true;
    let enabled=true,ctx=null,master=null;
    try{enabled=localStorage.getItem("tma-sound-enabled")!=="false";}catch(e){}
    function audio(){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return null;
      if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=.72;master.connect(ctx.destination);}
      if(ctx.state==="suspended")ctx.resume();
      return ctx;
    }
    function tone(freq,dur,vol,type,delay,slide){
      const c=audio();if(!c||!enabled)return;
      const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+(delay||0);
      o.type=type||"sine";o.frequency.setValueAtTime(freq,t);
      if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(35,slide),t+dur);
      g.gain.setValueAtTime(.0001,t);
      g.gain.exponentialRampToValueAtTime(Math.min(vol||.08,.22),t+.015);
      g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.025);
    }
    const sounds={
      click(){tone(740,.08,.09);tone(980,.1,.07,"sine",.04);},
      select(){tone(520,.13,.12,"triangle");tone(780,.17,.11,"triangle",.09);},
      vote(){tone(523,.2,.14);tone(659,.2,.14,"sine",.14);tone(784,.34,.16,"sine",.28);},
      prize(){tone(392,.22,.12,"triangle");tone(523,.24,.14,"triangle",.14);tone(659,.4,.16,"triangle",.28);},
      squish(){tone(115,.28,.18,"sawtooth",0,72);tone(68,.3,.16,"sine",.09,48);tone(190,.2,.12,"triangle",.3,115);}
    };
    function play(name){if(enabled&&sounds[name]){audio();sounds[name]();}}
    const button=document.createElement("button");
    button.type="button";button.id="soundToggle";button.className="sound-toggle";
    button.style.cssText="position:fixed;top:16px;right:16px;z-index:2147483647;border:3px solid #fff;border-radius:999px;padding:15px 21px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 6px 26px #000b;cursor:pointer;display:block;visibility:visible;opacity:1";
    function paint(){button.textContent=enabled?"🔊 ЗВУК ВКЛЮЧЁН":"🔇 ЗВУК ВЫКЛЮЧЕН";button.setAttribute("aria-label",enabled?"Выключить звуковые эффекты":"Включить звуковые эффекты");}
    paint();document.body.appendChild(button);
    button.addEventListener("click",function(){enabled=!enabled;try{localStorage.setItem("tma-sound-enabled",String(enabled));}catch(e){}paint();if(enabled)play("click");});
    document.addEventListener("pointerdown",()=>{audio();},{capture:true,passive:true});
    document.addEventListener("click",function(e){
      if(e.target.closest("#soundToggle"))return;
      const t=e.target.closest("button,[role=button],.candidate-card,.prize-card,.nomination-row,#motoSquishTab");
      if(!t)return;
      if(t.closest("#motoSquishTab"))return play("squish");
      if(t.closest(".candidate-card"))return play("select");
      if(t.closest(".nomination-row"))return play("select");
      if(t.closest(".prize-card"))return play("prize");
      play("click");
    },true);
    document.addEventListener("submit",e=>{if(e.target.matches("#voteForm,#votingForm,.vote-form"))play("vote");},true);
    window.TMASounds={play};
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();