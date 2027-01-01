// All sprites use the bottom centre of the vessel as the origin.
// Draw on the original pixel grid before scaling to either desk.
export function createService(desktop, mobile, wide, signal, drawLaptop) {
  const counter = document.querySelector("#counter").getContext("2d");
  const backdrop = new Image();
  backdrop.onload = () => {
    counter.drawImage(backdrop, 0, 0);
    // Continue the neighbouring glass and wood through the baked-in latte
    // and its reflection. Preserve the cards below and the laptop at right.
    counter.clearRect(40, 156, 64, 34);
    counter.drawImage(backdrop, 112, 156, 64, 34, 40, 156, 64, 34);
    counter.save();
    counter.translate(87, 0);
    counter.scale(-1, 1);
    for (let y = 192; y <= 246; y++) {
      counter.globalAlpha = Math.min(1, (y - 192) / 6, (247 - y) / 4);
      counter.drawImage(backdrop, 87, y, 87, 1, 0, y, 87, 1);
    }
    counter.restore();
    paint();
  };
  backdrop.src = "/reading/counter.png";

  const sprite = document.createElement("canvas");
  sprite.width = 288;
  sprite.height = 96;
  const ctx = sprite.getContext("2d");
  ctx.translate(246, 84);
  const ink = "#392737", ivory = "#fff2cf", gold = "#eeb269";
  function box(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function oval(color, x, y, rx, ry) {
    for (let row = -ry; row < ry; row++) {
      const half = Math.round(rx * Math.sqrt(1 - ((row + 0.5) / ry) ** 2));
      box(color, x - half, y + row, half * 2, 1);
    }
  }
  function path(color, d) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }

  function porcelain(tea) {
    const shade = tea ? "#42747e" : "#b36b50";
    const base = tea ? "#84c6bd" : "#f1c289";
    const top = tea ? -25 : -32;
    oval(ink, 0, -3, 30, 9);
    oval(base, 0, -4, 29, 8);
    oval(ivory, 0, -5, 27, 7);
    oval(shade, 1, -5, 21, 6);
    oval(ink, 22, top + 8, 10, 7);
    oval(ivory, 22, top + 8, 9, 6);
    oval(shade, 23, top + 9, 7, 4);
    oval("#744334", 23, top + 8, 6, 3);
    for (let y = top; y < -2; y++) {
      const t = (y - top) / (-3 - top);
      const r = Math.round(tea ? 22 - 13 * t ** 1.8 : 19 - 7 * t ** 3);
      box(ink, -r, y, r * 2, 1);
      box(shade, 1 - r, y, r * 2 - 2, 1);
      if (y < -5) box(base, 1 - r, y, r * 2 - 7, 1);
      if (y < -8) box(ivory, 3 - r, y, 3, 1);
      if (tea && (y === -15 || y === -14)) box(gold, 1 - r, y, r * 2 - 2, 1);
    }
    const radius = tea ? 22 : 19;
    oval(ink, 0, top, radius, 8);
    oval(ivory, 0, top, radius - 1, 7);
    oval(tea ? "#9c441f" : "#532932", 0, top, radius - 3, 5);
    oval(tea ? "#e88528" : "#834533", 0, top + 1, radius - 4, 4);
    if (tea) {
      oval("#ffbc3b", 9, top - 2, 7, 4);
      oval("#fff5ab", 9, top - 2, 5, 3);
      box("#fbbc47", 8, top - 5, 1, 6);
      box("#fbbc47", 4, top - 2, 10, 1);
      box(ivory, 15, top, 1, 12);
      box(ink, 12, top + 11, 7, 8);
      box("#df5e44", 13, top + 12, 5, 6);
    } else {
      oval("#be7542", -1, top + 1, 11, 3);
      for (let i = 0; i < 3; i++) {
        box(ivory, i - 7, top - 2 + i * 2, 6 - i, 1);
        box(ivory, 1, top - 2 + i * 2, 6 - i, 1);
      }
      box(ivory, -1, top - 1, 2, 5);
    }
  }

  function crystal(wine, seconds) {
    const edge = "#98aec8", shine = "#fff9e1";
    oval(ink, 0, 0, 15, 5);
    oval(edge, 0, -1, 14, 4);
    oval("#544251", 0, -1, 11, 3);
    box(shine, -11, -1, 6, 1);
    box(shine, 3, 1, 6, 1);
    box(ink, -3, -26, 6, 25);
    box(edge, -2, -26, 4, 25);
    box(shine, -1, -26, 1, 25);
    oval(edge, 0, -2, 5, 2);
    box(shine, -3, -3, 3, 2);
    const rim = wine ? -56 : -67;
    const level = wine ? -41 : -55;
    for (let y = rim; y <= -22; y++) {
      const t = (y - rim) / (-22 - rim);
      const r = Math.round(wine ? 15 + 5 * Math.sin(t * Math.PI) - 12 * t ** 5 : 10 - 7 * t ** 4);
      box("#a7d5fa30", -r, y, 2 * r, 1);
      for (const x of [-r, r - 2]) {
        box("#443249", x, y, 2, 1);
        box(edge, x < 0 ? x + 1 : x, y, 1, 1);
      }
      if (y >= level && r > 3) {
        box(wine ? "#601632" : "#bf722e", 2 - r, y, 2 * r - 4, 1);
        box(wine ? "#ac2245" : "#ffce55", 2 - r, y, r - 1, 1);
      }
      if (y > rim + 4 && y < -29) box(shine, 3 - r, y, 2, 1);
      if (y > rim + 9 && y < level - 2) box(edge, r - 4, y, 1, 1);
    }
    oval(edge, 0, rim, wine ? 15 : 10, 3);
    oval("#554957", 0, rim, wine ? 14 : 9, 2);
    box(shine, -7, rim - 2, 7, 1);
    oval(wine ? "#e34961" : "#fff7b2", 0, level, wine ? 17 : 8, 3);
    oval(wine ? "#961331" : "#ffa629", 1, level, wine ? 14 : 6, 2);
    if (!wine) {
      for (let i = 0; i < 10; i++) {
        const y = -29 - Math.floor((seconds * 9 + i * 7) % 25);
        box(shine, (i * 5) % 8 - 3, y, 1, i % 3 ? 1 : 2);
      }
    }
  }

  const skin = "#f6b792", light = "#ffdbb4", crease = "#aa5651";
  function reach(grip) {
    // Palm and curled fingertips go behind the bowl or stem.
    path(ink, "M-58 -32h19v3h8v-2h9v-2h12v2h7v3h6v3h5v5h-2v3h3v5h-4v4h-8v3h-13v-2h-7v-2h-6v-3h-8v-2h-23Z");
    path(crease, "M-56 -30h16v3h10v-2h9v-2h10v2h7v3h6v3h4v2h-5v5h6v3h-5v3h-7v3h-10v-2h-7v-2h-6v-3h-8v-2h-20Z");
    path(skin, "M-52 -30h12v3h10v-2h9v-2h10v2h6v4h-9v2h-3v10h-8v-2h-9v-3h-18Z");
    path(light, "M-45 -30h5v3h10v-2h9v-2h10v2h-9v2h-8v2h-15Z");
    for (let i = 0; i < 4; i++) {
      const x = [0, 2, 1, -3][i] + Math.round((1 - grip) * (6 - i));
      const y = -26 + i * 5;
      oval(ink, x, y, 7, 3);
      oval(i < 2 ? skin : "#db8568", x, y, 6, 2);
      box(light, x + 1, y - 2, 3, 1);
    }
    // White shirt, folded cuff, piping and brass stud.
    ctx.translate(10, 4);
    path(ink, "M-246 -58h156v4h19v5h12v4h8v4h13v5h-1v10h-2v11h-3v6h-16v-2h-16v2h-33v3h-137Z");
    path("#b3bad7", "M-246 -56h156v4h19v5h12v4h8v4h8v24h-5v4h-12v-2h-16v2h-33v3h-137Z");
    path("#f9f6ed", "M-246 -56h156v4h19v5h12v4h8v16h-7v4h-14v3h-19v3h-155Z");
    path("#d9ddef", "M-94 -40h14v3h11v3h9v4h-10v-3h-9v-3h-15ZM-87 -18v-3h10v-3h9v-2h8v4h-8v3Z");
    path(ink, "M-61 -46h10v3h12v3h2v8h-2v10h-2v9h-2v5h-12v-2h-11v-3h2v-12h2v-12h1Z");
    path("#d5dcf0", "M-59 -44h8v3h10v3h2v5h-2v10h-2v9h-2v4h-9v-2h-10v-1h2v-12h2v-12h1Z");
    path("#fffdf3", "M-59 -44h8v3h10v3h2v5h-2v10h-2v3h-10v-2h-8v-3h1v-12h1Z");
    oval(ink, -51, -18, 4, 4);
    oval(gold, -51, -18, 3, 3);
    box(ivory, -53, -20, 3, 2);
  }

  function thumb(grip) {
    ctx.save();
    ctx.translate(-Math.round(5 * (1 - grip)), Math.round(4 * (1 - grip)));
    path(ink, "M-29 -19h5v-3h6v-2h8v2h8v2h5v6h-3v2h-10v-2h-5v2h-4v2h-7v-3h-3Z");
    path(crease, "M-30 -19h7v-2h6v-1h6v2h8v2h4v4h-10v-2h-7v2h-4v2h-5v-2h-5Z");
    path(skin, "M-31 -22h9v-1h11v2h8v2h4v4h-9v-2h-9v2h-7v1h-4v-2h-3Z");
    box(light, -20, -23, 9, 2);
    box(light, -11, -21, 5, 2);
    box("#c86a62", -6, -20, 6, 5);
    box("#ffada1", -5, -20, 5, 4);
    box("#ffe1cf", -4, -20, 3, 1);
    ctx.restore();
  }

  const root = document.documentElement;
  let current = root.dataset.drink;
  let start = null;
  let returning = false;
  let moving = false;
  let seconds = 0;
  const half = 1200;
  function ease(t, from, to) {
    const p = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return p * p * (3 - 2 * p);
  }

  function paint(time = seconds) {
    seconds = time;
    const large = wide.matches;
    const g = large ? desktop : mobile;
    const x = large ? 49 : 181;
    const y = large ? 229 : 73;
    const scale = large ? 1 : 0.78;
    const elapsed = start === null ? 0 : performance.now() - start;
    // Retarget the incoming order only while the glass is off screen.
    // If already returning, finish placing it, then serve the latest order.
    if (elapsed >= half && !returning) {
      current = root.dataset.drink;
      returning = true;
    }
    if (elapsed >= 2 * half) {
      start = current === root.dataset.drink ? null : performance.now();
      returning = false;
    }
    const t = start === null ? 0 : Math.max(0, Math.min(elapsed, 2 * half - elapsed));
    const reachIn = ease(t, 0, 460);
    const grip = ease(t, 430, 570);
    const lift = ease(t, 560, 750);
    const slide = ease(t, 680, 1090);
    const distance = large ? 146 : x / scale + 40;
    const dx = Math.round(-(x / scale + 40) * slide);
    const dy = Math.round(-10 * lift - 5 * slide);
    const handX = Math.round(-(1 - reachIn) * distance);
    const hot = current === "coffee" || current === "tea";
    ctx.clearRect(-246, -84, 288, 96);
    function hand(draw) {
      ctx.save();
      ctx.translate(handX, Math.round((reachIn - 1) * 10));
      draw(grip);
      ctx.restore();
    }
    if (hot && lift) {
      // Let the little finger tuck under the saucer as it clears the desk.
      ctx.save();
      ctx.translate(0, -Math.round(8 * (1 - lift)));
      path(ink, "M-34 -15h9v8h6v6h10v7h-13v-2h-6v-4h-4v-6h-2Z");
      path(crease, "M-32 -15h6v9h5v7h10v3h-10v-2h-6v-4h-3v-5h-2Z");
      box(skin, -32, -16, 5, 10);
      ctx.restore();
    }
    if (t) hand(reach);
    if (hot) {
      porcelain(current === "tea");
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 25; j++) {
          const wave = j * 0.26 - seconds * 1.45 + i * 2.1;
          ctx.globalAlpha = (large ? 0.5 : 0.9) * (1 - j / 25) * (1 - slide);
          box(ivory, Math.round(-5 + i * 9 + (1 + j / 9) * Math.sin(wave)),
            (current === "tea" ? -34 : -41) - j, large ? 1 : 2, 1);
        }
      }
      ctx.globalAlpha = 1;
    } else crystal(current === "wine", seconds);
    if (t) hand(thumb);

    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.imageSmoothingEnabled = false;
    function drawAt(cx, cy, size) {
      g.drawImage(sprite, Math.round(cx + (dx - 246) * size),
        Math.round(cy + (dy - 84) * size), Math.round(288 * size), Math.round(96 * size));
    }
    if (large) {
      g.globalAlpha = 0.21;
      drawAt(73 - 40 * slide, 176, 0.71);
    }
    g.globalAlpha = 0.48 * (1 - lift);
    g.fillStyle = "#260f21";
    const radius = hot ? 35 : 21;
    for (let row = -7; row <= 7; row++) {
      const r = Math.round(radius * scale * Math.sqrt(1 - (row / 8) ** 2));
      g.fillRect(x - 4 - r, y + row + 2, 2 * r, 1);
    }
    g.globalAlpha = 1;
    drawAt(x, y, scale);
    drawLaptop(g, large, backdrop);
    if (g.canvas.dataset.drink !== current) g.canvas.dataset.drink = current;
  }

  function snap() {
    start = null;
    returning = false;
    current = root.dataset.drink;
    paint();
  }
  document.addEventListener("scene-snap", snap, { signal });
  const observer = new MutationObserver(() => {
    if (!moving) snap();
    else if (start === null && current !== root.dataset.drink) start = performance.now();
  });
  observer.observe(root, { attributes: true, attributeFilter: ["data-drink"] });
  signal.addEventListener("abort", () => {
    observer.disconnect();
    backdrop.onload = null;
  }, { once: true });
  return {
    paint,
    get active() { return start !== null; },
    motion(enabled) {
      moving = enabled;
      if (!moving) snap();
    },
  };
}
