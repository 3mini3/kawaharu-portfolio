import { createService } from "./drinks.js";

const agents = [
  { color: "#7dbfff", message: "コードを書きました" },
  { color: "#75dcc1", message: "テストが通りました" },
  { color: "#ffbe86", message: "レビューが終わりました" },
];

// Coordinates in the 480 × 300 counter image, relative to the laptop lid.
function drawLaptop(g, desktop, counter, seconds) {
  g.save();
  g.globalAlpha = 1;
  g.imageSmoothingEnabled = false;
  g.translate(desktop ? 412 : 91, desktop ? 162 : 9);
  function rect(color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  if (!desktop) {
    // The narrow layout has a separate, front-facing desk illustration.
    rect("#30273a", 3, 9, 66, 54);
    rect("#9796a8", 4, 10, 64, 52);
    rect("#171925", 5, 11, 62, 50);
    if (counter.naturalWidth) g.drawImage(counter, 418, 175, 60, 46, 6, 13, 60, 46);
    rect("#30273a", 0, 62, 72, 7);
    rect("#c5c2cc", 1, 62, 70, 5);
    rect("#4a4658", 5, 62, 62, 2);
    rect("#928da0", 29, 65, 14, 2);
  }

  function face(x, y, color, blink) {
    rect(color, x + 1, y, 3, 4);
    rect(color, x, y + 1, 5, 2);
    if (!blink) {
      rect("#182338", x + 1, y + 2, 1, 1);
      rect("#182338", x + 3, y + 2, 1, 1);
    }
  }

  // Each agent types for 2 s, runs its task for 3 s and rests for 4 s.
  const turn = Math.floor(seconds / 3);
  const elapsed = seconds % 3;
  agents.forEach(({ color }, i) => {
    const age = (turn + 3 - i) % 3 * 3 + elapsed;
    const y = 16 + i * 6;
    rect("#17191e", 10, y - 1, 15, 6);
    const lift = age < 2 && Math.floor(age * 5) % 2;
    face(i ? 11 : 12, y - lift, color, age > 5 && age < 5.3);
    rect(age < 5 ? color : "#747884", 18, y + 1, 5, 1);
    rect("#585b64", 18, y + 3, 3, 1);
    if (age >= 2 && age < 5) rect(color, 18, y + 3, 1 + Math.floor((age - 2) * 2), 1);
  });

  const { color } = agents[turn % 3];
  rect("#25272d", 27, 21, 22, 6);
  face(28, 22, color, false);
  rect(color, 35, 24, 8, 1);
  rect(color, 43, 25, 2, 1);
  rect("#34363e", 26, 48, 29, 5);
  const width = Math.floor(Math.min(elapsed / 2, 1) * 23);
  for (let x = 0; x < width; x++) {
    if (x !== 5 && x !== 14) rect(x < 5 ? color : "#c5c9db", 28 + x, 49 + Math.floor(x / 10), 1, 1);
  }
  if (elapsed < 2) rect(color, 29 + width, 48 + Math.floor(width / 10), 1, 3);
  else rect(color, 39 + Math.floor(elapsed * 6) % 3 * 3, 36, 2, 2);
  g.restore();
}

function createSky(canvas) {
  const ctx = canvas.getContext("2d");
  const control = document.querySelector("#motion");
  const steamEl = document.querySelector("#steam");
  const smallEl = document.querySelector("#small-steam");
  const scene = document.querySelector(".cafe-scene");
  const desk = document.querySelector(".desk");
  const insetEl = desk ? desk.querySelector(".desk-stars") : null;
  const note = document.querySelector(".agent-note");
  const counterEl = document.querySelector("#counter");
  if (!ctx || !control || !steamEl || !smallEl || !scene || !desk || !insetEl || !note || !counterEl) {
    return;
  }

  const phi = (Math.sqrt(5) - 1) / 2,
    tau = Math.PI * 2;
  let w = 0,
    h = 0,
    cx = 0,
    cy = 0,
    phase = 0,
    last = 0,
    request = 0,
    playing = false;

  const listeners = new AbortController();
  const { signal } = listeners;

  function resize() {
    if (signal.aborted || !canvas.isConnected) return;
    const scale = Math.max(1.6, innerHeight / 300, innerWidth / 540);
    w = canvas.width = Math.round(innerWidth / scale);
    h = canvas.height = Math.round(innerHeight / scale);

    if (innerWidth <= 900) return;
    const nav = document.querySelector("nav");
    if (!nav || !nav.parentElement) return;
    const x =
      (nav.parentElement.getBoundingClientRect().left * 0.51) / innerWidth;

    const y = 1 - phi - 42 / 300;
    cx = Math.floor(w * x);
    cy = Math.floor(h * y);
  }
  function draw() {
    if (signal.aborted || !canvas.isConnected) return;
    window.drawNightSky(ctx, cx, cy, phase);
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 901px)");
  const steam = steamEl.getContext("2d");
  const small = smallEl.getContext("2d");
  const inset = insetEl.getContext("2d");
  let seconds = 0;
  let visible = true;
  let agentTime = 0;
  let nextNote = 5;
  let hideAt = 0;

  function updateNote() {
    if (signal.aborted || !note.isConnected) return;
    if (agentTime >= nextNote) {
      // Completions occur at 5, 8, 11 … seconds. Skip several between notices.
      const completed = Math.floor((agentTime - 5) / 3);
      const agent = agents[completed % agents.length];
      note.style.setProperty("--agent", agent.color);
      const span = note.querySelector("span");
      if (span) span.textContent = agent.message;
      note.hidden = false;
      hideAt = agentTime + 3.5;
      nextNote = 5 + 3 * (completed + 5 + Math.floor(Math.random() * 5));
    } else if (agentTime >= hideAt && !note.hidden) {
      note.hidden = true;
    }
  }

  const service = createService(steam, small, wide, signal, (g, desktop, backdrop) => {
    drawLaptop(g, desktop, backdrop, agentTime);
  });
  function paint() {
    if (signal.aborted || !canvas.isConnected) return;
    phase = (seconds * tau) / 96;
    if (wide.matches) draw();
    else if (inset && inset.canvas.isConnected) window.drawNightSky(inset, 169, 38, phase);
    service.paint(seconds);
  }
  function tick(now) {
    if (signal.aborted || !canvas.isConnected) {
      request = 0;
      return;
    }
    if (!last || now - last >= 50) {
      if (last) {
        seconds += Math.min(100, now - last) / 1000;
        // Steam limits frame jumps, but notices need real elapsed time.
        agentTime += (now - last) / 1000;
      }
      last = now;
      updateNote();
      paint();
    } else if (service.active) service.paint(seconds);
    request = requestAnimationFrame(tick);
  }
  function sync() {
    if (signal.aborted || !canvas.isConnected) return;
    document.documentElement.style.setProperty("--sky-state", playing ? "running" : "paused");
    service.motion(playing && !document.hidden && !reduced.matches && (wide.matches || visible));
    cancelAnimationFrame(request);
    request = 0;
    last = 0;
    const label = playing ? "アニメーションを停止" : "アニメーションを再生";
    control.setAttribute("aria-label", label);
    control.title = label;
    const path = control.querySelector("path");
    if (path) {
      path.setAttribute(
        "d",
        playing
          ? "M10 20H4V4h6v16Zm8-16v16h-6V4h6Zm-4 2v12h2V6h-2ZM6 18h2V6H6v12Z"
          : "M15 11h-2V9h2zm0 4h-2v-2h2zm-2 2h-2v-2h2zm0-8h-2V7h2zm-2-2H9V5h2zM9 21H7V3h2zm6-8h2v-2h-2zm-6 4h2v2H9z",
      );
    }
    if (playing && !document.hidden && (wide.matches || visible)) {
      request = requestAnimationFrame(tick);
    } else {
      note.hidden = true;
    }
  }
  function layout() {
    if (signal.aborted || !canvas.isConnected) return;
    (wide.matches ? scene.parentNode : desk).append(control);
    (wide.matches ? scene : desk).append(note);
    resize();
    paint();
    sync();
  }
  playing = !reduced.matches;
  control.hidden = false;
  control.onclick = () => {
    playing = !playing;
    sync();
  };
  reduced.addEventListener("change", () => {
    playing = !reduced.matches;
    sync();
  }, { signal });
  document.addEventListener("visibilitychange", sync, { signal });
  window.addEventListener("resize", () => {
    resize();
    paint();
  }, { signal });
  wide.addEventListener("change", layout, { signal });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!signal.aborted && !wide.matches) sync();
  });
  observer.observe(desk);
  document.addEventListener("sky-still", paint, { signal });
  layout();
  document.addEventListener("astro:before-swap", () => {
    listeners.abort();
    observer.disconnect();
    cancelAnimationFrame(request);
    request = 0;
    control.onclick = null;
  }, { once: true });
}

function mountCafe() {
  const canvas = document.querySelector(".cafe-scene canvas");
  if (!canvas || canvas.dataset.mounted) return;
  canvas.dataset.mounted = "true";
  createSky(canvas);
}

if (!window.__kawaharuCafeInit) {
  window.__kawaharuCafeInit = true;
  document.addEventListener("astro:after-swap", mountCafe);
  document.addEventListener("astro:page-load", mountCafe);
}
mountCafe();
