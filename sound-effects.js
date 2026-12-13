// Reliable interface-wide audio via Web Audio, started synchronously from trusted user gestures.
(function () {
  "use strict";
  function boot() {
    if (window.__tmaSoundReady) return;
    window.__tmaSoundReady = true;

    let enabled = false;
    let audioContext = null;
    let master = null;
    try { enabled = localStorage.getItem("tma-sound-enabled") === "true"; } catch (_) {}

    const button = document.createElement("button");
    button.type = "button";
    button.id = "soundToggle";
    button.className = "sound-toggle";
    button.style.cssText = "position:fixed;top:16px;right:16px;z-index:2147483647;border:3px solid #fff;border-radius:999px;padding:15px 21px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 6px 26px #000b;cursor:pointer;display:block;visibility:visible;opacity:1";
    document.body.appendChild(button);

    function paint(message) {
      button.textContent = message || (enabled ? "🔊 ЗВУК ВКЛЮЧЁН" : "🔇 ВКЛЮЧИТЬ ЗВУК");
      button.setAttribute("aria-label", enabled ? "Выключить звуковые эффекты" : "Включить звуковые эффекты");
    }
    function initAudio() {
      if (audioContext) return true;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error("Браузер не поддерживает Web Audio");
      audioContext = new Ctx();
      master = audioContext.createGain();
      master.gain.value = 0.72;
      master.connect(audioContext.destination);
      return true;
    }
    function tone(freq, start, duration, type, volume, endFreq) {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume || 0.22, start + 0.012);
      gain.gain.setValueAtTime(volume || 0.22, Math.max(start + 0.013, start + duration - 0.045));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain); gain.connect(master);
      osc.start(start); osc.stop(start + duration + 0.02);
    }
    function noise(start, duration, volume) {
      const length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
      const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const src = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      const gain = audioContext.createGain();
      src.buffer = buffer; filter.type = "lowpass"; filter.frequency.value = 1500;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      src.connect(filter); filter.connect(gain); gain.connect(master);
      src.start(start); src.stop(start + duration);
    }
    function play(name) {
      if (!enabled) return;
      try {
        initAudio();
        // resume() and node.start() are called immediately inside the user gesture handler.
        if (audioContext.state !== "running") audioContext.resume().catch(reportError);
        const t = audioContext.currentTime + 0.015;
        if (name === "squish") {
          tone(126, t, .72, "sawtooth", .34, 48);
          tone(252, t, .66, "triangle", .16, 96);
          noise(t + .02, .55, .10);
        } else if (name === "test" || name === "prize") {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            tone(f, t + i * .24, .32, "sine", .24);
            tone(f * 2, t + i * .24, .24, "triangle", .055);
          });
        } else if (name === "vote") {
          [440, 554, 659, 880].forEach((f, i) => tone(f, t + i * .11, .23, "sine", .22));
        } else if (name === "select") {
          tone(660, t, .16, "triangle", .20);
          tone(880, t + .045, .15, "sine", .13);
        } else {
          tone(880, t, .10, "sine", .18);
        }
      } catch (error) { reportError(error); }
    }
    function reportError(error) {
      console.error("TikTok Moto Awards audio error:", error);
      paint("⚠️ ОШИБКА ЗВУКА");
      button.title = String(error && error.message || error || "Не удалось запустить звук");
    }

    button.addEventListener("click", function (event) {
      event.stopPropagation();
      enabled = !enabled;
      try { localStorage.setItem("tma-sound-enabled", String(enabled)); } catch (_) {}
      if (enabled) {
        try {
          initAudio();
          if (audioContext.state !== "running") audioContext.resume().catch(reportError);
          paint();
          play("test");
        } catch (error) { reportError(error); }
      } else {
        if (master && audioContext) master.gain.setTargetAtTime(0, audioContext.currentTime, .025);
        paint();
      }
    });

    // One capture listener covers controls and elements created dynamically by the app.
    document.addEventListener("pointerdown", function (event) {
      const target = event.target && event.target.closest
        ? event.target.closest("#soundToggle, #motoSquishTab, .candidate-card, .nomination-row, .prize-card, button, [role='button'], a, input, select, summary, label")
        : null;
      if (!target || target.id === "soundToggle" || target.closest("#soundToggle")) return;
      if (!enabled) return;
      if (master && audioContext) master.gain.setTargetAtTime(.72, audioContext.currentTime, .025);
      if (target.closest("#motoSquishTab")) play("squish");
      else if (target.closest(".candidate-card") || target.closest(".nomination-row")) play("select");
      else if (target.closest(".prize-card")) play("prize");
      else play("click");
    }, true);

    document.addEventListener("submit", function (event) {
      if (!enabled) return;
      if (/vote/i.test(String(event.target.id || "") + " " + String(event.target.className || ""))) play("vote");
    }, true);

    window.TMASounds = {
      play,
      enable: function () {
        enabled = true;
        try { localStorage.setItem("tma-sound-enabled", "true"); } catch (_) {}
        initAudio();
        if (audioContext.state !== "running") audioContext.resume().catch(reportError);
        if (master) master.gain.setTargetAtTime(.72, audioContext.currentTime, .025);
        paint(); play("test");
      },
      disable: function () {
        enabled = false;
        try { localStorage.setItem("tma-sound-enabled", "false"); } catch (_) {}
        paint();
        if (master && audioContext) master.gain.setTargetAtTime(0, audioContext.currentTime, .025);
      }
    };
    paint();
    if (enabled) {
      // The browser may require a fresh gesture after a reload; the toggle remains visible.
      paint("🔊 НАЖМИ ДЛЯ ЗВУКА");
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
