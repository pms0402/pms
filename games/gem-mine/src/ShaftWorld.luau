local function build(ctx, world)
	local new, part, sign = ctx.new, ctx.part, ctx.sign
	local V, C, Enum, dig = ctx.Vector3, ctx.CFrame, ctx.Enum, ctx.dig
	local shaft = new("Folder", "Excavation", world)
	local width = dig.width * dig.cell
	local edge = width / 2
	local span = dig.layerStuds
	local center = dig.centerZ
	local function rock(name, x, y, z, sx, sy, sz, color, material)
		return part(shaft,name,V.new(x,y,z),V.new(sx,sy,sz),color,{Material=material or Enum.Material.Slate})
	end
	for tier, palette in {{"5D4D42","463B38"},{"463D59","332D43"},{"654338","462F2B"}} do
		local top = -(tier - 1) * span
		local middle = top - span/2
		rock("WestBedrock", -edge-1, middle, center,2,span,width+4,palette[1],Enum.Material.Rock)
		for _, direction in {-1,1} do
			rock("StrataWall", 0, middle, center+direction*(edge+1),width+4,span,2,palette[2],Enum.Material.Rock)
			-- Two east wall sections leave a wide docking opening at the level boundary.
			rock("EastBank", edge+1,middle,center+direction*18.3,2,span,20.6,palette[1],Enum.Material.Rock)
		end
		local gap = tier == 3 and 0 or 13
		rock("EastMiddle",edge+1,top-(span-gap)/2,center,2,span-gap,16,palette[2],Enum.Material.Rock)
		if gap > 0 then
			rock("AdjoiningLanding",edge+2.1,top-span-1,center,4.4,2,16,palette[2])
			local gate = new("Model","DepthGate"..tier,shaft)
			local baseY = top-span
			local accent = ctx.crystal.palettes[tier+1]
			local function fixture(name, x, y, z, size, hex, material)
				return part(gate,name,V.new(edge+x,baseY+y,center+z),size,hex,{
					Material=material or Enum.Material.Metal,CanCollide=false,CanQuery=false,CanTouch=false,
				})
			end
			for _, side in {-1,1} do
				local z = side*7.36
				fixture("Sill",2.35,.21,z,V.new(3.45,.42,1.18),"303E42",Enum.Material.DiamondPlate)
				fixture("Jamb",1.05,4.35,z,V.new(1.4,8.55,.92),"34454D")
				fixture("ColorInlay",.32,4.52,z,V.new(.14,5.54,.24),accent.body)
				local beacon = fixture("PortalSconce",.42,6.81,z,V.new(.44,.49,.62),accent.light,Enum.Material.Neon)
				new("PointLight","GateLight",beacon,{Range=15,Brightness=.92,Color=ctx.color(accent.light)})
				for step = 1,4 do
					fixture("GuidePip",step*.9,.032,side*5.83,V.new(.6,.06,.27),accent.light,Enum.Material.Neon)
				end
			end
			fixture("PortalCrossbar",1.05,8.98,0,V.new(1.68,.95,15.61),"30434B")
			local plaque = fixture("DepthPlate",.12,8.72,0,V.new(10.48,1.42,.29),"242F35")
			plaque.CFrame *= C.Angles(0,math.pi*.5,0)
			local face = new("SurfaceGui","DepthSign",plaque,{
				Face=Enum.NormalId.Front,SizingMode=Enum.SurfaceGuiSizingMode.FixedSize,
				CanvasSize=ctx.Vector2.new(560,76),LightInfluence=0,MaxDistance=54,
			})
			local name = tier == 1 and "자수정 갱도" or "태양석 심층"
			new("TextLabel","Level",face,{
				Size=ctx.UDim2.fromScale(1,1),BackgroundTransparency=1,
				Text=("%dm   /   %s"):format(tier*50,name),TextColor3=ctx.color(accent.tip),
				TextSize=49,FontFace=ctx.Font.new("rbxasset://fonts/families/BuilderSans.json",Enum.FontWeight.Bold,Enum.FontStyle.Normal),
			})
		end
	end
	rock("BottomBedrock",0,-span*3-2,center,width+4,4,width+4,"372D2B",Enum.Material.Basalt)
	-- A rim at ground level establishes the pit silhouette without covering the mineable surface.
	for _, x in {-edge-1,edge+1} do
		rock("PitRim",x,.36,center,2,.72,width+2,"706453",Enum.Material.Rock)
	end
	local frame = new("Model", "QuarryHeadframe", shaft)
	local portalZ = center + edge + 2.7
	local iron, beamColor, brass = "284951", "83573E", "C38F54"
	local function detail(name, pose, size, hex, material, shape)
		return part(frame, name, pose, size, hex, {
			Material = material or Enum.Material.Metal, Shape = shape or Enum.PartType.Block,
			CanCollide = false, CanQuery = false, CanTouch = false,
		})
	end
	local function brace(from, to, girth, hex, material)
		detail("Brace", C.lookAt((from+to)*.5,to), V.new(girth,girth,(to-from).Magnitude), hex, material)
	end

	for _, side in {-1,1} do
		local x = side*10
		detail("Footing", V.new(x,.46,portalZ), V.new(3.15,.95,4.8), "4B544F", Enum.Material.Slate)
		detail("MainColumn", V.new(x,6.65,portalZ), V.new(1.37,12.7,1.58), iron)
		detail("ColumnInset", V.new(x,6.4,portalZ+.81), V.new(.72,11.5,.22), beamColor, Enum.Material.Wood)
		for _, y in {2.25,5.35,9.03,11.9} do
			detail("SteelBand", V.new(x,y,portalZ), V.new(1.66,.32,1.95), brass)
		end
		brace(V.new(x,10.65,portalZ),V.new(side*6.65,12.4,portalZ),.57,iron)
		brace(V.new(x,1.8,portalZ+1.5),V.new(side*12.9,.52,portalZ+4),.58,beamColor,Enum.Material.Wood)
		brace(V.new(x,12.98,portalZ),V.new(side*3.9,16.3,portalZ),.89,iron)
		detail("LampHousing", V.new(x,8.3,portalZ+1.03), V.new(1.6,.88,1.02), iron)
		local lamp = detail("AmberLamp", V.new(x,8.01,portalZ+1.18), V.new(1.24,.28,.84), "FFD490", Enum.Material.Neon)
		new("PointLight","WarmEntranceLight",lamp,{Range=24,Brightness=1.4,Color=ctx.color("FFC581")})
		local plinth = detail("VeinOutcrop", C.new(side*16.8,.34,portalZ+3)*C.Angles(0,side*.22,0),
			V.new(5.5,.75,4.5), "405753", Enum.Material.Slate)
		ctx.crystal.cluster(ctx, frame, "EntranceJade", plinth.CFrame * C.new(0,.36,0), 1, 2.8, false)
	end
	detail("MainBeam", V.new(0,12.42,portalZ), V.new(22.6,1.33,1.74), iron)
	detail("CableCrosshead", V.new(0,16.4,portalZ), V.new(8.9,.7,1.3), iron)
	for _, x in {-2.3,2.3} do
		local axis = C.new(x,14.7,portalZ+.32)*C.Angles(0,math.pi/2,0)
		detail("Sheave", axis, V.new(.61,2.7,2.7), "27444C", Enum.Material.Metal, Enum.PartType.Cylinder)
		detail("SheaveRim", axis * C.new(-.37,0,0), V.new(.17,2.3,2.3), brass, Enum.Material.Metal, Enum.PartType.Cylinder)
		detail("SheaveHub", axis * C.new(-.52,0,0), V.new(.27,.81,.81), iron, Enum.Material.Metal, Enum.PartType.Cylinder)
	end
	local entrance = detail("EntranceSign", V.new(0,10.98,portalZ+.48), V.new(9.4,1.6,.75), "31444A", Enum.Material.Metal)
	local entranceSign = sign(entrance,"보석 광산","블록을 조준하고 클릭해서 땅을 파세요","A2F1CB")
	entranceSign.StudsOffsetWorldSpace = V.new(0,.25,.5)
	entranceSign.MaxDistance = 52
	for strip = -4,4 do
		local pose = C.new(strip*.58, .28, portalZ+1.9)*C.Angles(0,math.rad(32),0)
		detail("EntryStripe", pose, V.new(.27,.06,1.01), brass)
	end
	-- Decorative ledge lamps light newly opened stone faces.
	for tier = 1, 3 do
		for segment = 1, 5 do
			local y = -(tier-1)*span - segment*30 + 8
			for _, x in {-26.75,26.75} do
				local palette = ctx.crystal.palettes[tier]
				local lamp = rock("WallLantern",x,y,center + (segment % 2 == 0 and -14 or 14),.24,.72,.45,palette.light,Enum.Material.Neon)
				lamp.CanCollide, lamp.CanQuery = false,false
				new("PointLight","GalleryLight",lamp,{Range=32,Brightness=.72,Color=ctx.color(palette.light)})
			end
		end
	end
	local blocks = new("Folder","Blocks",shaft)
	for x = 1, dig.width do
		for z = 1, dig.width do
			local b = dig.describe(x,1,z,7)
			local xx, yy, zz = dig.center(x,1,z)
			local block = part(blocks,"GroundBlock",V.new(xx,yy,zz),V.new(dig.cell,dig.cell,dig.cell),b.color,{
				Material=b.ore and Enum.Material.Rock or Enum.Material.Ground,
			})
			if b.ore then
				local turn = (x*9 + 5 + z*2)%16
				ctx.crystal.veinFace(ctx, block, "Above", C.new(xx,yy+dig.cell*.5-.04,zz), b.tier, turn, b.rare)
			end
		end
	end
end

return build
