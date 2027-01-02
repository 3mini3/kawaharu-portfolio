export function createSky(canvas, profile) {
  const ctx = canvas.getContext("2d");
  const phi = (Math.sqrt(5) - 1) / 2,
    tau = Math.PI * 2;
  let w,
    h,
    cx,
    cy,
    phase = typeof window.__kawaharuSkyPhase === "number" ? window.__kawaharuSkyPhase : 0,
    last = 0,
    request = 0,
    playing = false,
    destroyed = false;
  function measure() {
    if (typeof window.measureHomeSky === "function") {
      return window.measureHomeSky(canvas, profile);
    }
    const vw = canvas.clientWidth || innerWidth;
    const vh = canvas.clientHeight || innerHeight;
    const scale = Math.max(1.6, vh / 300, vw / 540);
    const nextW = Math.max(1, Math.round(vw / scale));
    const nextH = Math.max(1, Math.round(vh / scale));
    const mobile = matchMedia("(max-width: 850px)").matches;
    const x = mobile ? 0.5 : ((vw - 640) * 0.255) / vw;
    const profileHeight = profile ? profile.offsetHeight : 0;
    // Leave the pole visible above the profile name on narrow screens.
    const y = mobile ? (0.215 * profileHeight) / vh : 1 - phi;
    return {
      w: nextW,
      h: nextH,
      cx: Math.floor(nextW * x),
      cy: Math.floor(nextH * y),
    };
  }
  let hasDrawn = false;
  function resize() {
    if (destroyed || !canvas.isConnected) return;
    const next = measure();
    if (hasDrawn && next.w === w && next.h === h && next.cx === cx && next.cy === cy) return;
    w = next.w;
    h = next.h;
    cx = next.cx;
    cy = next.cy;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    hasDrawn = true;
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
      if (last) {
        phase = (phase + (Math.min(100, now - last) * tau) / 96000) % tau;
        window.__kawaharuSkyPhase = phase;
      }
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
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  if (ro) {
    ro.observe(canvas);
    if (profile) ro.observe(profile);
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
      if (ro) ro.disconnect();
      document.removeEventListener("sky-still", draw);
      window.removeEventListener("resize", resize);
    },
  };
}
