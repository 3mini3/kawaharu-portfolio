function createSky(canvas) {
  const ctx = canvas.getContext("2d");
  const phi = (Math.sqrt(5) - 1) / 2,
    tau = Math.PI * 2;
  let w,
    h,
    cx,
    cy,
    phase = 0,
    last = 0,
    request,
    playing = false;
  function resize() {
    const scale = Math.max(1.6, innerHeight / 300, innerWidth / 540);
    w = canvas.width = Math.round(innerWidth / scale);
    h = canvas.height = Math.round(innerHeight / scale);

    if (innerWidth <= 900) return;
    const x =
      (document.querySelector("nav").parentElement.getBoundingClientRect()
        .left *
        0.51) /
      innerWidth;

    const y = 1 - phi - 42 / 300;
    cx = Math.floor(w * x);
    cy = Math.floor(h * y);
  }
  function draw() {
    window.drawNightSky(ctx, cx, cy, phase);
  }
  const control = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 901px)");
  const steam = document.querySelector("#steam").getContext("2d");
  const small = document.querySelector("#small-steam").getContext("2d");
  const scene = document.querySelector(".cafe-scene");
  const desk = document.querySelector(".desk");
  const inset = desk.querySelector(".desk-stars").getContext("2d");
  let seconds = 0;
  let visible = true;

  function vapor() {
    const desktop = wide.matches;
    const g = desktop ? steam : small;
    const height = desktop ? 26 : 19;
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.fillStyle = "#fff1d5";
    for (let i = 0; i < 2; i++) {
      const base = desktop ? 45 + 8 * i : 176 + 9 * i;
      for (let y = 0; y < height; y++) {
        const f = y / height;
        const wave = y * 0.26 - seconds * 1.45 + i * 2.1;
        const drift =
          (1 + 2 * f) * Math.sin(wave) + f * 2 * Math.sin(seconds * 0.8 + i);
        g.globalAlpha =
          (desktop ? 0.47 : 0.88) *
          (1 - f ** 1.5) *
          (0.76 + 0.24 * Math.sin(wave * 0.8));
        g.fillRect(
          Math.round(base + drift),
          (desktop ? 199 : 45) - y,
          desktop ? 1 : 2,
          1,
        );
      }
    }
  }
  function paint() {
    phase = (seconds * tau) / 96;
    if (wide.matches) draw();
    else window.drawNightSky(inset, 169, 38, phase);
    vapor();
  }
  function tick(now) {
    if (!last || now - last >= 50) {
      if (last) seconds += Math.min(100, now - last) / 1000;
      last = now;
      paint();
    }
    request = requestAnimationFrame(tick);
  }
  function sync() {document.documentElement.style.setProperty("--sky-state",playing?"running":"paused");
    cancelAnimationFrame(request);
    last = 0;
    const label = playing ? "アニメーションを停止" : "アニメーションを再生";
    control.setAttribute("aria-label", label);
    control.title = label;
    control
      .querySelector("path")
      .setAttribute(
        "d",
        playing ? "M10 20H4V4h6v16Zm8-16v16h-6V4h6Zm-4 2v12h2V6h-2ZM6 18h2V6H6v12Z" : "M15 11h-2V9h2zm0 4h-2v-2h2zm-2 2h-2v-2h2zm0-8h-2V7h2zm-2-2H9V5h2zM9 21H7V3h2zm6-8h2v-2h-2zm-6 4h2v2H9z",
      );
    if (playing && !document.hidden && (wide.matches || visible))
      request = requestAnimationFrame(tick);
  }
  function layout() {
    (wide.matches ? scene.parentNode : desk).append(control);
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
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("resize", () => {
    resize();
    paint();
  });
  wide.addEventListener("change", layout);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!wide.matches) sync();
  }).observe(desk);
  document.addEventListener("sky-still", paint);
  layout();
}
createSky(document.querySelector(".cafe-scene canvas"));

