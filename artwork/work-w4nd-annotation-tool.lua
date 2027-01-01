-- Aseprite -b --script-param dir=. --script artwork/work-w4nd-annotation-tool.lua
-- 160x100 pixel-art cover painting for W4ND Annotation Tool (drawn on an 80x50 2x2 grid).

local dir = app.params.dir or "."
local outDir = dir .. "/public/works"
app.fs.makeAllDirectories(outDir)

local W, H = 80, 50
local im = Image(W * 2, H * 2, ColorMode.RGB)
local floor, min, max, abs, sin, cos, sqrt =
  math.floor, math.min, math.max, math.abs, math.sin, math.cos, math.sqrt

local function mix(a, b, t)
  t = max(0, min(1, t))
  local n = 0
  for j = 0, 16, 8 do
    local ca = (a >> j) & 255
    local cb = (b >> j) & 255
    n = n + (floor(ca * (1 - t) + cb * t + 0.5) << j)
  end
  return n
end

local function px(x, y, k)
  if x < 0 or x >= W or y < 0 or y >= H then return end
  local c = app.pixelColor.rgba((k >> 16) & 255, (k >> 8) & 255, k & 255, 255)
  local sx, sy = x * 2, y * 2
  im:drawPixel(sx, sy, c)
  im:drawPixel(sx + 1, sy, c)
  im:drawPixel(sx, sy + 1, c)
  im:drawPixel(sx + 1, sy + 1, c)
end

local function getHex(x, y)
  if x < 0 or x >= W or y < 0 or y >= H then return 0x132033 end
  local p = im:getPixel(x * 2, y * 2)
  return (app.pixelColor.rgbaR(p) << 16) + (app.pixelColor.rgbaG(p) << 8) + app.pixelColor.rgbaB(p)
end

local function blendPx(x, y, k, alpha)
  if x < 0 or x >= W or y < 0 or y >= H then return end
  px(x, y, mix(getHex(x, y), k, alpha))
end

local function checker(x, y)
  return ((x + y) % 2) * 0.42
end

-- 1. Deep steel-blue twilight studio sky (echoes W4ND's CustomBlueTheme & museum gallery harmony)
for y = 0, H - 1 do
  for x = 0, W - 1 do
    local v = y / (H - 1)
    -- Soft radiance centered around the star burst (40, 10)
    local dx = (x - 40) / 36
    local dy = (y - 10) / 22
    local glow = max(0, 1 - (dx * dx + dy * dy))
    -- Gentle horizon twilight lift near y ~ 24
    local horizon = max(0, 1 - abs(v - 0.44) * 2.4) * 0.24
    local t = max(0, min(1, 0.08 + horizon + 0.56 * (glow ^ 1.8)))
    -- Quantize to 10 refined steps with subtle museum-style checkerboard dither
    local q = floor(t * 10 + checker(x, y)) / 10
    local k = mix(0x111d30, 0x3b638f, q)
    -- Subtle warm twilight blush right along the low horizon band
    if v > 0.34 and v < 0.54 then
      local hband = max(0, 1 - abs(v - 0.44) / 0.10)
      k = mix(k, 0x526b8f, hband * 0.22)
    end
    px(x, y, k)
  end
end

-- Distant quiet mountain ridge along the horizon (harmonizes with kawaharu.dev)
local function ridgeY(x)
  return floor(
    24.5
    - 2.4 * sin(x * 0.072 + 0.5)
    - 1.3 * sin(x * 0.155 - 0.7)
    - (x * 0.045)
  )
end

for x = 0, W - 1 do
  local ry = ridgeY(x)
  for y = ry, H - 1 do
    local dy = y - ry
    local t = min(1, dy / 9)
    local k = (dy == 0) and 0x2c4564 or mix(0x213650, 0x162538, t)
    px(x, y, k)
  end
end

-- 2. Pastoral foreground hillside (slopes gently up to the right)
local function hillY(x)
  return floor(
    30.2
    - 0.105 * x
    + 1.2 * sin(x * 0.085 + 1.1)
    + 0.55 * cos(x * 0.20)
  )
end

for x = 0, W - 1 do
  local hy = hillY(x)
  for y = hy, H - 1 do
    local dy = y - hy
    local contour = 0.5 + 0.28 * sin(x * 0.14 + y * 0.09) + 0.18 * cos(x * 0.25 - y * 0.14)
    local crest = max(0, 1 - dy / 11) * 0.48
    local t = max(0, min(1, 0.18 + crest + contour * 0.24 - (y / H) * 0.16))
    local q = floor(t * 7 + checker(x, y)) / 7
    if dy == 0 then
      -- Soft moonlit meadow ridge edge
      px(x, y, ((x + hy) % 3 == 0) and 0x4f7868 or 0x3c6057)
    else
      local k = mix(0x16252f, 0x3b614d, q)
      px(x, y, k)
    end
  end
end

-- Subtle painterly meadow shadow bands & tiny horizontal pasture highlights
for y = 42, 48 do
  for x = 0, W - 1 do
    local depth = (y - 41) / 8
    blendPx(x, y, 0x101c26, depth * 0.42)
  end
end

-- 3. Hand-crafted pixel-art segmented sheep masks (echoing W4ND's coco_sheep)
-- Legend:
--   '.' = transparent
--   'o' = crisp mask outline
--   '1' = shaded wool / underside
--   '2' = mid vivid mask tone
--   '3' = bright fluffy wool highlight
--   '4' = top rim specular
--   'f' = darker face/ear tone within the mask

local sheepStandingLeft = {
  "......oooooo.....",
  "....oo344443oo...",
  "...o3344333322o..",
  ".ooo23333322221o.",
  "offo222332222111o",
  "offo122222221111o",
  ".ooo.o122221111o.",
  ".....o11111111o..",
  "......o1o..o1o...",
  "......o1o..o1o...",
  "......oo....oo...",
}

local sheepGrazingLeft = {
  ".......oooooo....",
  ".....oo344443oo..",
  "....o3344333322o.",
  "...o233333222211o",
  "..o2222332222111o",
  ".o1o222222221111o",
  "offo.o122221111o.",
  "offo..o1111111o..",
  ".oo....o1o.o1o...",
  ".......o1o.o1o...",
  ".......oo...oo...",
}

local function drawSheep(ox, oy, sprite, pal)
  local sw = #sprite[1]
  local sh = #sprite
  -- Grounded contact shadow beneath legs
  for dx = 4, sw - 3 do
    blendPx(ox + dx, oy + sh - 1, 0x0a131d, 0.48)
    blendPx(ox + dx, oy + sh, 0x0a131d, 0.25)
  end
  for r = 1, sh do
    local row = sprite[r]
    for c = 1, sw do
      local ch = row:sub(c, c)
      if ch ~= "." then
        px(ox + c - 1, oy + r - 1, pal[ch])
      end
    end
  end
end

-- Mask 1: Luminous Cyan (left hillside)
local cyanPal = {
  o = 0x124869,
  f = 0x1b6d9c,
  ["1"] = 0x228ac2,
  ["2"] = 0x42c4f0,
  ["3"] = 0x7ce6ff,
  ["4"] = 0xcdf8ff,
}
drawSheep(8, 30, sheepStandingLeft, cyanPal)

-- Mask 2: Vivid Magenta-Rose (center-lower hillside)
local magentaPal = {
  o = 0x5c143d,
  f = 0x8c2059,
  ["1"] = 0xb52b73,
  ["2"] = 0xe84d9a,
  ["3"] = 0xff82bf,
  ["4"] = 0xffc7e4,
}
drawSheep(29, 33, sheepGrazingLeft, magentaPal)

-- Mask 3: Luminous Golden-Yellow (upper-right hillside — actively selected & re-cut)
local goldPal = {
  o = 0x6b450b,
  f = 0xa36d14,
  ["1"] = 0xc98d1a,
  ["2"] = 0xf2c530,
  ["3"] = 0xffe66e,
  ["4"] = 0xfffad0,
}
drawSheep(53, 24, sheepStandingLeft, goldPal)

-- Crisp pixel bounding-box corner brackets around the active gold mask
local bx1, by1, bx2, by2 = 51, 22, 71, 36
local bracketCol = 0xd2f3ff
local function corner(x, y, dx, dy)
  px(x, y, bracketCol)
  px(x + dx, y, bracketCol)
  px(x + 2 * dx, y, bracketCol)
  px(x, y + dy, bracketCol)
  px(x, y + 2 * dy, bracketCol)
end
corner(bx1, by1, 1, 1)
corner(bx2, by1, -1, 1)
corner(bx1, by2, 1, -1)
corner(bx2, by2, -1, -1)

-- Subtle dotted bounding edges
for x = bx1 + 5, bx2 - 5, 3 do
  blendPx(x, by1, 0x9cdaf5, 0.50)
  blendPx(x, by2, 0x9cdaf5, 0.42)
end

-- Interactive click-refinement pins: emerald (+ Include) & coral (- Exclude)
local function drawPin(cx, cy, core, ring)
  px(cx - 1, cy, ring); px(cx + 1, cy, ring)
  px(cx, cy - 1, ring); px(cx, cy + 1, ring)
  px(cx, cy, core)
end
drawPin(62, 28, 0x54f59d, 0x103828) -- + Include on active gold sheep
drawPin(59, 38, 0xff6b75, 0x471520) -- - Exclude on ground beneath

-- 4. Hero Glass Magic Wand (W4ND) in upper-left sky, angled diagonally up-right like assets/icon.png
local wx1, wy1 = 10.5, 22.0
local wx2, wy2 = 29.0, 9.0
local wdx, wdy = wx2 - wx1, wy2 - wy1
local wlen = sqrt(wdx * wdx + wdy * wdy)
local ux, uy = wdx / wlen, wdy / wlen
-- Perpendicular pointing UP-LEFT (since uy < 0 and ux > 0, (uy, -ux) points (-, -) = up-left!)
local nx, ny = uy, -ux

-- Soft cast shadow slightly below-right of wand
for y = 7, 26 do
  for x = 8, 33 do
    local pxv, pyv = x - (wx1 + 1.0), y - (wy1 + 1.5)
    local proj = pxv * ux + pyv * uy
    local perp = abs(pxv * nx + pyv * ny)
    if proj >= -1.0 and proj <= wlen + 1.0 and perp <= 2.2 then
      blendPx(x, y, 0x091220, 0.38)
    end
  end
end

-- Wand body: dark glass outline, translucent frosted steel-blue barrel, bright upper-left highlight,
-- iconic crisp white collar band, and luminous crystal tip
for y = 6, 25 do
  for x = 7, 32 do
    local pxv, pyv = x - wx1, y - wy1
    local proj = pxv * ux + pyv * uy
    -- perp > 0 is UP-LEFT (lit side); perp < 0 is DOWN-RIGHT (shaded side)
    local perp = pxv * nx + pyv * ny
    local clamped = max(0, min(wlen, proj))
    local capX = x - (wx1 + ux * clamped)
    local capY = y - (wy1 + uy * clamped)
    local dist = sqrt(capX * capX + capY * capY)
    if dist <= 2.15 then
      local t = proj / wlen
      if t >= 0.65 and t <= 0.84 then
        -- Crisp white wand collar band
        if perp > 0.6 then
          px(x, y, 0xffffff)
        elseif perp > -0.55 then
          px(x, y, 0xe8f3fc)
        else
          px(x, y, 0xa8c3dc)
        end
      elseif t > 0.84 then
        -- Translucent glowing crystal tip
        if perp > 0.4 then
          px(x, y, 0xf7fdff)
        elseif perp > -0.6 then
          px(x, y, 0xc4e7fc)
        else
          px(x, y, 0x7aa8cf)
        end
      else
        -- Frosted glass handle: crisp bright upper-left rim, cool translucent body, deep lower-right rim
        if dist > 1.45 and perp > 0.15 then
          px(x, y, 0xe0f2ff)
        elseif dist > 1.45 and perp <= 0.15 then
          px(x, y, 0x355173)
        elseif perp > 0.45 then
          px(x, y, 0xa8cbe8)
        elseif perp > -0.55 then
          px(x, y, 0x678cb3)
        else
          px(x, y, 0x4b6d94)
        end
      end
    end
  end
end

-- 5. Crisp 4-point starlight sparkles (echoing assets/icon.png) + magic stardust arc
local function drawStar4(cx, cy, rx, ry, core, mid, glow)
  for dy = -ry, ry do
    for dx = -rx, rx do
      local m = abs(dx) / (rx + 0.5) + abs(dy) / (ry + 0.5)
      if m < 0.85 then
        blendPx(cx + dx, cy + dy, glow, (1 - m) * 0.45)
      end
    end
  end
  for i = -rx, rx do
    local a = abs(i)
    if a == 0 then
      px(cx, cy, core)
    elseif a <= rx - 2 then
      px(cx + i, cy, mid)
    else
      blendPx(cx + i, cy, mid, 0.72)
    end
  end
  for j = -ry, ry do
    local a = abs(j)
    if a == 0 then
      px(cx, cy, core)
    elseif a <= ry - 2 then
      px(cx, cy + j, mid)
    else
      blendPx(cx, cy + j, mid, 0.72)
    end
  end
  if rx >= 4 then
    px(cx - 1, cy - 1, core); px(cx + 1, cy - 1, core)
    px(cx - 1, cy + 1, core); px(cx + 1, cy + 1, core)
    blendPx(cx - 2, cy - 1, mid, 0.65); blendPx(cx + 2, cy - 1, mid, 0.65)
    blendPx(cx - 2, cy + 1, mid, 0.65); blendPx(cx + 2, cy + 1, mid, 0.65)
    blendPx(cx - 1, cy - 2, mid, 0.65); blendPx(cx + 1, cy - 2, mid, 0.65)
    blendPx(cx - 1, cy + 2, mid, 0.65); blendPx(cx + 1, cy + 2, mid, 0.65)
  end
end

-- Main radiant 4-point star + two companion sparkles (cleanly separated from wand tip)
drawStar4(40, 10, 5, 5, 0xfffef5, 0xd8f5ff, 0x7ac3ed)
drawStar4(33, 5, 2, 2, 0xfffef5, 0xc7ecff, 0x6eaad6)
drawStar4(48, 7, 2, 2, 0xfff8d6, 0xffe494, 0x9aa8cf)

-- Shimmering arc of segmentation motes curving from the wand's star to the active golden mask
local motes = {
  {46, 13, 0xfff5bd, 0.95},
  {50, 15, 0x8ae8ff, 0.90},
  {54, 17, 0xffa6d4, 0.85},
  {58, 19, 0xffe785, 0.92},
  {61, 21, 0xfffef5, 0.90},
  {35, 16, 0x9be6ff, 0.72},
  {25, 21, 0x8cd9ff, 0.58},
  {43, 19, 0xffb3da, 0.65},
}
for _, m in ipairs(motes) do
  blendPx(m[1], m[2], m[3], m[4])
end

-- Quiet distant night stars in the open sky
local stars = {
  {58, 5, 0.68}, {65, 9, 0.82}, {72, 5, 0.58}, {74, 13, 0.72},
  {67, 15, 0.52}, {55, 11, 0.48}, {7, 6, 0.55}, {15, 4, 0.62}, {22, 6, 0.45},
}
for _, s in ipairs(stars) do
  blendPx(s[1], s[2], 0xdcf0ff, s[3])
end

im:saveAs(outDir .. "/w4nd-annotation-tool.png")
