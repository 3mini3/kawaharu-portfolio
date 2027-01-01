export function createSky(canvas, profile) {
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

    const mobile = innerWidth <= 850;
    const x = mobile ? 0.5 : ((innerWidth - 640) * 0.255) / innerWidth;
    const profileHeight = profile.offsetHeight;
    const y = mobile ? ((1 - phi) * profileHeight) / innerHeight : 1 - phi;
    cx = Math.floor(w * x);
    cy = Math.floor(h * y);
    draw();
  }
  function draw() { if(document.documentElement.dataset.scene==="day")return;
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
  function tick(now) {
    if (!playing) return;
    if (now - last >= 50) {
      if (last)
        phase = (phase + (Math.min(100, now - last) * tau) / 96000) % tau;
      draw();
      last = now;
    }
    request = requestAnimationFrame(tick);
  }
  function play(on) {
    document.documentElement.style.setProperty("--sky-state",on?"running":"paused"); playing = on;
    last = 0;
    cancelAnimationFrame(request);
    if (on) request = requestAnimationFrame(tick);
  }
  const observer=new MutationObserver(draw); observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-scene"]}); resize();
  window.addEventListener("resize", resize);
  return {
    play,
    destroy() {
      observer.disconnect(); play(false);
      window.removeEventListener("resize", resize);
    },
  };
}

