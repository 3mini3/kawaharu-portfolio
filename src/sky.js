export function createSky(canvas, profile) {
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

    const mobile = innerWidth <= 850;
    const x = mobile ? 0.5 : ((innerWidth - 640) * 0.255) / innerWidth;
    const profileHeight = profile.offsetHeight;
    // Leave the pole visible above the profile name on narrow screens.
    const y = mobile ? (0.215 * profileHeight) / innerHeight : 1 - phi;
    cx = Math.floor(w * x);
    cy = Math.floor(h * y);
    draw();
  }
  function draw() {
    window.drawNightSky(ctx, cx, cy, phase);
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
  document.addEventListener("sky-still", draw);
  resize();
  window.addEventListener("resize", resize);
  return {
    play,
    destroy() {
      document.removeEventListener("sky-still", draw);
      play(false);
      window.removeEventListener("resize", resize);
    },
  };
}

