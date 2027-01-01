(() => {
  const root = document.documentElement;
  const key = "kawaharu.manualScene";
  const override = () => new URLSearchParams(location.search).get("scene");
  function initialScene() {
    const preview = override();
    if (preview === "day" || preview === "night") return preview;
    try { return sessionStorage.getItem(key) === "day" ? "day" : "night"; }
    catch { return "night"; }
  }
  root.dataset.scene = initialScene();
  document.addEventListener("DOMContentLoaded", () => {
    initDaylight();
    const button = document.createElement("button");
    button.id = "scene-mode";
    button.type = "button";
    // Pixelarticons 2.4.2, MIT. See pixelarticons-LICENSE.txt.
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path class="sun" d="M13 22h-2v-3h2v3Zm-6-3H5v-2h2v2Zm12 0h-2v-2h2v2Zm-4-2H9v-2h6v2Zm-6-2H7V9h2v6Zm8 0h-2V9h2v6ZM5 13H2v-2h3v2Zm17 0h-3v-2h3v2Zm-7-4H9V7h6v2ZM7 7H5V5h2v2Zm12 0h-2V5h2v2Zm-6-2h-2V2h2v3Z"/><path class="moon" d="M18 22H8v-2h10v2ZM8 20H6v-2h2v2Zm12 0h-2v-2h2v2ZM6 18H4v-2h2v2Zm16 0h-2v-4h-2v-2h2v-2h2v8ZM4 16H2V6h2v10Zm14 0h-6v-2h6v2Zm-6-2h-2v-2h2v2Zm-2-2H8V6h2v6ZM6 6H4V4h2v2Zm8-2h-2v2h-2V4H6V2h8v2Z"/></svg>';
    function show(mode) {
      root.dataset.scene = mode;
      button.title = mode === "night" ? "昼に切り替える" : "夜に切り替える";
      button.setAttribute("aria-label",button.title);
    }
    button.addEventListener("click", () => {
      const next = root.dataset.scene === "night" ? "day" : "night";
      show(next);
      try { sessionStorage.setItem(key,next); } catch {}
      if (override()) {
        const url = new URL(location.href);
        url.searchParams.delete("scene");
        try { history.replaceState(history.state,"",url); } catch {}
      }
    });
    const nav = document.querySelector("body.b nav");
    if (nav) nav.insertBefore(button,nav.lastElementChild);
    else document.body.append(button);
    show(root.dataset.scene);
    window.addEventListener("pageshow",e=>{if(e.persisted)show(initialScene())});
  });

  // day-clouds.png: original gradient, six cumulus cells (240x120),
  // then seven cirrus cells (240x40). Coordinates use the 480x300 artwork.
  // Cell, centre, baseline, pixels per second, scale.
  const clouds = [
    [6,  26, 31, 4.15, 1], [7, 396, 24, 3.25, 1],
    [8, 132, 54, 3.75, .86], [9,  48, 80, 2.65, .72],
    [10,342, 69, 4.65, 1], [11,228,125, 1.32, .87],
    [12,145,148, 1.03, .75],
    [4, 279,183, .58, 1], [5, 78,165, .83, .85],
    [0, 163,158, 1.45, .92], [1, 366,139, 1.92, .88],
    [2,   4,112, 2.85, .71], [3, 461,101, 2.27, .79],
  ];
  function drawClouds(ctx, atlas, seconds, w, top, height) {
    const scale = height / 300 * Math.min(1, Math.max(0.5, w / 400));
    for (const [cell, cx, cy, speed, size] of clouds) {
      const thin = cell >= 6;
      const sy = thin ? 660 + Math.floor((cell-6)/2)*40 : 300 + Math.floor(cell/2)*120;
      const sh = thin ? 40 : 120;
      const width = Math.round(240 * size * scale);
      // Wrap only when the entire sprite is outside the window.
      const period = w + width;
      const x = Math.round((cx * w / 480 + width / 2 + seconds * speed * scale) % period - width);
      const y = top + Math.round(cy * height / 300 - (thin ? 15 : 90) * size * scale);
      ctx.drawImage(atlas, cell%2 * 240, sy, 240, sh, x, y, width, Math.round(sh*size*scale));
    }
  }

  // Equinox, 35° N. Project hour angle into a south-facing panorama.
  // Dawn and dusk extend beyond the horizon to include twilight.
  function solarPosition(phase, cafe) {
    const rad = Math.PI / 180;
    const latitude = 35 * rad;
    const stop = cafe ? -54 : 0; // morning light beside the desktop article
    const hour = (phase <= 1 ? -100 + (100 + stop) * phase
      : stop + (100 - stop) * (phase - 1)) * rad;
    const altitude = Math.asin(Math.cos(latitude) * Math.cos(hour)) / rad;
    const azimuth = Math.atan2(Math.sin(hour), Math.sin(latitude) * Math.cos(hour)) / rad;
    return { altitude, fraction: 0.5 + azimuth / (cafe ? 194 : 208) };
  }

  // Small swallows alternate a few quick beats with a longer glide.
  function drawBirds(ctx, seconds, w, desk, cafe) {
    const unit = desk ? 2 : 1;
    const cycle = (seconds + 3) % 26;
    const lead = (w + 110 * unit) * cycle / 15 - 10 * unit;
    if (lead > w + 95 * unit) return;
    ctx.fillStyle = "#244262";
    for (const [i, gap, offset] of [[0,0,0],[1,21,-9],[2,37,5],[3,64,-4]]) {
      const t = seconds + i * 0.47;
      const x = Math.round(lead - unit * (gap + 3 * Math.sin(t)));
      const y = Math.round((desk ? 79 : cafe ? 36 : w < 300 ? 42 : 31) +
        unit * (offset + 6 * Math.sin(t * 1.15) + 3 * Math.sin(t * 0.54)));
      const beat = t % 2.4;
      const tip = beat < 1 ? Math.round(2.5 * Math.cos(beat * Math.PI * 6)) : 2;
      const dot = (dx, dy, n = 1) => ctx.fillRect(x + dx * unit, y + dy * unit, n * unit, unit);
      dot(-1,0,3);
      for (const side of [-1,1]) {
        for (let j = 1; j <= (i === 0 ? 5 : 4); j++) {
          dot(j * side, -Math.round(tip * j / 5 + Math.sin(j * Math.PI / 5)));
        }
      }
    }
  }

  async function initDaylight() {
    const canvases = [...document.querySelectorAll(".daylight")];
    if (!canvases.length) return;
    const image = new Image(), land = new Image();
    image.src = "/day-clouds.png";
    land.src = "/day-land.png";
    await Promise.all([image.decode(), land.decode()]);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const target = () => root.dataset.scene === "day" ? 1 : 0;
    let phase = target(), seconds = 0, last = 0, frame;
    const visible = new Set();
    function paint(canvas) {
      const w = canvas.width, h = canvas.height;
      const ctx = canvas.getContext("2d");
      const cafe = canvas.parentNode.matches(".cafe-scene");
      const desk = canvas.parentNode.matches(".desk");
      const mobile = !desk && !cafe && innerWidth <= 850;
      const { altitude, fraction } = solarPosition(phase, cafe);
      const light = Math.max(0, Math.min(1, (altitude + 8) / 29));
      canvas.style.opacity = Math.min(1, light * 1.6);
      if (!light) return;
      ctx.imageSmoothingEnabled = false;
      const height = desk ? 450 : 300;
      const top = desk ? -45 : cafe ? -42 : 0;
      ctx.drawImage(image, 0, 0, 480, 300, 0, top, w, height);
      const warmth = Math.sin(Math.PI * Math.min(1, (altitude + 10) / 38));
      if (warmth > 0) {
        const dusk = ctx.createLinearGradient(0, 0, 0, 210);
        dusk.addColorStop(0, "#49356d");
        dusk.addColorStop(0.55, "#ff9474");
        dusk.addColorStop(1, "#ffe4a2");
        ctx.globalAlpha = warmth * 0.86;
        ctx.fillStyle = dusk;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }

      const x = Math.round(w * fraction);
      const horizon = desk ? 265 : cafe ? 188 : 230;
      const noon = desk ? 51 : cafe ? -20 : mobile ? 30 : 23;
      const y = Math.round(horizon - (horizon - noon) * altitude / 55);
      const radius = desk ? 19 : mobile ? 10 : 12;
      const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 5);
      glow.addColorStop(0, "#fff7b7cc");
      glow.addColorStop(0.36, "#fff4ac55");
      glow.addColorStop(1, "#fff0ae00");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      for (let r = radius + 2; r >= radius; r -= 2) {
        ctx.fillStyle = r > radius ? "#ffea9280" : "rgb(255," + (253 - 8 * warmth) + "," + (224 - 55 * warmth) + ")";
        for (let i = -r; i <= r; i++) {
          const dx = Math.floor(Math.sqrt((r + 0.35) ** 2 - i * i));
          ctx.fillRect(x - dx, y + i, 2 * dx + 1, 1);
        }
      }
      // Let the rising or setting sun shine through the cloud banks.
      ctx.globalAlpha = 1 - 0.85 * warmth;
      drawClouds(ctx, image, seconds, w, top, height);
      ctx.globalAlpha = light;
      drawBirds(ctx, seconds, w, desk, cafe);
      ctx.globalAlpha = 1;
      const cropped = mobile && !document.body.classList.contains("clear");
      const landH = cropped ? 254 : height;
      const landW = mobile ? Math.max(w, Math.round(landH * 1.6)) : w;
      ctx.drawImage(land, Math.round((w - landW) * (cropped ? 0.86 : 0.69)),
        desk ? -90 : top, landW, landH);
      if (warmth > 0) {
        ctx.fillStyle = "rgba(235,106,63," + warmth * 0.16 + ")";
        ctx.fillRect(0, 0, w, h);
      }
    }

    function update(now) {
      const state = root.style.getPropertyValue("--sky-state");
      const moving = !document.hidden && (state ? state === "running" : !reduced.matches);
      const dt = last ? Math.min(100, now - last) : 0;
      // Advance only east to west, even when clicked again mid-flight.
      // Phase 0 = dawn, 1 = day, 2 = dusk. Reset only below the horizon.
      if (!moving || reduced.matches || !visible.size) phase = target();
      else if (phase !== target()) {
        const duration = phase < 1 ? 2600 : 3000;
        phase = Math.min(phase < 1 ? 1 : 2, phase + dt / duration);
        if (phase === 2) phase = 0;
      }
      if (moving) seconds += dt / 1000;
      for (const canvas of visible) paint(canvas);
      last = now;
      if (moving && visible.size && (target() || phase))
        frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      if (now - last >= (phase === target() ? 50 : 16)) update(now);
      else frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      update(performance.now());
    }
    const resize = new ResizeObserver(entries => {
      for (const { target: canvas, contentRect: rect } of entries) {
        if (!rect.height) continue;
        canvas.height = 300;
        canvas.width = Math.round(300 * rect.width / rect.height);
      }
      sync();
    });
    const viewport = new IntersectionObserver(entries => {
      for (const entry of entries)
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      sync();
    });
    for (const canvas of canvases) {
      resize.observe(canvas);
      viewport.observe(canvas);
    }
    new MutationObserver(sync).observe(root, { attributes:true, attributeFilter:["data-scene","style"] });
    new MutationObserver(sync).observe(document.body, { attributes:true, attributeFilter:["class"] });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
  }
})();
