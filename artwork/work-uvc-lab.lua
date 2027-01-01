-- Aseprite -b --script-param dir=. --script artwork/work-uvc-lab.lua
-- Generates the 160x100 (80x50 logical, 2x2 pixel-perfect grid) cover painting for UVC Lab.

local out_dir = (app.params.dir or ".") .. "/public/works/"
local floor, min, max, abs, sqrt, sin = math.floor, math.min, math.max, math.abs, math.sqrt, math.sin

local W, H = 80, 50
local im = Image(W * 2, H * 2, ColorMode.RGB)
local buf = {}

local function clamp(v, lo, hi)
  if v < lo then return lo end
  if v > hi then return hi end
  return v
end

local function mix(a, b, t)
  t = clamp(t, 0, 1)
  local r = floor(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t + 0.5)
  local g = floor(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t + 0.5)
  local bl = floor((a & 255) * (1 - t) + (b & 255) * t + 0.5)
  return (r << 16) | (g << 8) | bl
end

local function px(x, y, k)
  x, y = floor(x), floor(y)
  if x < 0 or x >= W or y < 0 or y >= H then return end
  buf[y * W + x] = k
end

local function get(x, y)
  x, y = floor(x), floor(y)
  if x < 0 or x >= W or y < 0 or y >= H then return 0x131b2c end
  return buf[y * W + x] or 0x131b2c
end

local function blend(x, y, k, alpha)
  x, y = floor(x), floor(y)
  if x < 0 or x >= W or y < 0 or y >= H then return end
  buf[y * W + x] = mix(get(x, y), k, alpha)
end

local function rect(x, y, w, h, k)
  for j = y, y + h - 1 do
    for i = x, x + w - 1 do px(i, j, k) end
  end
end

local function hline(x0, x1, y, k)
  for i = x0, x1 do px(i, y, k) end
end

local function vline(x, y0, y1, k)
  for j = y0, y1 do px(x, j, k) end
end

-- Ordered 2x2 Bayer matrix in [0, 1)
local function bayer(x, y)
  local m = { {0, 2}, {3, 1} }
  return m[(y % 2) + 1][(x % 2) + 1] / 4.0
end

-- 1. Atmospheric dark-slate optical lab wall (y = 0..37)
for y = 0, 37 do
  for x = 0, W - 1 do
    local d = bayer(x, y)
    -- Subtle overhead studio glow centered around camera & bench
    local dx = (x - 42) / 38
    local dy = (y - 20) / 26
    local glow = max(0, 1 - (dx * dx * 0.85 + dy * dy))
    local v = clamp(0.18 + glow * 0.62 - (abs(x - 40) / 48) ^ 2 * 0.25, 0, 1)
    local step = floor(v * 5 + d * 0.75) / 5
    local k = mix(0x121928, 0x2a374e, step)
    -- Faint lab wall architectural tile seams
    if y == 13 or y == 26 then
      k = mix(k, 0x0e1422, 0.28)
    elseif y == 14 or y == 27 then
      k = mix(k, 0x3a4a66, 0.16)
    end
    if x == 38 or x == 58 then
      k = mix(k, 0x0e1422, 0.22)
    end
    -- Warm subtle ambient aura near the amber flask on the right
    local fdx, fdy = (x - 65) / 14, (y - 31) / 13
    local fglow = max(0, 1 - (fdx * fdx + fdy * fdy))
    if fglow > 0 then
      local fg = floor(fglow * 4 + d * 0.7) / 4
      k = mix(k, 0x6e4326, fg * 0.36)
    end
    -- Cool subtle monitor aura on the upper left
    local mdx, mdy = (x - 19) / 19, (y - 17) / 14
    local mglow = max(0, 1 - (mdx * mdx + mdy * mdy))
    if mglow > 0 then
      local mg = floor(mglow * 4 + d * 0.7) / 4
      k = mix(k, 0x385772, mg * 0.28)
    end
    px(x, y, k)
  end
end

-- 2. Optical breadboard workbench (y = 38..49)
for y = 38, H - 1 do
  local t = (y - 38) / 11
  for x = 0, W - 1 do
    local d = bayer(x, y)
    local step = floor((1 - t) * 4 + d * 0.65) / 4
    local k = mix(0x131824, 0x2c364b, step)
    if y == 38 then
      -- Lit rear horizon edge of workbench
      k = mix(0x3a4760, 0x566580, max(0, 1 - abs(x - 42) / 42))
    elseif y == 39 then
      k = mix(0x283246, 0x39455c, max(0, 1 - abs(x - 42) / 42))
    end
    -- Subtle warm reflection pool from the amber flask
    local fdx = (x - 65) / 12
    local fdy = (y - 40) / 6
    local fl = max(0, 1 - (fdx * fdx + fdy * fdy))
    if fl > 0 then
      k = mix(k, 0xc8742a, floor(fl * 4 + d * 0.7) / 4 * 0.42)
    end
    -- Subtle cool cyan/gold reflection pool from color-bar monitor
    local mdx = (x - 18) / 13
    local mdy = (y - 40) / 5
    local ml = max(0, 1 - (mdx * mdx + mdy * mdy))
    if ml > 0 then
      k = mix(k, 0x4b7788, floor(ml * 3 + d * 0.7) / 3 * 0.25)
    end
    px(x, y, k)
  end
end

-- Optical table threaded mounting holes (subtle grid on bench)
for _, hy in ipairs({41, 45}) do
  local spacing = hy == 41 and 6 or 7
  local offset = hy == 41 and 4 or 3
  for hx = offset, W - 4, spacing do
    blend(hx, hy, 0x0b0f18, 0.7)
    blend(hx, hy + 1, 0x45536b, 0.28)
  end
end

-- 3. Rear-left calibration monitor showing UVC Lab color-bar test chart
-- Monitor stand & shadow
rect(14, 37, 10, 2, 0x0d121d)
rect(17, 27, 4, 10, 0x1e2533)
vline(17, 27, 36, 0x2c3648)
vline(20, 27, 36, 0x131824)
hline(14, 23, 36, 0x2b3446)
hline(15, 22, 35, 0x3b475e)

-- Monitor housing / bezel (x = 5..33, y = 7..27)
rect(6, 7, 27, 21, 0x1b212e)
hline(6, 32, 7, 0x424e66) -- top bevel highlight
vline(5, 8, 26, 0x2c3547)
vline(33, 8, 26, 0x121722)
hline(6, 32, 27, 0x10141e)
-- Tiny inner bezel recess
rect(6, 8, 27, 18, 0x10141d)
-- Power LED on lower-right bezel
px(31, 26, 0xff9342)
px(29, 26, 0x3a455a)

-- Color bars screen (x = 7..30 = 24px = 8 bars x 3px; y = 9..24)
local bars = {
  0xdad8d0, -- ivory
  0xe4bd47, -- yellow-gold
  0x57bfb6, -- cyan-teal
  0x4ea86d, -- green
  0xc6649c, -- magenta
  0xdc5a4a, -- vermilion
  0x3f71be, -- cobalt
  0x262a34, -- dark slate
}
for b = 1, 8 do
  local bx = 7 + (b - 1) * 3
  local col = bars[b]
  for y = 9, 18 do
    local shade = 1.0
    if y == 9 then shade = 0.88 end
    if y % 2 == 0 then shade = shade * 0.93 end
    local k = mix(0x10141e, col, shade)
    for dx = 0, 2 do
      local kx = k
      if dx == 2 then kx = mix(k, 0x10141e, 0.08) end
      px(bx + dx, y, kx)
    end
  end
end
-- Grayscale ramp (y = 19..21)
for x = 7, 30 do
  local t = (x - 7) / 23
  local k = mix(0x1d222e, 0xd8dce4, t)
  px(x, 19, mix(k, 0x10141e, 0.15))
  px(x, 20, k)
  px(x, 21, mix(k, 0x10141e, 0.1))
end
-- Resolution checker strip (y = 22..24)
for y = 22, 24 do
  for x = 7, 30 do
    local freq = (x < 15) and 2 or 1
    local on = ((floor((x - 7) / freq) + (y - 22)) % 2) == 0
    px(x, y, on and 0xc6ccd8 or 0x202634)
  end
end
-- Subtle diagonal glass sheen across the monitor screen
for i = 0, 14 do
  blend(9 + i, 9 + floor(i * 0.7), 0xffffff, 0.12)
  blend(10 + i, 9 + floor(i * 0.7), 0xffffff, 0.07)
end

-- 4. Braided USB cable curving from camera left off the workbench edge
local cable_pts = {
  {28, 30}, {27, 30}, {26, 31}, {25, 32}, {25, 34},
  {24, 36}, {23, 37}, {21, 38}, {19, 39}, {16, 40},
  {13, 40}, {9, 41}, {5, 41}, {0, 42}
}
for i = 1, #cable_pts - 1 do
  local x0, y0 = cable_pts[i][1], cable_pts[i][2]
  local x1, y1 = cable_pts[i + 1][1], cable_pts[i + 1][2]
  local steps = max(abs(x1 - x0), abs(y1 - y0), 1)
  for s = 0, steps do
    local cx = floor(x0 + (x1 - x0) * s / steps + 0.5)
    local cy = floor(y0 + (y1 - y0) * s / steps + 0.5)
    -- Shadow underneath cable on bench
    if cy >= 38 then
      blend(cx, cy + 2, 0x090c14, 0.65)
    end
    px(cx, cy + 1, 0x151924)
    px(cx, cy, ((cx + cy) % 2 == 0) and 0x3b4458 or 0x2a3142)
  end
end
-- USB-C plug collar entering camera left side
rect(26, 29, 3, 3, 0x3a4354)
hline(26, 28, 29, 0x5d6a82)
hline(26, 28, 31, 0x181d28)

-- 5. Centerpiece: Precision UVC Camera on Optical Mount
-- Contact shadow on bench under mount
for x = 33, 51 do
  local d = abs(x - 42) / 9
  if d < 1 then
    blend(x, 41, 0x080b12, (1 - d * d) * 0.75)
    blend(x, 42, 0x080b12, (1 - d * d) * 0.45)
  end
end
-- Machined tripod / optical rail base (x = 36..48, y = 34..41)
rect(37, 39, 11, 2, 0x222938)
hline(36, 48, 40, 0x181d28)
hline(37, 47, 39, 0x455269)
-- Vertical post
rect(40, 34, 5, 6, 0x273042)
vline(40, 34, 39, 0x4a5770)
vline(41, 34, 39, 0x374359)
vline(44, 34, 39, 0x141924)
-- Anodized amber locking thumbscrew on right of post
rect(45, 36, 3, 2, 0xe27e30)
px(45, 36, 0xffb76b)
px(47, 37, 0x8f3f19)

-- Camera outer cast shadow onto rear monitor edge
for y = 16, 34 do
  blend(28, y, 0x0a0e18, 0.55)
  blend(27, y, 0x0a0e18, 0.25)
end

-- Top shutter button (x = 33..36, y = 13..15)
rect(33, 13, 4, 2, 0xf2a452)
hline(33, 36, 13, 0xffd292)
px(36, 14, 0xa85220)
hline(32, 37, 15, 0x6b2f1b)

-- Top alignment rail / hot-shoe accent (x = 46..50, y = 14)
hline(46, 50, 14, 0x4b566b)
hline(47, 49, 14, 0x6c7a94)

-- Camera body (chamfered rounded rectangle x = 29..55, y = 15..34)
-- Rich faceted terracotta/orange body (homage to uvc-lab.png & ORANGE accent)
for y = 15, 34 do
  local x0, x1 = 29, 55
  if y == 15 then x0, x1 = 31, 53
  elseif y == 16 then x0, x1 = 30, 54
  elseif y == 34 then x0, x1 = 31, 53
  elseif y == 33 then x0, x1 = 30, 54
  end
  for x = x0, x1 do
    -- Faceted low-poly shading inspired by assets/uvc-lab.png
    local u = (x - 29) / 26
    local v = (y - 15) / 19
    local k
    if y <= 17 then
      k = mix(0xffa452, 0xe87a2e, u)
    elseif y >= 32 then
      k = mix(0x9a331d, 0x681f16, u)
    else
      -- Diagonal facet plane across camera front
      local diag = u * 0.65 + v * 0.85
      if diag < 0.52 then
        k = 0xf48d3b
      elseif diag < 0.82 then
        k = 0xd96324
      elseif diag < 1.12 then
        k = 0xb9451e
      else
        k = 0x8f2d1a
      end
    end
    px(x, y, k)
  end
end

-- Crisp top highlight rim & dark charcoal side grip strips
hline(31, 52, 15, 0xffc680)
px(30, 16, 0xffb466)
hline(31, 53, 34, 0x4c1714)
-- Left & right dark anodized grip plates (with subtle warm bounce from flask on right)
for y = 18, 31 do
  px(29, y, 0x29303f)
  px(30, y, (y % 2 == 0) and 0x3b455a or 0x2f3749)
  local right_inner = (y % 2 == 0) and 0x2a3142 or 0x202636
  local right_outer = 0x161b26
  if y >= 25 then
    right_outer = mix(right_outer, 0xc86b28, 0.28)
    right_inner = mix(right_inner, 0xa85822, 0.14)
  end
  px(54, y, right_inner)
  px(55, y, right_outer)
end
-- Status indicator LED (upper-left) & subtle vent ticks (upper-right)
px(32, 18, 0x1c262c)
px(33, 18, 0x74f0c6)
for vx = 50, 52 do
  px(vx, 18, 0x6a2818)
  px(vx, 20, 0x6a2818)
end

-- 6. Large Precision Circular Optical Lens (cx = 42.5, cy = 24.5)
local lcx, lcy = 42.5, 24.5
for y = 15, 34 do
  for x = 32, 53 do
    local dx, dy = x - lcx, y - lcy
    local r = sqrt(dx * dx + dy * dy)
    if r <= 9.2 and r > 8.1 then
      -- Soft shadow ring where lens bezel meets camera body
      blend(x, y, 0x381210, 0.72)
    elseif r <= 8.1 and r > 6.5 then
      -- Outer faceted champagne-amber / anodized lens bezel
      local ang = (dx + dy) / 10
      local k
      if ang < -0.45 then
        k = 0xffcf88
      elseif ang < 0.0 then
        k = 0xea9848
      elseif ang < 0.55 then
        k = 0xb85e24
      else
        k = 0x702d18
      end
      px(x, y, k)
    elseif r <= 6.5 and r > 5.5 then
      -- Inner recessed matte charcoal barrel
      local k = (dx + dy < 0) and 0x1a1e2a or 0x343d52
      px(x, y, k)
    elseif r <= 5.5 then
      -- Deep multi-coated optical glass lens
      local k
      if r > 4.6 then
        -- Outer glass rim refraction (indigo / plum)
        k = (dx < 0) and 0x34214d or 0x201536
      elseif r > 3.1 then
        -- Mid optical element (rich aubergine-violet)
        k = (dx + dy < 0) and 0x452660 or 0x26123a
      elseif r > 1.7 then
        -- Inner aperture ring
        k = 0x160a26
      else
        -- Deep optical center pupil
        k = 0x0c0617
      end
      px(x, y, k)
    end
  end
end

-- Crisp specular highlights & anti-reflective coating glints on the lens glass
-- Upper-left main curved reflection
px(39, 21, 0xffe6e2)
px(40, 20, 0xffffff)
px(41, 20, 0xffd2cc)
px(39, 22, 0xd89eb8)
px(40, 21, 0xf2bec4)
-- Small sharp secondary cyan-teal AR coating reflection (lower-right)
px(45, 27, 0x58cfc8)
px(46, 26, 0x9ef0ea)
px(45, 26, 0x347c94)
-- Subtle violet inner ring catchlight
px(41, 23, 0x623b8a)
px(44, 24, 0x3c255e)

-- 7. Right-hand Subject: Illuminated Amber Erlenmeyer Flask (center x = 65.5, y = 19..39)
-- Contact shadow on workbench beneath flask
for x = 58, 73 do
  local d = abs(x - 65.5) / 7.5
  if d < 1 then
    blend(x, 40, 0x080b12, (1 - d * d) * 0.72)
    blend(x, 41, 0x080b12, (1 - d * d) * 0.35)
  end
end

-- Flask geometry helper: returns half-width of outer flask at row y
local function flask_hw(y)
  if y == 19 then return 2.6 end -- flared lip
  if y >= 20 and y <= 24 then return 1.6 end -- slender neck
  if y >= 25 and y <= 38 then
    local t = (y - 24) / 14
    return 1.6 + t * 5.3
  end
  if y == 39 then return 6.0 end -- rounded base
  return -1
end

local fcx = 65.5
for y = 19, 39 do
  local hw = flask_hw(y)
  if hw > 0 then
    local x0 = floor(fcx - hw + 0.5)
    local x1 = floor(fcx + hw + 0.5)
    for x = x0, x1 do
      local is_edge = (x == x0 or x == x1 or y == 19 or y == 39)
      local is_liquid = (y >= 30 and y <= 38 and x > x0 and x < x1)
      if is_edge then
        -- Glass wall rim: cool bright highlight on left/top, darker muted glass on right/bottom
        if y == 19 then
          px(x, y, (x <= fcx) and 0xf2f8fc or 0xa8c2d2)
        elseif y == 39 then
          px(x, y, mix(0x7c4a26, 0xd8a86a, max(0, 1 - abs(x - fcx) / 6)))
        elseif x == x0 then
          px(x, y, (y >= 30) and 0xffe4aa or 0xd8ecf6)
        else
          px(x, y, (y >= 30) and 0xa86428 or 0x6f879e)
        end
      elseif is_liquid then
        -- Luminous golden-amber liquid inside the flask
        local u = (x - x0) / max(1, x1 - x0)
        local v = (y - 30) / 8
        local k
        if y == 30 then
          -- Bright liquid meniscus surface
          k = (u < 0.65) and 0xffe394 or 0xf2b54c
        elseif u < 0.22 then
          -- Left refractive bright streak
          k = mix(0xffd67a, 0xf4a236, v)
        elseif u > 0.78 then
          -- Right deeper amber shadow
          k = mix(0xc8641e, 0x8c3814, v)
        else
          -- Rich glowing golden core
          k = mix(0xf6aa38, 0xc85d1c, v * 0.85 + (u - 0.3) * 0.25)
        end
        px(x, y, k)
      else
        -- Transparent upper glass cavity (lightly tinted over dark wall)
        local u = (x - x0) / max(1, x1 - x0)
        if u < 0.30 then
          blend(x, y, 0xd8eef8, 0.34)
        elseif u > 0.75 then
          blend(x, y, 0x7694ae, 0.22)
        else
          blend(x, y, 0xa8c6dc, 0.14)
        end
      end
    end
  end
end
-- Crisp glass vertical specular gleam & tiny bubbles inside amber liquid
px(64, 21, 0xffffff)
px(64, 22, 0xe8f6ff)
px(63, 27, 0xffffff)
px(62, 29, 0xfff4d6)
px(64, 33, 0xfff0b8) -- bubble 1
px(67, 35, 0xffe090) -- bubble 2
px(65, 36, 0xfff2c4) -- bubble 3

-- 8. Subtle Viewfinder Corner Brackets (UVC Lab brand signature from studio.rs)
local ret = 0xff9342
local function corner(cx, cy, sx, sy)
  for i = 0, 3 do
    blend(cx + sx * i, cy, ret, (i == 3) and 0.55 or 0.85)
    blend(cx, cy + sy * i, ret, (i == 3) and 0.55 or 0.85)
  end
end
corner(4, 4, 1, 1)
corner(75, 4, -1, 1)
corner(4, 45, 1, -1)
corner(75, 45, -1, -1)

-- Render 80x50 logical buffer onto 160x100 PNG as crisp 2x2 pixel blocks
for y = 0, H - 1 do
  for x = 0, W - 1 do
    local k = buf[y * W + x] or 0x121928
    local c = app.pixelColor.rgba((k >> 16) & 255, (k >> 8) & 255, k & 255, 255)
    local px0, py0 = x * 2, y * 2
    im:drawPixel(px0, py0, c)
    im:drawPixel(px0 + 1, py0, c)
    im:drawPixel(px0, py0 + 1, c)
    im:drawPixel(px0 + 1, py0 + 1, c)
  end
end

im:saveAs(out_dir .. "uvc-lab.png")
