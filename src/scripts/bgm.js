(() => {
  if (window.__kawaharuBgmInit) return;
  window.__kawaharuBgmInit = true;

  const AUDIO_ID = "site-bgm-audio";
  const SRC = "/audio/infp.mp3";
  const KEY_ENABLED = "kawaharu.bgm.enabled";
  const KEY_TIME = "kawaharu.bgm.time";
  const TARGET_VOLUME = 0.4;
  const FADE_IN_MS = 600;
  const FADE_OUT_MS = 350;

  const boundAudios = new WeakSet();
  let audio = null;
  let button = null;
  let fadeFrame = 0;
  let fadeToken = 0;
  let fadingOut = false;
  let pendingResume = false;
  let lastSavedAt = 0;
  let gestureBound = false;

  function readEnabled() {
    try {
      return sessionStorage.getItem(KEY_ENABLED) === "1";
    } catch {
      return false;
    }
  }

  function writeEnabled(on) {
    try {
      sessionStorage.setItem(KEY_ENABLED, on ? "1" : "0");
    } catch {}
  }

  function readTime() {
    try {
      const raw = sessionStorage.getItem(KEY_TIME);
      const t = raw ? Number.parseFloat(raw) : 0;
      return Number.isFinite(t) && t > 0 ? t : 0;
    } catch {
      return 0;
    }
  }

  function writeTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return;
    try {
      sessionStorage.setItem(KEY_TIME, seconds.toFixed(2));
    } catch {}
  }

  function setVolumeSafe(el, value) {
    try {
      el.volume = Math.min(1, Math.max(0, value));
    } catch {}
  }

  function cancelFade() {
    if (fadeFrame) {
      cancelAnimationFrame(fadeFrame);
      fadeFrame = 0;
    }
    fadeToken += 1;
  }

  function fadeTo(el, target, durationMs, onDone) {
    cancelFade();
    const token = fadeToken;
    const from = Number.isFinite(el.volume) ? el.volume : 0;
    if (durationMs <= 0 || document.hidden || Math.abs(target - from) < 0.005) {
      setVolumeSafe(el, target);
      if (onDone) onDone();
      return;
    }
    const start = performance.now();
    function step(now) {
      if (token !== fadeToken) return;
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = progress * (2 - progress);
      setVolumeSafe(el, from + (target - from) * eased);
      if (progress < 1) {
        fadeFrame = requestAnimationFrame(step);
      } else {
        fadeFrame = 0;
        if (onDone) onDone();
      }
    }
    fadeFrame = requestAnimationFrame(step);
  }

  function setPressed(active) {
    if (!button) return;
    button.setAttribute("aria-pressed", active ? "true" : "false");
    button.title = active ? "BGMを停止" : "BGMを再生";
  }

  function isActivelyPlaying() {
    return Boolean(audio && !audio.paused && !fadingOut);
  }

  function bindAudioEvents(el) {
    if (boundAudios.has(el)) return;
    boundAudios.add(el);
    if (el.paused) setVolumeSafe(el, 0);
    el.addEventListener("timeupdate", () => {
      const now = performance.now();
      if (now - lastSavedAt >= 1000 && !el.paused) {
        lastSavedAt = now;
        writeTime(el.currentTime);
      }
    });
    el.addEventListener("pause", () => {
      writeTime(el.currentTime);
      if (!fadingOut) setPressed(false);
    });
    el.addEventListener("play", () => {
      if (!fadingOut) setPressed(true);
    });
  }

  function ensureAudio() {
    const persisted = document.getElementById(AUDIO_ID);
    if (persisted instanceof HTMLAudioElement) {
      audio = persisted;
      bindAudioEvents(audio);
      return audio;
    }
    if (audio) return audio;
    const el = new Audio();
    el.id = AUDIO_ID;
    el.loop = true;
    el.preload = "none";
    el.src = SRC;
    audio = el;
    bindAudioEvents(audio);
    return el;
  }

  function seekSafely(el, seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    const apply = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        try {
          el.currentTime = seconds % el.duration;
        } catch {}
      }
    };
    if (el.readyState >= 1) apply();
    else el.addEventListener("loadedmetadata", apply, { once: true });
  }

  function onGesture(event) {
    if (!pendingResume) {
      removeGestureListeners();
      return;
    }
    if (button && event.target instanceof Node && button.contains(event.target)) {
      return;
    }
    if (!readEnabled()) {
      pendingResume = false;
      removeGestureListeners();
      return;
    }
    startPlayback(audio && audio.currentTime > 0 ? null : readTime());
  }

  function addGestureListeners() {
    if (gestureBound) return;
    gestureBound = true;
    window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    window.addEventListener("keydown", onGesture, { capture: true, passive: true });
  }

  function removeGestureListeners() {
    if (!gestureBound) return;
    gestureBound = false;
    window.removeEventListener("pointerdown", onGesture, { capture: true });
    window.removeEventListener("keydown", onGesture, { capture: true });
  }

  function startPlayback(restoreTime) {
    const el = ensureAudio();
    fadingOut = false;
    const isFresh = el.paused;
    if (isFresh) {
      setVolumeSafe(el, 0);
      if (Number.isFinite(restoreTime) && restoreTime > 0) {
        seekSafely(el, restoreTime);
      }
    }
    cancelFade();
    let result;
    try {
      result = el.play();
    } catch {
      pendingResume = true;
      setPressed(false);
      addGestureListeners();
      return;
    }
    const onStarted = () => {
      pendingResume = false;
      removeGestureListeners();
      setPressed(true);
      fadeTo(el, TARGET_VOLUME, FADE_IN_MS);
    };
    const onBlocked = () => {
      pendingResume = true;
      setPressed(false);
      addGestureListeners();
    };
    if (result && typeof result.then === "function") {
      result.then(onStarted, onBlocked);
    } else {
      onStarted();
    }
  }

  function stopPlayback(persistOff) {
    pendingResume = false;
    removeGestureListeners();
    if (persistOff) writeEnabled(false);
    setPressed(false);
    if (!audio) return;
    const el = audio;
    writeTime(el.currentTime);
    if (el.paused) {
      fadingOut = false;
      cancelFade();
      setVolumeSafe(el, 0);
      return;
    }
    fadingOut = true;
    fadeTo(el, 0, FADE_OUT_MS, () => {
      el.pause();
      fadingOut = false;
      writeTime(el.currentTime);
    });
  }

  function createToggleButton() {
    const el = document.createElement("button");
    el.id = "bgm-toggle";
    el.type = "button";
    el.setAttribute("aria-label", "BGM");
    el.setAttribute("aria-pressed", "false");
    el.title = "BGMを再生";
    // Pixelarticons 2.4.2 (volume-2 / volume-x), MIT. See pixelarticons-LICENSE.txt.
    el.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">' +
      '<path class="bgm-on" d="M13 22h-2v-2H9v-2h2V6H9V4h2V2h2v20Zm-4-4H7v-2h2v2Zm10 0h-4v-2h4v2ZM7 10H5v4h2v2H3V8h4v2Zm14 6h-2V8h2v8Zm-4-2h-2v-4h2v4ZM9 8H7V6h2v2Zm10 0h-4V6h4v2Z"/>' +
      '<path class="bgm-off" d="M13 22h-2v-2H9v-2h2V6H9V4h2V2h2v20Zm-4-4H7v-2h2v2Zm-2-8H5v4h2v2H3V8h4v2Zm10.001 5.224h-2v-2H17v-2h-1.999v-2h2v2H19v2h-1.999v2Zm3.999 0h-2v-2h2v2Zm0-4h-2v-2h2v2ZM9 8H7V6h2v2Z"/>' +
      "</svg>";

    el.addEventListener("click", () => {
      const active = el.getAttribute("aria-pressed") === "true";
      if (active) {
        stopPlayback(true);
      } else {
        writeEnabled(true);
        const target = ensureAudio();
        startPlayback(target.currentTime > 0 ? null : readTime());
      }
    });
    return el;
  }

  function mount() {
    ensureAudio();

    const existing = document.getElementById("bgm-toggle");
    if (existing instanceof HTMLButtonElement) {
      button = existing;
    } else {
      button = createToggleButton();
      const nav = document.querySelector("body.b nav");
      if (nav) {
        const tail = nav.lastElementChild;
        const before = nav.querySelector("#scene-mode") || (tail && !tail.classList.contains("brand") ? tail : null);
        nav.insertBefore(button, before);
      } else {
        document.body.append(button);
      }
    }

    if (isActivelyPlaying()) {
      // Keep the persisted <audio> running untouched across SPA navigation.
      setPressed(true);
    } else if (!fadingOut && readEnabled() && !pendingResume) {
      startPlayback(audio && audio.currentTime > 0 ? null : readTime());
    } else {
      setPressed(false);
    }
  }

  window.addEventListener("pagehide", () => {
    if (audio) writeTime(audio.currentTime);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && audio) writeTime(audio.currentTime);
  });

  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    ensureAudio();
    if (readEnabled()) {
      if (!audio || audio.paused) {
        startPlayback(audio && audio.currentTime > 0 ? null : readTime());
      } else {
        setPressed(true);
      }
    } else if (audio && !audio.paused) {
      stopPlayback(false);
    } else {
      pendingResume = false;
      removeGestureListeners();
      setPressed(false);
    }
  });

  document.addEventListener("astro:after-swap", () => {
    mount();
  });

  document.addEventListener("astro:page-load", () => {
    mount();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mount(), { once: true });
  } else {
    mount();
  }
})();
