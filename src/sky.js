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
    request = 0,
    playing = false,
    destroyed = false;
  function resize() {
    if (destroyed || !canvas.isConnected) return;
    const scale = Math.max(1.6, innerHeight / 300, innerWidth / 540);
    w = canvas.width = Math.round(innerWidth / scale);
    h = canvas.height = Math.round(innerHeight / scale);

    const mobile = innerWidth <= 850;
    const x = mobile ? 0.5 : ((innerWidth - 640) * 0.255) / innerWidth;
    const profileHeight = profile ? profile.offsetHeight : 0;
    // Leave the pole visible above the profile name on narrow screens.
    const y = mobile ? (0.215 * profileHeight) / innerHeight : 1 - phi;
    cx = Math.floor(w * x);
    cy = Math.floor(h * y);
    draw();
  }
  function draw() {
    if (destroyed || !canvas.isConnected) return;
    window.drawNightSky(ctx, cx, cy, phase);
  }
  function tick(now) {
    if (destroyed || !playing || !canvas.isConnected) {
      request = 0;
      return;
    }
    if (now - last >= 50) {
      if (last)
        phase = (phase + (Math.min(100, now - last) * tau) / 96000) % tau;
      draw();
      last = now;
    }
    request = requestAnimationFrame(tick);
  }
  function play(on) {
    if (destroyed || !canvas.isConnected) return;
    document.documentElement.style.setProperty("--sky-state", on ? "running" : "paused");
    playing = on;
    last = 0;
    cancelAnimationFrame(request);
    request = 0;
    if (on) request = requestAnimationFrame(tick);
  }
  document.addEventListener("sky-still", draw);
  resize();
  window.addEventListener("resize", resize);
  return {
    play,
    destroy() {
      destroyed = true;
      playing = false;
      cancelAnimationFrame(request);
      request = 0;
      document.removeEventListener("sky-still", draw);
      window.removeEventListener("resize", resize);
    },
  };
}
