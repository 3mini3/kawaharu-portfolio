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
  const initial = initialScene();
  root.dataset.scene = initial;
  root.dataset.mode = initial;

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
  const stars = Array.from({ length: 2600 }, () => ({
    r: Math.sqrt(random()) * 0.92,
    a: tau * random(),
    light: random() ** 4,
    arc: 0.12 + random() * 0.68,
  }));

  // Mean lunar age from the 2000-01-06 18:15 UTC new moon (NASA RP 1349).
  // Round to eighths, including the wrap from waning crescent to new moon.
  function lunarPhase(now) {
    const month = 29.530588 * 86400000;
    const elapsed = now - Date.UTC(2000, 0, 6, 18, 15);
    const age = ((elapsed % month) + month) % month;
    return Math.round(8 * age / month) % 8;
  }
  let moonPhase = lunarPhase(Date.now());
  function refreshMoon() {
    const next = lunarPhase(Date.now());
    if (next === moonPhase) return;
    moonPhase = next;
    document.dispatchEvent(new Event("sky-still"));
  }
  // Also refresh paused scenes and pages restored from the back-forward cache.
  setInterval(refreshMoon, 60000);
  window.addEventListener("pageshow", refreshMoon);
  document.addEventListener("visibilitychange", refreshMoon);

  // The moon shares the stars' clock, terrain masks and pause state.
  function drawMoon(ctx, poleY) {
    const alpha = fade(2200, 4100);
    if (!alpha || !ctx.canvas.isConnected) return;
    const { canvas } = ctx;
    const { width: w, height: h } = canvas;
    const inset = canvas.classList.contains("desk-stars");
    const painting = Boolean(canvas.parentElement && canvas.parentElement.matches(".landscape"));
    const mobile = Boolean(canvas.parentElement && canvas.parentElement.matches(".scene")) && matchMedia("(max-width: 850px)").matches;
    // Keep clear of the controls, the window frame and the books on the desk.
    // Match the museum painting's moon position and radius to the home desktop sky
    // so zoom in/out transitions align without jumping or double-rendering.
    const deskX = innerWidth > 620 ? 0.47 : 0.65;
    const viewH = canvas.clientHeight || innerHeight;
    const x = Math.round(w * (inset ? deskX : mobile ? 0.82 : 0.88));
    const y = mobile ? poleY : Math.round(h * (inset || painting ? 0.21 : Math.max(0.21, 80 / viewH)));
    const radius = inset ? 15 : Math.min(11, Math.round(Math.min(w, h) * 0.05));
    ctx.save();
    ctx.translate(x, y);
    // The narrow café window stretches its star field horizontally on tablets.
    if (inset && canvas.clientWidth) ctx.scale(w * canvas.clientHeight / (h * canvas.clientWidth), 1);
    // Mirror the lit edge after full moon, as seen from Japan.
    if (moonPhase > 4) {
      ctx.translate(1, 0);
      ctx.scale(-1, 1);
    }
    const phase = Math.min(moonPhase, 8 - moonPhase);
    const lit = (1 - Math.cos(tau * phase / 8)) / 2;
    if (moonPhase !== 0) {
      ctx.globalAlpha = alpha * (0.5 + 0.5 * lit);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 3);
      glow.addColorStop(0, "#fff5c97a");
      glow.addColorStop(0.45, "#c7e8ff32");
      glow.addColorStop(1, "#a9dfff00");
      ctx.fillStyle = glow;
      ctx.fillRect(-3 * radius, -3 * radius, 6 * radius, 6 * radius);
    }
    ctx.globalAlpha = alpha;
    // Sample the tilted phase in lunar coordinates, keeping the disk on the pixel grid.
    // The horizontal mirror above reverses the tilt for waning phases.
    const cos = Math.cos(Math.PI / 6);
    const sin = moonPhase > 4 ? -0.5 : 0.5;
    const radiusSquared = (radius + 0.3) ** 2;
    for (let row = -radius; row <= radius; row++) {
      const edge = Math.floor(Math.sqrt(radiusSquared - row ** 2));
      let wasLit = false;
      for (let col = -edge; col <= edge; col++) {
        const u = col * cos + row * sin;
        const v = row * cos - col * sin;
        const boundary = (1 - 2 * lit) * Math.sqrt(radiusSquared - v ** 2);
        const isLit = u > boundary;
        ctx.fillStyle = !isLit ? "#101d40" : wasLit ? "#fffbe2" : "#ffe7a9";
        ctx.fillRect(col, row, 1, 1);
        wasLit = isLit;
      }
    }
    ctx.restore();
  }

  const empty = new WeakSet();
  window.drawNightSky = (ctx, cx, cy, phase) => {
    const {width: w, height: h} = ctx.canvas;
    const pole = fade(0, 1400);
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
      if (darkMs <= 550) break;
      const delay = 550 + (1 - star.light) * 1650;
      const strength = fade(delay, delay + 1350);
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
    drawMoon(ctx, cy);
    ctx.globalAlpha = 1;
  };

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

  // Shared layout calculation for the home night-sky canvas so synchronous
  // pre-snapshot painting in astro:after-swap matches React Sky hydration 1:1.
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
      // The ridge is cropped differently in each view. Align the last
      // visible edge of the disc at ~1.9s, then continue below the mountains.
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

      // 1. Daytime sky gradient (driven by the leading colorMix curve)
      if (colorMix > 0) {
        ctx.globalAlpha = colorMix;
        ctx.drawImage(image, 0, 0, 480, 300, 0, top, w, height);
      }

      // 2. Symmetric dawn / dusk twilight wash (leads immediately in both directions)
      if (duskAlpha > 0) {
        const dusk = ctx.createLinearGradient(0, 0, 0, 210);
        dusk.addColorStop(0, "#49356d");
        dusk.addColorStop(0.55, "#ff9474");
        dusk.addColorStop(1, "#ffe4a2");
        ctx.globalAlpha = duskAlpha;
        ctx.fillStyle = dusk;
        ctx.fillRect(0, 0, w, h);
      }

      // 3. Composite the live star canvas with screen blending so fading or
      //    emerging stars stay crisp against the brightening/darkening sky
      //    in parallel with the rising or setting sun.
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

      // 4. Pixel-art sun + halo (independent of colorMix so it rises/sets crisply)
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

      // 5. Staggered clouds & swallows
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

      // 6. Cut out the mountain silhouette so the sun, clouds and stars stay
      //    behind the ridges, then crossfade day-land over night land.png.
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
        // Only the stars wait at sunset. Shorten the delay on reversals.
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
          // Keep the morning ease-out. Sunset holds more twilight at the ridge.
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
          // An interrupted sunrise retreats below the eastern horizon.
          if (sunU < 1) sunU = Math.max(0, sunU - dt / sunsetDuration);
          else sunU += dt / sunsetDuration;
        }
        if (sunU >= 2) sunU = 0;

        // Clouds trail gently into morning and dissolve smoothly into sunset.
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

    // Keep URL previews local to this visit, without writing a manual preference.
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
      if (nav) nav.insertBefore(button, nav.lastElementChild);
      else document.body.append(button);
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
    paintHomeSky();
    paintLandscapeStars();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initInitialPage, { once: true });
  } else {
    initInitialPage();
  }
})();
