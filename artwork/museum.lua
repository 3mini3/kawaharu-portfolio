-- Aseprite -b --script-param dir=. --script artwork/museum.lua
local out=app.params.dir.."/public/museum/"
local floor,min,max,abs,sin,rand=math.floor,math.min,math.max,math.abs,math.sin,math.random
local im
local function start(w,h) im=Image(w,h,ColorMode.RGB) end
local function save(name) im:saveAs(out..name..".png") end
local function mix(a,b,t)
 t=max(0,min(1,t))
 local n=0
 for j=0,16,8 do n=n+(floor(((a>>j)&255)*(1-t)+((b>>j)&255)*t+.5)<<j) end
 return n
end
local function box(x,y,w,h,k)
 local c=app.pixelColor.rgba(k>>16,(k>>8)&255,k&255,255)
 for j=max(0,y),min(im.height-1,y+h-1) do
  for i=max(0,x),min(im.width-1,x+w-1) do im:drawPixel(i,j,c) end
 end
end
local function rim(x,y,w,h,a,b)
 box(x,y,w,1,a);box(x,y,1,h,a)
 box(x,y+h-1,w,1,b);box(x+w-1,y,1,h,b)
end
-- Slim oak moulding, linen mat, and a one-pixel inner shadow.
start(142,94)
for i,p in ipairs({
 {0xe5bc8c,0x523d34},{0xe5bc8c,0x523d34},{0xac7a4e,0xc79867},
 {0xac7a4e,0xc79867},{0xfcf9ef,0xfcf9ef},{0xfcf9ef,0xfcf9ef},{0xc7c4bd,0xfffdf8}
}) do rim(i-1,i-1,144-2*i,96-2*i,p[1],p[2]) end
save("frame")
start(84,16)
box(0,0,84,16,0xfaf9f2)
rim(0,0,84,16,0xfffef9,0xc3c1ba)
rim(1,1,82,14,0xfffef9,0xc3c1ba)
box(4,4,2,8,0x9b8262)
save("plate")
-- One 480 x 300 bay, or a portrait composition on a 160 x 300 grid.
local function hall(night,mobile)
 math.randomseed(318)
 local W=mobile and 160 or 480
 start(W,300)
 local function tone(a,b) return night and b or a end
 local deep=tone(0x64727f,0x050d1a)
 local shade=tone(0xafbecb,0x132138)
 local mid=tone(0xe2e7e7,0x263753)
 local light=tone(0xf4f4ef,0x455673)
 local white=tone(0xfffef8,0x73859e)
 local centers=mobile and {80} or {153,327}
 -- Large honed slabs with fine calcite veins and angled skylight.
 for y=0,298,2 do for x=0,W-2,2 do
  local u=x+floor(y*.62)
  local vein=sin(.044*u+sin(y*.055+x*.02)+.15*sin(x*.23+y*.16)+rand()*.08)
  local t=.75+.08*sin(x*.028)+.065*sin(y*.032)-.46*(abs(2*x/W-1)^4)
  if vein>.95 then t=t-(vein-.95)*3 end
  if y%112==0 or (x-W//2)%166==0 then t=t-.19 end
  if y%112==2 then t=t+.09 end
  local dither=((x+y)//2)%2*.38
  t=floor(t*12+dither)/12
  local k=mix(shade,white,t)
  if night then
   k=mix(deep,mid,t-.09)
   for _,cx in ipairs(centers) do
    local dx=abs(x-cx)
    local beam=max(0,1-(dx/(6+y*.92))^2)
    local pool=max(0,1-((y-78)/180)^2-(dx/125)^2)
    k=mix(k,0xffe7be,floor(beam*pool*10+dither)*.037)
   end
  else
   local ray=(u+50)%268
   if ray<83 or (ray>90 and ray<109) then k=mix(k,0xfffdf0,.52) end
  end
  box(x,y,2,2,mix(k,deep,max(0,8-y//4)*.065))
 end end
 -- Recessed linear lights over the exhibits and a shadow gap behind each pier.
 for _,cx in ipairs(centers) do
  local r=mobile and 35 or 60
  box(cx-r,0,2*r,2,deep)
  box(cx-r,2,2*r,2,tone(0xfffdf2,0xffdeb0))
  box(cx-10,2,20,4,0xfff6dd)
 end
 for _,s in ipairs({-1,1}) do
  local w=mobile and 16 or 46
  for i=0,w+14,2 do
   local x=s==1 and i or W-i-2
   for y=0,298,2 do
    local k
    if i<w then
     local edge=i>w-6
     local tint=edge and .11 or .75+.07*sin(i*.14)
     if i==w-6 then tint=1 end
     if i<w-9 and i%8==0 then tint=tint-.15 end
     if y%112==0 then tint=tint-.08 end
     if night then tint=tint*.45 end
     k=mix(shade,white,tint)
     if edge then k=mix(deep,shade,(i-w+5)/6) end
     if not night and (x+floor(y*.62)+50)%268<83 then k=mix(k,white,.28) end
     box(x,y,2,2,k)
    else
     local p=im:getPixel(x,y)
     k=(app.pixelColor.rgbaR(p)<<16)+(app.pixelColor.rgbaG(p)<<8)+app.pixelColor.rgbaB(p)
     box(x,y,2,2,mix(k,deep,.30*(1-(i-w)/15)^2))
    end
   end
  end
 end
 save((mobile and "portrait-" or "wall-")..(night and "night" or "day"))
end
for _,night in ipairs({false,true}) do
 hall(night,false);hall(night,true)
 start(142,94)
 local k=night and 0x728299 or 0x95a3ac
 for _,x in ipairs({0,140}) do for _,y in ipairs({0,92}) do
  box(x==0 and 0 or 132,y,10,2,k)
  box(x,y==0 and 0 or 84,2,10,k)
 end end
 box(68,46,6,2,k);box(70,44,2,6,k)
 save(night and "relief-night" or "relief-day")
end

-- The same home panorama at gallery scale. Preserve hard mountain silhouettes.
for _,name in ipairs({"sky","land"}) do
 local src=Image{fromFile=app.params.dir.."/public/"..name..".png"}
 start(160,100)
 for y=0,99 do for x=0,159 do
  im:drawPixel(x,y,src:getPixel(3*x+1,3*y+1))
 end end
 save(name)
end

-- A single protective pane in front of the whole wall. Group the reflections
-- in pairs like the mullions of a clerestory, on the same two-pixel grid.
local function glass(mobile,night)
 local w=mobile and 160 or 480
 start(w,300)
 local function tint(x,y,width,height,k,alpha)
  local c=app.pixelColor.rgba(k>>16,(k>>8)&255,k&255,alpha)
  for j=y,y+height-1 do for i=max(x,0),min(x+width-1,w-1) do
   im:drawPixel(i,j,c)
  end end
 end
 if night then
  -- Narrow paired glints fade before reaching the catalogue text.
  for _,origin in ipairs(mobile and {52,166} or {82,232,428}) do
   for y=2,192,2 do
    local x=origin-2*floor(y*(mobile and .18 or .28))
    local alpha=floor(40*(1-y/194))
    tint(x,y,mobile and 4 or 8,2,0xcce4ff,alpha)
    tint(x+(mobile and 8 or 14),y,2,2,0xe4f4ff,alpha//2)
   end
  end
  -- The recessed lamps
  -- catch the top of the pane, fading to clear above the picture rail.
  for _,cx in ipairs(mobile and {80} or {153,327}) do
   for y=6,28,2 do
    local r=10+y//2
    tint(cx-r,y,2*r,2,0xffe5ba,floor(30*((30-y)/24)^2))
   end
  end
 else
  local bands=mobile and {{56,8},{68,28},{148,4},{160,14},{228,42}}
                     or {{46,12},{68,34},{198,48},{252,8},{394,20},{424,64},{556,12}}
  for y=0,298,2 do
   local shift=2*floor(y*(mobile and .18 or .28))
   tint(0,y,w,2,0x80d4df,12)
   for _,band in ipairs(bands) do
    local x=band[1]-shift
    local a=12+floor(30*(1-y/300)^2)
    tint(x,y,band[2],2,0xe4faff,a)
    tint(x,y,2,2,0xf6ffff,a+14)
    tint(x+band[2],y,2,2,0x5aa1b8,12)
   end
  end
 end
 -- Laminated edges and small brushed steel stand-offs.
 for _,x in ipairs({0,w-4}) do
  tint(x,0,2,300,0x508e98,132)
  tint(x+2,0,2,300,0xe5ffff,184)
 end
 tint(0,0,w,2,0xe5ffff,166)
 tint(0,298,w,2,0x347084,128)
 for _,x in ipairs({8,w-12}) do for _,y in ipairs({10,286}) do
  tint(x,y+1,5,5,0x113348,102)
  tint(x,y,4,4,0x64919d,215)
  tint(x,y,3,3,0xbdd6dc,236)
  tint(x,y,2,1,0xffffff,245)
 end end
 save((mobile and "glass-portrait" or "glass")..(night and "-night" or ""))
end
for _,night in ipairs({false,true}) do
 glass(false,night);glass(true,night)
end

-- Light falling on the print itself, behind the protective glass.
-- The upper lip casts a narrow shadow before the pool of light begins.
for _,night in ipairs({false,true}) do
 start(160,100)
 for y=0,99 do for x=0,159 do
  local u,v=(x-79.5)/80,y/100
  local dither=((x+y)%2)*.48
  local dx=night and u or u+.58-v*.35
  local radius=night and .66+v*.52 or 1.22
  local falloff=max(0,1-(dx/radius)^2-((v-.03)/(night and .89 or 1.13))^2)
  local light=(night and 55 or 41)*falloff^2
  local shade=(night and 37 or 21)*(u^4+v^3)*.65
  local edge=min(x,159-x)
  local shadow=max(0,3-y)*22+max(0,2-edge)*14
  local value=light-shade
  if shadow>0 then value=-shadow end
  local k=value<0 and 0x080e23 or (night and 0xffdb94 or 0xfff9db)
  local alpha=4*floor(abs(value)/4+dither)
  im:drawPixel(x,y,app.pixelColor.rgba(k>>16,(k>>8)&255,k&255,alpha))
 end end
 save(night and "print-night" or "print-day")
end
