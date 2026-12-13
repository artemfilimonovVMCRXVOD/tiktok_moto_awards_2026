// Soft, low-volume interface sounds. All effects are intentionally gentle.
(function () {
  "use strict";
  function boot() {
    if (window.__tmaSoundReady) return;
    window.__tmaSoundReady = true;
    let enabled = false, audioContext = null, master = null;
    try { enabled = localStorage.getItem("tma-sound-enabled") === "true"; } catch (_) {}

    const button = document.createElement("button");
    button.type = "button";
    button.id = "soundToggle";
    button.className = "sound-toggle";
    button.style.cssText = "position:fixed;top:16px;right:16px;z-index:2147483647;border:2px solid #fff;border-radius:999px;padding:12px 17px;background:#d96a16;color:#111;font:800 13px system-ui;box-shadow:0 3px 12px #0008;cursor:pointer;display:block;visibility:visible;opacity:1";
    document.body.appendChild(button);

    function paint(message) {
      button.textContent = message || (enabled ? "🔊 ЗВУК ВКЛЮЧЁН" : "🔇 ВКЛЮЧИТЬ ЗВУК");
      button.setAttribute("aria-label", enabled ? "Выключить звуковые эффекты" : "Включить звуковые эффекты");
    }
    function initAudio() {
      if (audioContext) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error("Браузер не поддерживает Web Audio");
      audioContext = new Ctx();
      master = audioContext.createGain();
      master.gain.value = 0.16;
      master.connect(audioContext.destination);
    }
    function tone(freq, start, duration, type, volume, endFreq) {
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(45,endFreq),start+duration);
      gain.gain.setValueAtTime(0.0001,start);
      gain.gain.linearRampToValueAtTime(volume,start+0.025);
      gain.gain.setValueAtTime(volume,Math.max(start+0.03,start+duration-0.07));
      gain.gain.exponentialRampToValueAtTime(0.0001,start+duration);
      osc.connect(gain); gain.connect(master);
      osc.start(start); osc.stop(start+duration+0.02);
    }
    function play(name) {
      if (!enabled) return;
      try {
        initAudio();
        if (audioContext.state !== "running") audioContext.resume().catch(reportError);
        const t=audioContext.currentTime+0.025;
        if (name==="squish") {
          tone(92,t,.30,"sine",.11,65);
          tone(138,t+.035,.24,"triangle",.035,92);
        } else if (name==="test" || name==="prize") {
          [392,494,587].forEach((f,j)=>tone(f,t+j*.20,.28,"sine",.075));
        } else if (name==="vote") {
          [392,494,587].forEach((f,j)=>tone(f,t+j*.14,.22,"sine",.07));
        } else if (name==="select") {
          tone(494,t,.13,"sine",.055);
          tone(587,t+.045,.13,"sine",.04);
        } else {
          tone(440,t,.085,"sine",.035);
        }
      } catch(error) { reportError(error); }
    }
    function reportError(error) {
      console.error("TikTok Moto Awards audio error:",error);
      paint("⚠️ ОШИБКА ЗВУКА");
      button.title=String(error && error.message || error || "Не удалось запустить звук");
    }
    button.addEventListener("click",function(event) {
      event.stopPropagation();
      enabled=!enabled;
      try { localStorage.setItem("tma-sound-enabled",String(enabled)); } catch (_) {}
      if (enabled) {
        try {
          initAudio();
          if (audioContext.state!=="running") audioContext.resume().catch(reportError);
          if (master) master.gain.setTargetAtTime(.16,audioContext.currentTime,.04);
          paint(); play("test");
        } catch(error) { reportError(error); }
      } else {
        if (master && audioContext) master.gain.setTargetAtTime(0,audioContext.currentTime,.025);
        paint();
      }
    });
    document.addEventListener("pointerdown",function(event) {
      const target=event.target && event.target.closest
        ? event.target.closest("#soundToggle,#motoSquishTab,.candidate-card,.nomination-row,.prize-card,button,[role='button'],a,input,select,summary,label")
        : null;
      if (!target || target.id==="soundToggle" || target.closest("#soundToggle") || !enabled) return;
      if (master && audioContext) master.gain.setTargetAtTime(.16,audioContext.currentTime,.04);
      if (target.closest("#motoSquishTab")) play("squish");
      else if (target.closest(".candidate-card") || target.closest(".nomination-row")) play("select");
      else if (target.closest(".prize-card")) play("prize");
      else play("click");
    },true);
    document.addEventListener("submit",function(event) {
      if (enabled && /vote/i.test(String(event.target.id||"")+" "+String(event.target.className||""))) play("vote");
    },true);
    window.TMASounds={
      play,
      enable:function(){enabled=true;try{localStorage.setItem("tma-sound-enabled","true");}catch(_){}initAudio();if(audioContext.state!=="running")audioContext.resume().catch(reportError);if(master)master.gain.setTargetAtTime(.16,audioContext.currentTime,.04);paint();play("test");},
      disable:function(){enabled=false;try{localStorage.setItem("tma-sound-enabled","false");}catch(_){}paint();if(master&&audioContext)master.gain.setTargetAtTime(0,audioContext.currentTime,.025);}
    };
    paint();
    if(enabled) paint("🔊 НАЖМИ ДЛЯ ЗВУКА");
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();