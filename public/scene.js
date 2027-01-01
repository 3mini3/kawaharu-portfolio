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

  // Keep the original 480 x 300 artwork intact. Separate the flat sky
  // colour of each scanline from the three moving cloud layers once.
  function splitSky(image) {
    function layer() {
      const c = document.createElement("canvas");
      c.width = 480;
      c.height = 300;
      return c.getContext("2d");
    }
    const sky = layer();
    sky.drawImage(image, 0, 0);
    const pixels = sky.getImageData(0, 0, 480, 300);
    const colors = new Uint32Array(pixels.data.buffer);
    const clouds = [3.6, 1.8, 0.75].map(speed => {
      const ctx = layer();
      const data = ctx.createImageData(480, 300);
      return { speed, ctx, data, values: new Uint32Array(data.data.buffer) };
    });
    for (let y = 0; y < 300; y++) {
      const row = colors.subarray(y * 480, (y + 1) * 480);
      const counts = new Map();
      let base, most = 0;
      for (const color of row) {
        const count = (counts.get(color) || 0) + 1;
        counts.set(color, count);
        if (count > most) { most = count; base = color; }
      }
      for (let x = 0; x < 480; x++) {
        if (row[x] === base) continue;
        const high = y < 55 || (y < 80 && x > 85 && x < 420);
        const far = y >= 160 || (y >= 141 && x > 85 && x < 300);
        clouds[high ? 0 : far ? 2 : 1].values[y * 480 + x] = row[x];
        row[x] = base;
      }
    }
    sky.putImageData(pixels, 0, 0);
    const layers = clouds.map(({ speed, ctx, data }) => {
      ctx.putImageData(data, 0, 0);
      // Mirror the edge banks so they join without a vertical cut.
      const tile = layer();
      tile.canvas.width = 960;
      tile.drawImage(ctx.canvas, 0, 0);
      tile.translate(960, 0);
      tile.scale(-1, 1);
      tile.drawImage(ctx.canvas, 0, 0);
      return { speed, tile: tile.canvas };
    });
    return { background: sky.canvas, layers };
  }

  async function initDaylight() {
    const canvases = [...document.querySelectorAll(".daylight")];
    if (!canvases.length) return;
    const image = new Image(), land = new Image();
    image.src = "/day-sky.png";
    land.src = "/day-land.png";
    await Promise.all([image.decode(), land.decode()]);
    const { background, layers } = splitSky(image);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const target = () => root.dataset.scene === "day" ? 1 : 0;
    let progress = target(), seconds = 0, last = 0, frame;
    const visible = new Set();
    function paint(canvas) {
      const w = canvas.width, h = canvas.height;
      const ctx = canvas.getContext("2d");
      const cafe = canvas.parentNode.matches(".cafe-scene");
      const desk = canvas.parentNode.matches(".desk");
      const mobile = !desk && !cafe && innerWidth <= 850;
      const p = progress * progress * (3 - 2 * progress);
      canvas.style.opacity = Math.min(1, p * 2.7);
      if (!p) return;
      ctx.imageSmoothingEnabled = false;
      const height = desk ? 450 : 300;
      const top = desk ? -45 : cafe ? -42 : 0;
      const width = mobile ? Math.max(w,480) : w;
      const left = Math.round((w - width) * 0.69);
      ctx.drawImage(background, left, top, width, height);
      const warmth = Math.sin(Math.PI * p);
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

      // Keep the arc in the visible window beside the article.
      const endX = cafe ? 0.125 : desk ? 0.36 : mobile ? 0.18 : 0.195;
      const x = Math.round(w * (endX - (1 - p) * (cafe ? 0.075 : 0.15)));
      const y = Math.round((desk ? 265 : cafe ? 180 : 230) -
        (desk ? 194 : cafe ? 145 : mobile ? 191 : 182) * Math.sin(p * Math.PI / 2));
      const radius = desk ? 19 : mobile ? 10 : 12;
      const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 5);
      glow.addColorStop(0, "#fff7b7cc");
      glow.addColorStop(0.36, "#fff4ac55");
      glow.addColorStop(1, "#fff0ae00");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      for (let r = radius + 2; r >= radius; r -= 2) {
        ctx.fillStyle = r > radius ? "#ffea9280" : "rgb(255," + (253 - 38 * warmth) + "," + (224 - 90 * warmth) + ")";
        for (let i = -r; i <= r; i++) {
          const dx = Math.floor(Math.sqrt((r + 0.35) ** 2 - i * i));
          ctx.fillRect(x - dx, y + i, 2 * dx + 1, 1);
        }
      }
      // Let the rising or setting sun shine through the cloud banks.
      ctx.globalAlpha = 1 - 0.78 * warmth;
      for (const { speed, tile } of layers) {
        const offset = Math.round(seconds * speed * width / 480) % (2 * width);
        for (let start = left + offset - 2 * width; start < w; start += 2 * width)
          if (start + 2 * width > 0) ctx.drawImage(tile, start, top, 2 * width, height);
      }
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
      const delta = target() - progress;
      if (!moving || reduced.matches || !visible.size) progress = target();
      else progress += Math.sign(delta) * Math.min(Math.abs(delta), dt / 1900);
      if (moving) seconds += dt / 1000;
      for (const canvas of visible) paint(canvas);
      last = now;
      if (moving && visible.size && (target() || progress))
        frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      if (now - last >= (progress === target() ? 50 : 16)) update(now);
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
