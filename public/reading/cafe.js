function createSky(canvas) {
  const ctx = canvas.getContext("2d");
  const phi = (Math.sqrt(5) - 1) / 2,
    tau = Math.PI * 2;
  let seed = 9024;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = Array.from({ length: 2600 }, () => ({
    r: Math.sqrt(random()) * 0.92,
    a: tau * random(),
    light: random() ** 4,
    arc: 0.12 + random() * 0.68,
  }));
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
    ctx.clearRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 14);
    glow.addColorStop(0, "#bbf3ff99");
    glow.addColorStop(1, "#88bcff00");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 14, cy - 14, 28, 28);
    ctx.fillStyle = "#d3efff";
    for (const star of stars) {
      const r = star.r * Math.max(w, h) * (0.7 + 0.3 * star.r),
        a = star.a - phase;
      const len = star.light < 0.04 ? 0 : star.arc * (0.07 + 0.93 * star.light),
        steps = Math.ceil(r * len * 1.3);
      const x0 = cx + r * Math.cos(a),
        y0 = cy + r * Math.sin(a);
      if (x0 < -steps || x0 > w + steps || y0 < -steps || y0 > h + steps)
        continue;
      let px = -1,
        py = -1;
      for (let i = 0; i <= steps; i++) {
        const f = steps ? i / steps : 0;
        const x = Math.round(cx + r * Math.cos(a + f * len)),
          y = Math.round(cy + r * Math.sin(a + f * len));
        if (x === px && y === py) continue;
        px = x;
        py = y;
        ctx.globalAlpha =
          i === 0
            ? 0.32 + 0.66 * star.light
            : (0.08 + 0.55 * star.light) * (1 - f) ** 1.3;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = "#fff9d9";
    for (let i = -5; i <= 5; i++) {
      ctx.globalAlpha = 1 / (1 + Math.abs(i) * 0.75);
      ctx.fillRect(cx + i, cy, 1, 1);
      ctx.fillRect(cx, cy + i, 1, 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillRect(cx - 1, cy, 3, 1);
    ctx.fillRect(cx, cy - 1, 1, 3);
  }
  const control = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 901px)");
  const steam = document.querySelector("#steam").getContext("2d");
  const small = document.querySelector("#small-steam").getContext("2d");
  const scene = document.querySelector(".cafe-scene");
  const desk = document.querySelector(".desk");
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
    if (wide.matches && document.documentElement.dataset.scene!=="day") {
      phase = (seconds * tau) / 96;
      draw();
    }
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
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:["data-scene"]}); layout();
}
createSky(document.querySelector(".cafe-scene canvas"));

