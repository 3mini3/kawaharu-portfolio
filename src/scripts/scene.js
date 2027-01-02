// Optimized runtime for day/night sky transitions, star trails, moon phase, and view-transition zoom.
// Initial theme attributes/CSS vars are set synchronously by SceneRuntime.astro's inline <head> script.
(() => {
  if (window.__kawaharuSceneInit) return;
  window.__kawaharuSceneInit = true;

  const root = document.documentElement;
  const key = "kawaharu.manualScene";
  const zoomKey = "kawaharu.paintingTransform";
  const zoomProps = [
    "--zoom-wall",
    "--zoom-painting",
    "--zoom-view",
    "--zoom-width",
    "--zoom-height",
  ];

  const override = (search = location.search) => new URLSearchParams(search).get("scene");
  function initialScene(search = location.search) {
    const preview = override(search);
    if (preview === "day" || preview === "night") return preview;
    try { return sessionStorage.getItem(key) === "day" ? "day" : "night"; }
    catch { return "night"; }
  }
  const initial = root.dataset.scene || initialScene();
  root.dataset.scene = initial;
  root.dataset.mode = root.dataset.mode || initial;

  // Remember each menu independently across the café, home and museum.
  const menus = { day: ["coffee", "tea"], night: ["champagne", "wine"] };
  const drinks = {};
  function selectDrink(mode, advance = false, targetRoot = root, search = location.search) {
    const storageKey = key + ".drink." + mode;
    const menu = menus[mode];
    let last = drinks[mode];
    try { last = sessionStorage.getItem(storageKey) ?? last; } catch {}
    const choice = advance && last === menu[0] ? menu[1]
      : !advance && menu.includes(last) ? last : menu[0];
    targetRoot.dataset.drink = drinks[mode] = choice;
    if (advance || !override(search)) {
      try { sessionStorage.setItem(storageKey, choice); } catch {}
    }
  }
  selectDrink(initial);

  function smoothstep(start, end, value) {
    const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }
  function applyTheme(p, targetRoot = root) {
    const clamped = Math.min(1, Math.max(0, p));
    const ink = smoothstep(0.42, 0.58, clamped);
    const twilight = Math.sin(Math.PI * clamped);
    targetRoot.style.setProperty("--day", clamped.toFixed(4));
    targetRoot.style.setProperty("--day-pct", (clamped * 100).toFixed(2) + "%");
    targetRoot.style.setProperty("--ink-day", ink.toFixed(4));
    targetRoot.style.setProperty("--ink-day-pct", (ink * 100).toFixed(2) + "%");
    targetRoot.style.setProperty("--twilight", twilight.toFixed(4));
  }
  applyTheme(initial === "day" ? 1 : 0);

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

  function clearZoom() {
    delete root.dataset.zoom;
    for (const prop of zoomProps) root.style.removeProperty(prop);
  }

  function applyZoomGeometry(direction, geometry, transition) {
    if (!geometry) return;
    for (const [name, value] of Object.entries(geometry)) {
      root.style.setProperty("--zoom-" + name, value);
    }
    root.dataset.zoom = direction;
    const finished = transition?.finished;
    if (finished && typeof finished.finally === "function") {
      finished.finally(clearZoom);
    } else {
      setTimeout(clearZoom, 1500);
    }
  }

  // MPA cross-document fallback (used only if a full page load triggers a transition).
  window.addEventListener("pageswap", e => {
    if (!e.viewTransition || !document.querySelector(".museum")) return;
    try { sessionStorage.setItem(zoomKey, paintingTransform()); } catch {}
  });
  window.addEventListener("pagereveal", e => {
    const transition = e.viewTransition;
    if (!transition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = window.navigation?.activation?.from?.url;
    if (!from) return;
    const entering = new URL(from).pathname === "/" && location.pathname.startsWith("/works/");
    const leaving = location.pathname === "/" && new URL(from).pathname.startsWith("/works/");
    if (!entering && !leaving) return;
    let transform;
    try { transform = entering ? paintingTransform() : sessionStorage.getItem(zoomKey); } catch {}
    if (!transform) return;
    let geometry;
    try { geometry = JSON.parse(transform); } catch { return; }
    applyZoomGeometry(entering ? "out" : "in", geometry, transition);
  });

  // One clock for the pole, rotating trails and the painted Milky Way.
  const fullNight = 4600;
  const sunriseLag = 450;
  const ridgeTime = 1900;
  const sunsetDuration = 2450;
  const starDelay = 1100;
  let darkMs = root.dataset.scene === "night" ? fullNight : 0;
  function fade(start, end, time = darkMs) {
    const t = Math.min(1, Math.max(0, (time - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }
  const tau = 2 * Math.PI;
  const phi = (Math.sqrt(5) - 1) / 2;
  if (typeof window.__kawaharuSkyPhase !== "number") {
    window.__kawaharuSkyPhase = 0;
  }
  let seed = 9024;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = Array.from({ length: 2600 }, () => {
    const r = Math.sqrt(random()) * 0.92;
    const a = tau * random();
    const light = random() ** 4;
    const arc = 0.12 + random() * 0.68;
    const delay = 550 + (1 - light) * 1650;
    const len = light < 0.04 ? 0 : arc * (0.07 + 0.93 * light);
    return {
      rScale: r * (0.7 + 0.3 * r),
      a,
      delay,
      len,
      headAlpha: 0.32 + 0.66 * light,
      tailBase: 0.08 + 0.55 * light,
    };
  });

  // Mean lunar age from the 2000-01-06 18:15 UTC new moon (NASA RP 1349).
  // Round to eighths, including the wrap from waning crescent to new moon.
  function lunarPhase(now) {
    const month = 29.530588 * 86400000;
    const elapsed = now - Date.UTC(2000, 0, 6, 18, 15);
    const age = ((elapsed % month) + month) % month;
    return Math.round(8 * age / month) % 8;
  }
  let moonPhase = lunarPhase(Date.now());
  const moonSpriteCache = new Map();
  function refreshMoon() {
    const next = lunarPhase(Date.now());
    if (next === moonPhase) return;
    moonPhase = next;
    moonSpriteCache.clear();
    document.dispatchEvent(new Event("sky-still"));
  }
  // Also refresh paused scenes and pages restored from the back-forward cache.
  setInterval(refreshMoon, 60000);
  window.addEventListener("pageshow", refreshMoon);
  document.addEventListener("visibilitychange", refreshMoon);

  function getMoonSprite(phaseIndex, radius) {
    const cacheKey = phaseIndex + ":" + radius;
    const cached = moonSpriteCache.get(cacheKey);
    if (cached) return cached;
    const size = 6 * radius;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const mctx = off.getContext("2d");
    mctx.translate(3 * radius, 3 * radius);
    // Mirror the lit edge after full moon, as seen from Japan.
    if (phaseIndex > 4) {
      mctx.translate(1, 0);
      mctx.scale(-1, 1);
    }
    const phase = Math.min(phaseIndex, 8 - phaseIndex);
    const lit = (1 - Math.cos(tau * phase / 8)) / 2;
    if (phaseIndex !== 0) {
      mctx.globalAlpha = 0.5 + 0.5 * lit;
      const glow = mctx.createRadialGradient(0, 0, 0, 0, 0, radius * 3);
      glow.addColorStop(0, "#fff5c97a");
      glow.addColorStop(0.45, "#c7e8ff32");
      glow.addColorStop(1, "#a9dfff00");
      mctx.fillStyle = glow;
      mctx.fillRect(-3 * radius, -3 * radius, size, size);
    }
    mctx.globalAlpha = 1;
    // Sample the tilted phase in lunar coordinates, keeping the disk on the pixel grid.
    const cos = Math.cos(Math.PI / 6);
    const sin = phaseIndex > 4 ? -0.5 : 0.5;
    const radiusSquared = (radius + 0.3) ** 2;
    for (let row = -radius; row <= radius; row++) {
      const edge = Math.floor(Math.sqrt(radiusSquared - row ** 2));
      let wasLit = false;
      for (let col = -edge; col <= edge; col++) {
        const u = col * cos + row * sin;
        const v = row * cos - col * sin;
        const boundary = (1 - 2 * lit) * Math.sqrt(radiusSquared - v ** 2);
        const isLit = u > boundary;
        mctx.fillStyle = !isLit ? "#101d40" : wasLit ? "#fffbe2" : "#ffe7a9";
        mctx.fillRect(col, row, 1, 1);
        wasLit = isLit;
      }
    }
    moonSpriteCache.set(cacheKey, off);
    return off;
  }

  // The moon shares the stars' clock, terrain masks and pause state.
  function drawMoon(ctx, poleY) {
    const alpha = fade(2200, 4100);
    if (!alpha || !ctx.canvas.isConnected) return;
    const { canvas } = ctx;
    const { width: w, height: h } = canvas;
    const inset = canvas.classList.contains("desk-stars");
    const painting = Boolean(canvas.parentElement && canvas.parentElement.matches(".landscape"));
    const mobile = Boolean(canvas.parentElement && canvas.parentElement.matches(".scene")) && matchMedia("(max-width: 850px)").matches;
    const deskX = innerWidth > 620 ? 0.47 : 0.65;
    const viewH = canvas.clientHeight || innerHeight;
    const x = Math.round(w * (inset ? deskX : mobile ? 0.82 : 0.88));
    const y = mobile ? poleY : Math.round(h * (inset || painting ? 0.21 : Math.max(0.21, 80 / viewH)));
    const radius = inset ? 15 : Math.min(11, Math.round(Math.min(w, h) * 0.05));
    const sprite = getMoonSprite(moonPhase, radius);
    ctx.save();
    ctx.translate(x, y);
    // The narrow café window stretches its star field horizontally on tablets.
    if (inset && canvas.clientWidth) ctx.scale(w * canvas.clientHeight / (h * canvas.clientWidth), 1);
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, -3 * radius, -3 * radius);
    ctx.restore();
  }

  const empty = new WeakSet();
  const imageBuffers = new WeakMap();
  const pow13 = new Float32Array(257);
  for (let i = 0; i <= 256; i++) pow13[i] = (1 - i / 256) ** 1.3;

  function getStarBuffer(ctx, w, h) {
    let entry = imageBuffers.get(ctx);
    if (!entry || entry.w !== w || entry.h !== h) {
      const imgData = ctx.createImageData(w, h);
      entry = {
        w,
        h,
        imgData,
        data: imgData.data,
        buf32: new Uint32Array(imgData.data.buffer),
      };
      imageBuffers.set(ctx, entry);
    }
    return entry;
  }

  function plotPixel(data, idx, sr, sg, sb, sa) {
    let a255 = (sa * 255 + 0.5) | 0;
    if (a255 <= 0) return;
    if (a255 > 255) a255 = 255;
    const da = data[idx + 3];
    if (da === 0) {
      data[idx] = sr;
      data[idx + 1] = sg;
      data[idx + 2] = sb;
      data[idx + 3] = a255;
      return;
    }
    const invSa = 255 - a255;
    const daScaled = (da * invSa + 127) >> 8;
    const outA = a255 + daScaled;
    if (outA <= 0) return;
    data[idx] = ((sr * a255 + data[idx] * daScaled) / outA) | 0;
    data[idx + 1] = ((sg * a255 + data[idx + 1] * daScaled) / outA) | 0;
    data[idx + 2] = ((sb * a255 + data[idx + 2] * daScaled) / outA) | 0;
    data[idx + 3] = outA > 255 ? 255 : outA;
  }

  window.drawNightSky = (ctx, cx, cy, phase) => {
    const { width: w, height: h } = ctx.canvas;
    if (!w || !h) return;
    const pole = fade(0, 1400);
    if (!pole && empty.has(ctx)) return;
    if (!pole) {
      ctx.clearRect(0, 0, w, h);
      empty.add(ctx);
      return;
    }
    empty.delete(ctx);

    const { imgData, data, buf32 } = getStarBuffer(ctx, w, h);
    buf32.fill(0);

    const maxDim = w > h ? w : h;
    if (darkMs > 550) {
      for (let s = 0; s < stars.length; s++) {
        const star = stars[s];
        const strength = darkMs >= 3550 ? 1 : fade(star.delay, star.delay + 1350);
        if (!strength) continue;
        const r = star.rScale * maxDim;
        const a = star.a - phase;
        const len = star.len;
        const steps = len > 0 ? Math.ceil(r * len * 1.3) : 0;
        let dx = r * Math.cos(a);
        let dy = r * Math.sin(a);
        const x0 = cx + dx;
        const y0 = cy + dy;
        if (x0 < -steps || x0 > w + steps || y0 < -steps || y0 > h + steps) continue;

        let px = -99999;
        let py = -99999;
        const stepAngle = steps ? len / steps : 0;
        const cs = steps ? Math.cos(stepAngle) : 1;
        const sn = steps ? Math.sin(stepAngle) : 0;
        const invSteps256 = steps ? 256 / steps : 0;

        for (let i = 0; i <= steps; i++) {
          const x = Math.round(cx + dx);
          const y = Math.round(cy + dy);
          if (x !== px || y !== py) {
            px = x;
            py = y;
            if (x >= 0 && x < w && y >= 0 && y < h) {
              const alpha = strength * (i === 0
                ? star.headAlpha
                : star.tailBase * pow13[(i * invSteps256) | 0]);
              plotPixel(data, (y * w + x) << 2, 211, 239, 255, alpha);
            }
          }
          if (i < steps) {
            const nx = dx * cs - dy * sn;
            dy = dx * sn + dy * cs;
            dx = nx;
          }
        }
      }
    }

    // Pole star cross (#fff9d9 = 255, 249, 217)
    for (let i = -5; i <= 5; i++) {
      const a = pole / (1 + Math.abs(i) * 0.75);
      const hx = cx + i;
      if (hx >= 0 && hx < w && cy >= 0 && cy < h) {
        plotPixel(data, (cy * w + hx) << 2, 255, 249, 217, a);
      }
      const vy = cy + i;
      if (cx >= 0 && cx < w && vy >= 0 && vy < h) {
        plotPixel(data, (vy * w + cx) << 2, 255, 249, 217, a);
      }
    }
    for (let i = -1; i <= 1; i++) {
      const hx = cx + i;
      if (hx >= 0 && hx < w && cy >= 0 && cy < h) {
        plotPixel(data, (cy * w + hx) << 2, 255, 249, 217, pole);
      }
      const vy = cy + i;
      if (cx >= 0 && cx < w && vy >= 0 && vy < h) {
        plotPixel(data, (vy * w + cx) << 2, 255, 249, 217, pole);
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Draw pole radial glow behind stars in a single compositing call.
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.globalAlpha = pole;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 14);
    glow.addColorStop(0, "#bbf3ff99");
    glow.addColorStop(1, "#88bcff00");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 14, cy - 14, 28, 28);
    ctx.restore();

    drawMoon(ctx, cy);
    ctx.globalAlpha = 1;
  };

  // Match the coarser Aseprite mountain layers without changing the home sky.
  let pixelateTile = null;
  window.pixelatePainting = ctx => {
    if (!pixelateTile) {
      pixelateTile = document.createElement("canvas");
      pixelateTile.width = 160;
      pixelateTile.height = 100;
    }
    const small = pixelateTile.getContext("2d");
    small.clearRect(0, 0, 160, 100);
    small.imageSmoothingEnabled = false;
    small.drawImage(ctx.canvas, 0, 0, 160, 100);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pixelateTile, 0, 0, ctx.canvas.width, ctx.canvas.height);
  };

  // Shared layout calculation for the home night-sky canvas.
  window.measureHomeSky = (canvas, profile) => {
    const vw = canvas.clientWidth || innerWidth;
    const vh = canvas.clientHeight || innerHeight;
    const scale = Math.max(1.6, vh / 300, vw / 540);
    const w = Math.max(1, Math.round(vw / scale));
    const h = Math.max(1, Math.round(vh / scale));
    const mobile = matchMedia("(max-width: 850px)").matches;
    const x = mobile ? 0.5 : ((vw - 640) * 0.255) / vw;
    const profileHeight = profile ? profile.offsetHeight : 0;
    const y = mobile ? (0.215 * profileHeight) / vh : 1 - phi;
    return {
      w,
      h,
      cx: Math.floor(w * x),
      cy: Math.floor(h * y),
    };
  };

  function paintHomeSky() {
    const canvas = document.querySelector(".scene canvas:not(.daylight)");
    if (!canvas || !canvas.isConnected) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { w, h, cx, cy } = window.measureHomeSky(canvas, document.querySelector(".profile"));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    window.drawNightSky(ctx, cx, cy, window.__kawaharuSkyPhase || 0);
  }

  function paintLandscapeStars() {
    const phase = window.__kawaharuSkyPhase || 0;
    for (const starsCanvas of document.querySelectorAll(".landscape canvas:not(.daylight)")) {
      if (!starsCanvas.isConnected) continue;
      const ctx = starsCanvas.getContext("2d");
      if (!ctx) continue;
      window.drawNightSky(ctx, 68, 114, phase);
      window.pixelatePainting(ctx);
    }
  }
  document.addEventListener("sky-still", paintLandscapeStars);

  // day-clouds.png: original gradient, six cumulus cells (240x120),
  // then seven cirrus cells (240x40). Coordinates use the 480x300 artwork.
  const clouds = [
    [6,  26, 31, 4.15, 1], [7, 396, 24, 3.25, 1],
    [8, 132, 54, 3.75, .86], [9,  48, 80, 2.65, .72],
    [10,342, 69, 4.65, 1], [11,228,125, 1.32, .87],
    [12,145,148, 1.03, .75],
    [4, 279,183, .58, 1], [5, 78,165, .83, .85],
    [0, 163,158, 1.45, .92], [1, 366,139, 1.92, .88],
    [2,   4,112, 2.85, .71], [3, 461,101, 2.27, .79],
  ];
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
      const period = w + width;
      const x = Math.round((cx * w / 480 + width / 2 + seconds * speed * scale) % period - width);
      const y = top + Math.round(cy * height / 300 - (thin ? 15 : 90) * size * scale);
      ctx.drawImage(atlas, cell%2 * 240, sy, 240, sh, x, y, width, Math.round(sh*size*scale));
    }
    ctx.globalAlpha = opacity;
  }

  function solarPosition(phase, cafe) {
    const rad = Math.PI / 180;
    const latitude = 35 * rad;
    const stop = cafe ? -54 : 0;
    const hour = (phase <= 1 ? -100 + (100 + stop) * phase
      : stop + (100 - stop) * (phase - 1)) * rad;
    const altitude = Math.asin(Math.cos(latitude) * Math.cos(hour)) / rad;
    const azimuth = Math.atan2(Math.sin(hour), Math.sin(latitude) * Math.cos(hour)) / rad;
    return { altitude, fraction: 0.5 + azimuth / (cafe ? 194 : 208) };
  }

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

  function easeSun(u) {
    if (u <= 1) return 0.4 * u + 0.6 * u * u * (3 - 2 * u);
    const v = u - 1;
    return 1 + 0.4 * v + 0.6 * v * v * (3 - 2 * v);
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
      if (img.complete && img.naturalWidth) resolve(img);
    });
  }

  function createDaylightController() {
    let image = null, land = null, loadingAssets = false;
    let attached = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const target = () => root.dataset.mode === "day" ? 1 : 0;
    let lastMode = root.dataset.mode;
    let sunU = target(), colorMix = target(), lagMs = 0;
    let cloudMs = target() ? fullClouds : 0;
    let seconds = 0, last = 0, lastStarDraw = 0, frame = 0, transitioning = false;
    const visible = new Set();
    const observed = new Set();
    let lastSkyState = root.style.getPropertyValue("--sky-state");

    function ensureAssets() {
      if (image || loadingAssets) return;
      if (!document.querySelector(".daylight")) return;
      // Only fetch daytime textures when in day mode or transitioning to day.
      if (root.dataset.mode !== "day" && colorMix <= 0 && sunU <= 0) return;
      loadingAssets = true;
      Promise.all([
        loadImage("/day-clouds.png"),
        loadImage("/day-land.png"),
      ]).then(([img, lnd]) => {
        image = img;
        land = lnd;
        if (attached) sync();
      }).catch(() => { loadingAssets = false; });
    }

    function paint(canvas) {
      if (!image || !land || !canvas.isConnected || !canvas.parentNode) return;
      const w = canvas.width, h = canvas.height;
      if (!w || !h) return;
      const ctx = canvas.getContext("2d");
      const cafe = canvas.parentNode.matches(".cafe-scene");
      const desk = canvas.parentNode.matches(".desk");
      const mobile = !desk && !cafe && !canvas.closest(".landscape") && innerWidth <= 850;
      const cropped = mobile && !document.body.classList.contains("clear");
      const ridgePhase = cropped ? 0.64 : desk ? 0.65 : cafe ? 0.81 : 0.74;
      const sunsetMs = (sunU - 1) * sunsetDuration;
      const phase = sunU <= 1 ? sunU : sunsetMs <= ridgeTime
        ? 1 + ridgePhase * sunsetMs / ridgeTime
        : 1 + ridgePhase + (1 - ridgePhase) * (sunsetMs - ridgeTime) / (sunsetDuration - ridgeTime);
      const easedPhase = easeSun(phase);
      const { altitude, fraction } = solarPosition(easedPhase, cafe);
      const sunVis = fade(-8.1, -2.5, altitude);
      const colorWarmth = Math.sin(Math.PI * colorMix);
      const sunWarmth = sunVis > 0
        ? Math.sin(Math.PI * Math.max(0, Math.min(1, (altitude + 10) / 38))) * sunVis
        : 0;
      const duskAlpha = colorWarmth * 0.56;
      const discWarmth = Math.max(colorWarmth * 0.92, sunWarmth * 0.85);

      if (colorMix <= 0 && sunVis <= 0 && duskAlpha <= 0) {
        canvas.style.opacity = 0;
        return;
      }
      canvas.style.opacity = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false;

      const height = desk ? 450 : 300;
      const top = desk ? -45 : cafe ? -42 : 0;

      if (colorMix > 0) {
        ctx.globalAlpha = colorMix;
        ctx.drawImage(image, 0, 0, 480, 300, 0, top, w, height);
      }

      if (duskAlpha > 0) {
        const dusk = ctx.createLinearGradient(0, 0, 0, 210);
        dusk.addColorStop(0, "#49356d");
        dusk.addColorStop(0.55, "#ff9474");
        dusk.addColorStop(1, "#ffe4a2");
        ctx.globalAlpha = duskAlpha;
        ctx.fillStyle = dusk;
        ctx.fillRect(0, 0, w, h);
      }

      const skyCover = 1 - (1 - colorMix) * (1 - duskAlpha);
      if (darkMs > 0 && skyCover > 0.01) {
        const starCanvas = canvas.parentNode.querySelector("canvas:not(.daylight):not(#steam):not(#small-steam):not(#counter)");
        if (starCanvas && starCanvas.width && starCanvas.height) {
          const dr = canvas.getBoundingClientRect();
          const sr = starCanvas.getBoundingClientRect();
          if (dr.width > 0 && dr.height > 0 && sr.width > 0 && sr.height > 0) {
            const sx = ((dr.left - sr.left) / sr.width) * starCanvas.width;
            const sy = ((dr.top - sr.top) / sr.height) * starCanvas.height;
            const sw = (dr.width / sr.width) * starCanvas.width;
            const sh = (dr.height / sr.height) * starCanvas.height;
            ctx.save();
            ctx.globalCompositeOperation = "screen";
            ctx.globalAlpha = Math.min(1, skyCover * 1.15);
            ctx.drawImage(starCanvas, sx, sy, sw, sh, 0, 0, w, h);
            ctx.restore();
          }
        }
      }

      if (sunVis > 0) {
        const x = Math.round(w * fraction);
        const horizon = desk ? 265 : cafe ? 188 : 230;
        const noon = desk ? 51 : cafe ? -20 : mobile ? 30 : 23;
        const y = Math.round(horizon - (horizon - noon) * altitude / 55);
        const radius = desk ? 19 : mobile ? 10 : 12;
        const red = sunU > 1 ? 1 - fade(12, 33, altitude) : 0;
        ctx.globalAlpha = sunVis;
        const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 5);
        glow.addColorStop(0, "#fff7b7cc");
        glow.addColorStop(0.36, "#fff4ac55");
        glow.addColorStop(1, "#fff0ae00");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
        for (let r = radius + 2; r >= radius; r -= 2) {
          ctx.fillStyle = r > radius
            ? "#ffea9280"
            : "rgb(255," + Math.round(253 - 8 * discWarmth - 108 * red) + "," + Math.round(224 - 55 * discWarmth - 99 * red) + ")";
          for (let i = -r; i <= r; i++) {
            const dx = Math.floor(Math.sqrt((r + 0.35) ** 2 - i * i));
            ctx.fillRect(x - dx, y + i, 2 * dx + 1, 1);
          }
        }
      }

      const cloudAlpha = Math.max(0, (1 - 0.5 * colorWarmth) * fade(0.12, 0.65, colorMix));
      if (cloudAlpha > 0 && cloudMs > 0) {
        ctx.globalAlpha = cloudAlpha;
        drawClouds(ctx, image, seconds, w, top, height, cloudMs);
      }
      const birdAlpha = fade(0.55, 0.95, colorMix) * sunVis;
      if (birdAlpha > 0) {
        ctx.globalAlpha = birdAlpha;
        drawBirds(ctx, seconds, w, desk, cafe);
      }

      const landH = cropped ? 254 : height;
      const landW = mobile ? Math.max(w, Math.round(landH * 1.6)) : w;
      const landX = Math.round((w - landW) * (cropped ? 0.86 : 0.69));
      const landY = desk ? -90 : top;

      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1;
      ctx.drawImage(land, landX, landY, landW, landH);

      ctx.globalCompositeOperation = "source-over";
      if (colorMix > 0) {
        ctx.globalAlpha = colorMix;
        ctx.drawImage(land, landX, landY, landW, landH);
      }
      if (colorWarmth > 0) {
        ctx.globalAlpha = 1;
        const tint = colorWarmth * 0.13;
        ctx.fillStyle = "rgba(235,106,63," + tint.toFixed(4) + ")";
        ctx.fillRect(0, 0, w, h);
      }
      ctx.globalAlpha = 1;
      if (canvas.closest(".landscape")) window.pixelatePainting(ctx);
    }

    function update(now, forceInstant = false) {
      if (!attached || !document.body) return;
      const museum = document.body.classList.contains("museum");
      const state = root.style.getPropertyValue("--sky-state");
      const pausedByUser = !museum && state === "paused";
      const themeMoving = !document.hidden && !reduced.matches && !pausedByUser;
      const ambientMoving = themeMoving && !museum && visible.size > 0;
      const dt = last ? Math.min(100, now - last) : 0;
      const previous = darkMs;
      const mode = root.dataset.mode;
      const day = mode === "day" ? 1 : 0;
      if (mode !== lastMode) {
        const settled = day ? 1 - colorMix : colorMix;
        lagMs = Math.round((day ? sunriseLag : starDelay) * Math.min(1, settled * 1.25));
        lastMode = mode;
      }
      const instant = forceInstant || !themeMoving;
      if (instant) {
        sunU = day;
        colorMix = day;
        darkMs = day ? 0 : fullNight;
        cloudMs = day ? fullClouds : 0;
        lagMs = 0;
      } else {
        if (day) {
          colorMix = Math.min(1, colorMix + dt * (0.18 + 0.62 * (1 - colorMix)) / 1000);
        } else {
          colorMix = Math.max(0, colorMix - dt / sunsetDuration);
        }

        const used = Math.min(lagMs, dt);
        lagMs -= used;
        const celestialDt = dt - used;
        if (day) {
          darkMs = Math.max(0, darkMs - celestialDt * (fullNight / 3000));
          if (sunU < 1) sunU = Math.min(1, sunU + celestialDt / 3200);
          else if (sunU > 1) sunU += celestialDt / 1200;
        } else {
          darkMs = Math.min(fullNight, darkMs + celestialDt * (fullNight / (3600 - starDelay)));
          if (sunU < 1) sunU = Math.max(0, sunU - dt / sunsetDuration);
          else sunU += dt / sunsetDuration;
        }
        if (sunU >= 2) sunU = 0;

        if (day) {
          if (colorMix >= 0.25 || sunU > 0.06) {
            cloudMs = Math.min(fullClouds, cloudMs + dt * 2.2);
          }
        } else {
          cloudMs = Math.max(0, cloudMs - dt * 2.5);
        }
      }

      applyTheme(colorMix);
      const theme = colorMix >= 0.5 ? "day" : "night";
      if (root.dataset.scene !== theme) root.dataset.scene = theme;
      const galaxy = fade(2400, fullNight);
      if (previous !== darkMs || !last) {
        document.body.style.setProperty("--galaxy", galaxy);
        if (instant || darkMs === 0 || darkMs === fullNight || now - lastStarDraw >= 33) {
          document.dispatchEvent(new Event("sky-still"));
          lastStarDraw = now;
        }
      }
      if (ambientMoving && (colorMix > 0 || sunU > 0)) seconds += dt / 1000;
      for (const canvas of visible) paint(canvas);
      last = now;
      const hasSky = visible.size > 0;
      transitioning =
        colorMix !== day ||
        (hasSky && (
          sunU !== day ||
          darkMs !== (day ? 0 : fullNight) ||
          cloudMs !== (day ? fullClouds : 0) ||
          lagMs > 0
        ));
      if (themeMoving && (transitioning || (day && ambientMoving)))
        frame = requestAnimationFrame(tick);
    }

    function tick(now) {
      if (!attached) {
        frame = 0;
        return;
      }
      if (now - last >= (transitioning ? 16 : 50)) update(now);
      else frame = requestAnimationFrame(tick);
    }

    const resize = new ResizeObserver(entries => {
      if (!attached) return;
      for (const { target: canvas, contentRect: rect } of entries) {
        if (!rect.height) continue;
        canvas.height = 300;
        canvas.width = Math.round(300 * rect.width / rect.height);
      }
      sync();
    });
    const viewport = new IntersectionObserver(entries => {
      if (!attached) return;
      for (const entry of entries)
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      sync();
    });

    function attachCanvases() {
      for (const c of observed) {
        if (!c.isConnected) {
          resize.unobserve(c);
          viewport.unobserve(c);
          observed.delete(c);
          visible.delete(c);
        }
      }
      for (const c of document.querySelectorAll(".daylight")) {
        if (!observed.has(c)) {
          observed.add(c);
          resize.observe(c);
          viewport.observe(c);
          const rect = c.getBoundingClientRect();
          if (rect.height > 0 && rect.width > 0) {
            c.height = 300;
            c.width = Math.round(300 * rect.width / rect.height);
            visible.add(c);
          }
        }
      }
    }

    function sync(forceInstant = false) {
      if (!attached) return;
      attachCanvases();
      ensureAssets();
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      update(performance.now(), forceInstant === true);
    }

    const rootObserver = new MutationObserver(records => {
      if (!attached) return;
      const skyState = root.style.getPropertyValue("--sky-state");
      const modeChanged = records.some(r => r.attributeName === "data-mode");
      if (modeChanged || skyState !== lastSkyState) {
        lastSkyState = skyState;
        sync();
      }
    });
    rootObserver.observe(root, { attributes: true, attributeFilter: ["data-mode", "style"] });

    const bodyObserver = new MutationObserver(() => {
      if (attached) sync();
    });

    document.addEventListener("astro:hydrate", () => sync(), true);
    document.addEventListener("scene-snap", () => sync(true));
    document.addEventListener("visibilitychange", () => sync());
    reduced.addEventListener("change", () => sync());

    return {
      getColorMix: () => colorMix,
      sync,
      detach() {
        attached = false;
        cancelAnimationFrame(frame);
        frame = 0;
        for (const c of observed) {
          resize.unobserve(c);
          viewport.unobserve(c);
        }
        observed.clear();
        visible.clear();
        bodyObserver.disconnect();
      },
      attach(forceInstant = false) {
        attached = true;
        bodyObserver.disconnect();
        if (document.body) {
          bodyObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
        }
        lastSkyState = root.style.getPropertyValue("--sky-state");
        if (forceInstant) lastMode = root.dataset.mode;
        sync(forceInstant);
      },
    };
  }

  let daylight = null;
  let pendingZoom = null;
  let pendingSnap = false;
  let didClientNavigate = false;

  function ensureDaylight() {
    if (!daylight) daylight = createDaylightController();
    return daylight;
  }

  function showModeOnButton(button, mode) {
    root.dataset.mode = mode;
    if (!button) return;
    button.title = mode === "night" ? "昼に切り替える" : "夜に切り替える";
    button.setAttribute("aria-label", button.title);
  }

  function mountPageUI() {
    if (!document.body) return;
    const mode = root.dataset.mode || root.dataset.scene || initialScene();
    root.dataset.mode = mode;

    const links = document.querySelectorAll(
      ".museum header a, .museum .exhibit, [data-scene-link], .info [aria-labelledby=works] a"
    );
    function previewLinks(previewMode) {
      for (const link of links) {
        const url = new URL(link.href);
        if (previewMode) url.searchParams.set("scene", previewMode);
        else url.searchParams.delete("scene");
        link.href = url.href;
      }
    }
    if (override()) previewLinks(root.dataset.scene);

    let button = document.getElementById("scene-mode");
    if (!button) {
      button = document.createElement("button");
      button.id = "scene-mode";
      button.type = "button";
      // Pixelarticons 2.4.2, MIT. See pixelarticons-LICENSE.txt.
      button.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">' +
        '<path class="sun" d="M13 22h-2v-3h2v3Zm-6-3H5v-2h2v2Zm12 0h-2v-2h2v2Zm-4-2H9v-2h6v2Zm-6-2H7V9h2v6Zm8 0h-2V9h2v6ZM5 13H2v-2h3v2Zm17 0h-3v-2h3v2Zm-7-4H9V7h6v2ZM7 7H5V5h2v2Zm12 0h-2V5h2v2Zm-6-2h-2V2h2v3Z"/>' +
        '<path class="moon" d="M18 22H8v-2h10v2ZM8 20H6v-2h2v2Zm12 0h-2v-2h2v2ZM6 18H4v-2h2v2Zm16 0h-2v-4h-2v-2h2v-2h2v8ZM4 16H2V6h2v10Zm14 0h-6v-2h6v2Zm-6-2h-2v-2h2v2Zm-2-2H8V6h2v6ZM6 6H4V4h2v2Zm8-2h-2v2h-2V4H6V2h8v2Z"/>' +
        "</svg>";
      button.addEventListener("click", () => {
        const next = root.dataset.mode === "night" ? "day" : "night";
        if (override()) {
          try { sessionStorage.setItem(key + ".drink." + root.dataset.mode, root.dataset.drink); } catch {}
        }
        selectDrink(next, true);
        showModeOnButton(button, next);
        try { sessionStorage.setItem(key, next); } catch {}
        if (override()) {
          previewLinks(null);
          const url = new URL(location.href);
          url.searchParams.delete("scene");
          try { history.replaceState(history.state, "", url); } catch {}
        }
      });
      const nav = document.querySelector("body.b nav");
      if (nav) {
        const tail = nav.lastElementChild;
        if (tail && !tail.classList.contains("brand") && tail.id !== "bgm-toggle") {
          nav.insertBefore(button, tail);
        } else {
          nav.append(button);
        }
      } else {
        document.body.append(button);
      }
    }
    showModeOnButton(button, mode);
  }

  function routeFocusAfterNavigation() {
    if (location.hash) return;
    const target = document.querySelector("main h1, h1, main");
    if (!(target instanceof HTMLElement)) return;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }

  // SPA View Transition lifecycle (Astro ClientRouter)
  document.addEventListener("astro:before-swap", (e) => {
    clearZoom();
    pendingZoom = null;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fromPath = e.from?.pathname || location.pathname;
    const toPath = e.to?.pathname || "";
    const entering = fromPath === "/" && toPath.startsWith("/works/");
    const leaving = toPath === "/" && fromPath.startsWith("/works/");
    if (!reducedMotion && e.viewTransition && (entering || leaving)) {
      let geometry = null;
      if (leaving) {
        const raw = paintingTransform();
        if (raw) {
          try { geometry = JSON.parse(raw); } catch {}
        }
      }
      pendingZoom = {
        direction: entering ? "out" : "in",
        geometry,
        viewTransition: e.viewTransition,
      };
    }

    const nextRoot = e.newDocument.documentElement;
    const nextBody = e.newDocument.body;
    const fromOverride = override(e.from?.search || location.search);
    const toOverride = override(e.to?.search || "");

    if (toOverride === "day" || toOverride === "night") {
      nextRoot.dataset.scene = toOverride;
      nextRoot.dataset.mode = toOverride;
      selectDrink(toOverride, false, nextRoot, e.to?.search || "");
      applyTheme(toOverride === "day" ? 1 : 0, nextRoot);
      if (nextBody) nextBody.style.setProperty("--galaxy", toOverride === "day" ? "0" : "1");
      pendingSnap = true;
    } else if (fromOverride === "day" || fromOverride === "night") {
      const saved = initialScene("");
      nextRoot.dataset.scene = saved;
      nextRoot.dataset.mode = saved;
      selectDrink(saved, false, nextRoot, "");
      applyTheme(saved === "day" ? 1 : 0, nextRoot);
      if (nextBody) nextBody.style.setProperty("--galaxy", saved === "day" ? "0" : "1");
      pendingSnap = true;
    } else {
      const curScene = root.dataset.scene || initialScene();
      const curMode = root.dataset.mode || curScene;
      const mix = daylight ? daylight.getColorMix() : (curScene === "day" ? 1 : 0);
      nextRoot.dataset.scene = curScene;
      nextRoot.dataset.mode = curMode;
      if (root.dataset.drink) nextRoot.dataset.drink = root.dataset.drink;
      else selectDrink(curMode, false, nextRoot, "");
      applyTheme(mix, nextRoot);
      if (nextBody) nextBody.style.setProperty("--galaxy", String(fade(2400, fullNight)));
      pendingSnap = false;
    }

    if (daylight) daylight.detach();
  });

  document.addEventListener("astro:after-swap", () => {
    didClientNavigate = true;
    mountPageUI();
    ensureDaylight().attach(pendingSnap);
    pendingSnap = false;
    paintHomeSky();
    paintLandscapeStars();

    if (pendingZoom) {
      const { direction, viewTransition } = pendingZoom;
      let { geometry } = pendingZoom;
      pendingZoom = null;
      if (direction === "out" && !geometry) {
        const raw = paintingTransform();
        if (raw) {
          try { geometry = JSON.parse(raw); } catch {}
        }
      }
      if (geometry) {
        applyZoomGeometry(direction, geometry, viewTransition);
      }
    }
  });

  document.addEventListener("astro:page-load", () => {
    mountPageUI();
    ensureDaylight().sync(false);
    paintLandscapeStars();
    if (didClientNavigate) {
      didClientNavigate = false;
      routeFocusAfterNavigation();
    }
  });

  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    const next = initialScene();
    selectDrink(next);
    showModeOnButton(document.getElementById("scene-mode"), next);
    document.dispatchEvent(new Event("scene-snap"));
  });

  function initInitialPage() {
    mountPageUI();
    ensureDaylight().attach(true);
    paintLandscapeStars();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initInitialPage, { once: true });
  } else {
    initInitialPage();
  }
})();
