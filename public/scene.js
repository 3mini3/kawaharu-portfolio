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
  // Match the wall to the interpolated landscape bounds, so the oak frame
  // stays attached even when the viewport and the painting have different ratios.
  function paintingTransform() {
    const painting = document.querySelector(".landscape");
    if (!painting) return "";
    const { x, y, width, height } = painting.getBoundingClientRect();
    if (x >= innerWidth || x + width <= 0 || !width || !height) return "";
    const scale = Math.max(innerWidth / width, innerHeight / height);
    const left = (innerWidth - width * scale) / 2;
    const top = (innerHeight - height * scale) / 2;
    return JSON.stringify({
      wall: `translate(${left - x * scale}px,${top - y * scale}px) scale(${scale})`,
      painting: `translate(${x}px,${y}px)`,
      view: `translate(${left}px,${top}px) scale(${scale})`,
      width: width + "px", height: height + "px",
    });
  }
  const zoomKey = "kawaharu.paintingTransform";
  window.addEventListener("pageswap", e => {
    if (!e.viewTransition || !document.querySelector(".museum")) return;
    try { sessionStorage.setItem(zoomKey, paintingTransform()); } catch {}
  });
  window.addEventListener("pagereveal", e => {
    const transition = e.viewTransition;
    if (!transition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = window.navigation?.activation?.from?.url;
    if (!from) return;
    const entering = new URL(from).pathname === "/";
    const leaving = location.pathname === "/" && new URL(from).pathname.startsWith("/works/");
    if (!entering && !leaving) return;
    let transform;
    try { transform = entering ? paintingTransform() : sessionStorage.getItem(zoomKey); } catch {}
    if (!transform) return;
    let geometry;
    try { geometry = JSON.parse(transform); } catch { return; }
    for (const [name, value] of Object.entries(geometry)) root.style.setProperty("--zoom-" + name, value);
    root.dataset.zoom = entering ? "out" : "in";
    transition.finished.finally(() => {
      delete root.dataset.zoom;
      for (const name in geometry) root.style.removeProperty("--zoom-" + name);
    });
  });
  // One clock for the pole, rotating trails and the painted Milky Way.
  const fullNight = 8500;
  let darkMs = root.dataset.scene === "night" ? fullNight : 0;
  function fade(start, end, time = darkMs) {
    const t = Math.min(1, Math.max(0, (time - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }
  const tau = 2 * Math.PI;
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

  const empty = new WeakSet();
  window.drawNightSky = (ctx, cx, cy, phase) => {
    const {width: w, height: h} = ctx.canvas;
    const pole = fade(450, 1500);
    if (!pole && empty.has(ctx)) return;
    ctx.clearRect(0, 0, w, h);
    if (!pole) {
      empty.add(ctx);
      return;
    }
    empty.delete(ctx);
    ctx.globalAlpha = pole;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 14);
    glow.addColorStop(0, "#bbf3ff99");
    glow.addColorStop(1, "#88bcff00");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 14, cy - 14, 28, 28);
    ctx.fillStyle = "#d3efff";
    for (const star of stars) {
      if (darkMs <= 1800) break;
      const delay = 1800 + (1 - star.light) * 1450;
      const strength = fade(delay, delay + 1250);
      if (!strength) continue;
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
          strength * (i === 0
            ? 0.32 + 0.66 * star.light
            : (0.08 + 0.55 * star.light) * (1 - f) ** 1.3);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = "#fff9d9";
    for (let i = -5; i <= 5; i++) {
      ctx.globalAlpha = pole / (1 + Math.abs(i) * 0.75);
      ctx.fillRect(cx + i, cy, 1, 1);
      ctx.fillRect(cx, cy + i, 1, 1);
    }
    ctx.globalAlpha = pole;
    ctx.fillRect(cx - 1, cy, 3, 1);
    ctx.fillRect(cx, cy - 1, 1, 3);
    ctx.globalAlpha = 1;
  };

  document.addEventListener("DOMContentLoaded", () => {
    root.dataset.mode = root.dataset.scene;
    const museum = document.body.classList.contains("museum");
    if (museum) root.style.setProperty("--sky-state", "paused");
    initDaylight();
    // Keep URL previews local to this visit, without writing a manual preference.
    const links = document.querySelectorAll(".museum header a, .museum .exhibit, .museum .portal, .museum article footer a, .info [aria-labelledby=works] a");
    function previewLinks(mode) {
      for (const link of links) {
        const url = new URL(link.href);
        if (mode) url.searchParams.set("scene", mode);
        else url.searchParams.delete("scene");
        link.href = url.href;
      }
    }
    if (override()) previewLinks(root.dataset.scene);
    const button = document.createElement("button");
    button.id = "scene-mode";
    button.type = "button";
    // Pixelarticons 2.4.2, MIT. See pixelarticons-LICENSE.txt.
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path class="sun" d="M13 22h-2v-3h2v3Zm-6-3H5v-2h2v2Zm12 0h-2v-2h2v2Zm-4-2H9v-2h6v2Zm-6-2H7V9h2v6Zm8 0h-2V9h2v6ZM5 13H2v-2h3v2Zm17 0h-3v-2h3v2Zm-7-4H9V7h6v2ZM7 7H5V5h2v2Zm12 0h-2V5h2v2Zm-6-2h-2V2h2v3Z"/><path class="moon" d="M18 22H8v-2h10v2ZM8 20H6v-2h2v2Zm12 0h-2v-2h2v2ZM6 18H4v-2h2v2Zm16 0h-2v-4h-2v-2h2v-2h2v8ZM4 16H2V6h2v10Zm14 0h-6v-2h6v2Zm-6-2h-2v-2h2v2Zm-2-2H8V6h2v6ZM6 6H4V4h2v2Zm8-2h-2v2h-2V4H6V2h8v2Z"/></svg>';
    function show(mode) {
      root.dataset.mode = mode;
      if (museum) root.dataset.scene = mode;
      button.title = mode === "night" ? "昼に切り替える" : "夜に切り替える";
      button.setAttribute("aria-label",button.title);
    }
    button.addEventListener("click", () => {
      const next = root.dataset.mode === "night" ? "day" : "night";
      show(next);
      try { sessionStorage.setItem(key,next); } catch {}
      if (override()) {
        previewLinks(null);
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
  // Milliseconds from first light in the clouds, indexed by atlas cell.
  // Fine cirrus appear first, followed by the distant and near cumulus.
  const cloudDelay = [2950, 3620, 4050, 4720, 2200, 2680, 0, 480, 780, 1510, 1150, 1860, 2030];
  const fullClouds = 7500;
  function drawClouds(ctx, atlas, seconds, w, top, height, cloudMs) {
    const opacity = ctx.globalAlpha;
    const scale = height / 300 * Math.min(1, Math.max(0.5, w / 400));
    for (const [cell, cx, cy, speed, size] of clouds) {
      const thin = cell >= 6;
      const start = cloudDelay[cell];
      const alpha = fade(start, start + (thin ? 2100 : 2780), cloudMs);
      if (!alpha) continue;
      ctx.globalAlpha = opacity * alpha;
      const sy = thin ? 660 + Math.floor((cell-6)/2)*40 : 300 + Math.floor(cell/2)*120;
      const sh = thin ? 40 : 120;
      const width = Math.round(240 * size * scale);
      // Wrap only when the entire sprite is outside the window.
      const period = w + width;
      const x = Math.round((cx * w / 480 + width / 2 + seconds * speed * scale) % period - width);
      const y = top + Math.round(cy * height / 300 - (thin ? 15 : 90) * size * scale);
      ctx.drawImage(atlas, cell%2 * 240, sy, 240, sh, x, y, width, Math.round(sh*size*scale));
    }
    ctx.globalAlpha = opacity;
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

  // Match the coarser Aseprite mountain layers without changing the home sky.
  window.pixelatePainting = ctx => {
    const tile = document.createElement("canvas");
    tile.width = 160;
    tile.height = 100;
    const small = tile.getContext("2d");
    small.imageSmoothingEnabled = false;
    small.drawImage(ctx.canvas, 0, 0, 160, 100);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tile, 0, 0, ctx.canvas.width, ctx.canvas.height);
  };

  async function initDaylight() {
    const canvases = [...document.querySelectorAll(".daylight")];
    if (!canvases.length) return;
    const image = new Image(), land = new Image();
    image.src = "/day-clouds.png";
    land.src = "/day-land.png";
    await Promise.all([image.decode(), land.decode()]);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const target = () => root.dataset.mode === "day" ? 1 : 0;
    let phase = target(), seconds = 0, last = 0, frame;
    let dawnMs = 0, cloudMs = target() ? fullClouds : 0;
    const visible = new Set();
    function paint(canvas) {
      const w = canvas.width, h = canvas.height;
      const ctx = canvas.getContext("2d");
      const cafe = canvas.parentNode.matches(".cafe-scene");
      const desk = canvas.parentNode.matches(".desk");
      const mobile = !desk && !cafe && !canvas.closest(".landscape") && innerWidth <= 850;
      const { altitude, fraction } = solarPosition(phase, cafe);
      const light = Math.max(0, Math.min(1, (altitude + 8) / 29));
      const prelight = 0.33 * fade(0, fullNight, dawnMs);
      const opacity = Math.min(1, prelight + (1 - prelight) * light * 1.6);
      canvas.style.opacity = opacity;
      if (!opacity) return;
      ctx.imageSmoothingEnabled = false;
      const height = desk ? 450 : 300;
      const top = desk ? -45 : cafe ? -42 : 0;
      ctx.drawImage(image, 0, 0, 480, 300, 0, top, w, height);
      const warmth = Math.max(prelight * 1.7 * (1 - light),
        Math.sin(Math.PI * Math.min(1, (altitude + 10) / 38)));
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
      drawClouds(ctx, image, seconds, w, top, height, cloudMs);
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
      if (canvas.closest(".landscape")) window.pixelatePainting(ctx);
    }

    function update(now) {
      const state = root.style.getPropertyValue("--sky-state");
      const moving = !document.hidden && (state ? state === "running" : !reduced.matches);
      const dt = last ? Math.min(100, now - last) : 0;
      const previous = darkMs;
      const day = target();
      const instant = !moving || reduced.matches || !visible.size;
      if (instant) {
        phase = day;
        darkMs = day ? 0 : fullNight;
        dawnMs = 0;
        cloudMs = day ? fullClouds : 0;
      } else if (phase === 0 && (!day || darkMs > 0)) {
        // Run the same stellar clock backwards at dawn. Repeated clicks
        // reverse the fade in place without moving the sun backwards.
        darkMs = day ? Math.max(0, darkMs - dt) : Math.min(fullNight, darkMs + dt);
        dawnMs = day ? Math.min(fullNight, dawnMs + dt) : Math.max(0, dawnMs - dt);
        if (day && darkMs < 1600) cloudMs += dt;
        if (!day) cloudMs = Math.max(0, cloudMs - dt);
      } else {
        // Advance only east to west. Reset below the western horizon.
        if (phase !== day) {
          const duration = phase < 1 ? 2600 : 3000;
          phase = Math.min(phase < 1 ? 1 : 2, phase + dt / duration);
        }
        if (phase >= 1) dawnMs = 0;
        if (phase <= 1) cloudMs = Math.min(fullClouds, cloudMs + dt);
        else cloudMs = Math.min(cloudMs, fullClouds * (2 - phase));
        if (phase === 2) phase = 0;
      }
      // Keep night text legible while the stars are still visible.
      const theme = day && phase > 0 ? "day" : "night";
      if (root.dataset.scene !== theme) root.dataset.scene = theme;
      const galaxy = fade(3100, fullNight);
      if (previous !== darkMs || !last) {
        document.body.style.setProperty("--galaxy", galaxy);
        if (!moving || reduced.matches) document.dispatchEvent(new Event("sky-still"));
      }
      if (moving && phase > 0) seconds += dt / 1000;
      for (const canvas of visible) paint(canvas);
      last = now;
      if (moving && visible.size && (target() || phase || darkMs < fullNight))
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
    new MutationObserver(sync).observe(root, { attributes:true, attributeFilter:["data-mode","style"] });
    new MutationObserver(sync).observe(document.body, { attributes:true, attributeFilter:["class"] });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
  }
})();
