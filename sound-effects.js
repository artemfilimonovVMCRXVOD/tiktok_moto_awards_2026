// Site-wide sound effects. Playback starts directly inside real user gestures.
(function () {
  "use strict";
  function boot() {
    if (window.__tmaSoundReady) return;
    window.__tmaSoundReady = true;

    let enabled = false;
    try { enabled = localStorage.getItem("tma-sound-enabled") === "true"; } catch (_) {}

    const RATE = 24000;
    function wav(kind) {
      const duration = kind === "test" ? 1.45 :
        kind === "squish" ? 0.82 :
        kind === "prize" ? 0.9 :
        kind === "vote" ? 0.72 :
        kind === "select" ? 0.24 : 0.18;
      const samples = Math.floor(RATE * duration);
      const bytes = new Uint8Array(44 + samples * 2);
      const view = new DataView(bytes.buffer);
      const put = (at, str) => { for (let i = 0; i < str.length; i++) bytes[at + i] = str.charCodeAt(i); };
      put(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true);
      put(8, "WAVE"); put(12, "fmt "); view.setUint32(16, 16, true);
      view.setUint16(20, 1, true); view.setUint16(22, 1, true);
      view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true);
      view.setUint16(32, 2, true); view.setUint16(34, 16, true);
      put(36, "data"); view.setUint32(40, samples * 2, true);

      for (let i = 0; i < samples; i++) {
        const t = i / RATE, p = i / samples;
        let signal = 0;
        if (kind === "squish") {
          const freq = 118 - 72 * p;
          signal = .58 * Math.sin(2 * Math.PI * freq * t)
            + .24 * Math.sin(2 * Math.PI * freq * 2.01 * t)
            + .12 * Math.sin(2 * Math.PI * freq * 3.03 * t)
            + .10 * (Math.random() * 2 - 1) * (1 - p);
        } else if (kind === "test" || kind === "prize" || kind === "vote") {
          const notes = kind === "vote" ? [440, 554, 659, 880] : [523, 659, 784, 1047];
          const segment = Math.min(3, Math.floor(p * 4));
          const local = (p * 4) % 1;
          const freq = notes[segment];
          signal = (.68 * Math.sin(2 * Math.PI * freq * t)
            + .22 * Math.sin(2 * Math.PI * freq * 2 * t)) * Math.min(1, local * 9);
        } else {
          const freq = kind === "select" ? 660 : 880;
          signal = .78 * Math.sin(2 * Math.PI * freq * t)
            + .16 * Math.sin(2 * Math.PI * freq * 1.5 * t);
        }
        const attack = Math.min(1, t / .012);
        const release = Math.min(1, (duration - t) / .055);
        const envelope = Math.max(0, Math.min(attack, release));
        const value = Math.max(-1, Math.min(1, signal * envelope * .96));
        view.setInt16(44 + i * 2, Math.round(value * 32767), true);
      }
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
      }
      return "data:audio/wav;base64," + btoa(binary);
    }

    const clips = {};
    ["test", "click", "select", "vote", "prize", "squish"].forEach(name => clips[name] = wav(name));
    const activePlayers = new Set();

    const button = document.createElement("button");
    button.type = "button";
    button.id = "soundToggle";
    button.className = "sound-toggle";
    button.textContent = "🔇 ВКЛЮЧИТЬ ЗВУК";
    button.setAttribute("aria-label", "Включить звуковые эффекты");
    button.style.cssText = "position:fixed;top:16px;right:16px;z-index:2147483647;border:3px solid #fff;border-radius:999px;padding:15px 21px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 6px 26px #000b;cursor:pointer;display:block;visibility:visible;opacity:1";
    document.body.appendChild(button);

    function paint() {
      button.textContent = enabled ? "🔊 ЗВУК ВКЛЮЧЁН" : "🔇 ВКЛЮЧИТЬ ЗВУК";
      button.setAttribute("aria-label", enabled ? "Выключить звуковые эффекты" : "Включить звуковые эффекты");
    }
    function reportError(error) {
      console.error("TikTok Moto Awards audio:", error);
      button.textContent = "⚠️ ЗВУК НЕ ЗАПУСТИЛСЯ";
      button.title = String(error && error.message || error || "Ошибка воспроизведения");
    }
    function play(name) {
      if (!enabled) return;
      try {
        const player = new Audio(clips[name] || clips.click);
        player.preload = "auto";
        player.volume = 1;
        activePlayers.add(player);
        player.addEventListener("ended", () => activePlayers.delete(player), { once: true });
        player.addEventListener("error", () => {
          activePlayers.delete(player);
          reportError(player.error || "Не удалось декодировать WAV");
        }, { once: true });
        const promise = player.play();
        if (promise && typeof promise.catch === "function") promise.catch(reportError);
      } catch (error) { reportError(error); }
    }

    button.addEventListener("click", function (event) {
      event.stopPropagation();
      enabled = !enabled;
      try { localStorage.setItem("tma-sound-enabled", String(enabled)); } catch (_) {}
      paint();
      if (enabled) play("test");
      else activePlayers.forEach(player => { player.pause(); player.currentTime = 0; });
    });

    // Capture clicks/taps across the whole interface, including controls rendered later by app.js.
    document.addEventListener("pointerdown", function (event) {
      const target = event.target && event.target.closest
        ? event.target.closest("#soundToggle, #motoSquishTab, .candidate-card, .nomination-row, .prize-card, button, [role='button'], a, input, select, summary, label")
        : null;
      if (!target || target.id === "soundToggle" || target.closest("#soundToggle")) return;
      if (target.closest("#motoSquishTab")) return play("squish");
      if (target.closest(".candidate-card") || target.closest(".nomination-row")) return play("select");
      if (target.closest(".prize-card")) return play("prize");
      play("click");
    }, true);

    document.addEventListener("submit", function (event) {
      if (/vote/i.test(String(event.target.id || "") + " " + String(event.target.className || ""))) play("vote");
    }, true);

    window.TMASounds = {
      play,
      enable: function () {
        enabled = true;
        try { localStorage.setItem("tma-sound-enabled", "true"); } catch (_) {}
        paint();
        play("test");
      },
      disable: function () {
        enabled = false;
        try { localStorage.setItem("tma-sound-enabled", "false"); } catch (_) {}
        paint();
        activePlayers.forEach(player => { player.pause(); player.currentTime = 0; });
      }
    };
    paint();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
