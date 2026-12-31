local function build(ctx, world, config)
	local new, part, sign, prompt = ctx.new, ctx.part, ctx.sign, ctx.prompt
	local V, C, Enum, dig = ctx.Vector3, ctx.CFrame, ctx.Enum, ctx.dig
	local industry = new("Folder", "MineIndustry", world)
	local timber, metal, gold = "6D4930", "4F5252", "D2A461"

	for tier, spec in ipairs(config.industry.floors) do
		local item = config.items[tier]
		local palette = ctx.crystal.palettes[tier]
		local y = -dig.layerStuds * (tier - 1)
		local roomX, roomZ = tier == 1 and 0 or 55, tier == 1 and 0 or dig.centerZ
		local floor = new("Folder", "Floor" .. tier, industry)
		local function place(name, x, depth, z, width, height, length, color, extra)
			return part(floor, name, V.new(roomX+x, y+depth, roomZ+z), V.new(width, height, length), color, extra)
		end
		if tier > 1 then
			local stone = tier == 2 and "443C56" or "604238"
			local wallTrim = tier == 2 and "64566E" or "835747"
			local function fracture(name, x, height, z, width, rise, length, yaw, hex)
				new("WedgePart",name,floor,{
					CFrame=C.new(roomX+x,y+height,roomZ+z)*C.Angles(0,yaw,0),
					Size=V.new(width,rise,length), Color=ctx.color(hex), Material=Enum.Material.Rock,
					Anchored=true,CanCollide=false,CanQuery=false,CanTouch=false,
				})
			end
			place("Bedrock", .5, -2, 0, 57, 4, 35, stone, {Material = Enum.Material.Slate})
			place("Ceiling", .5, 10, 0, 57, 2, 35, palette.stone, {Material = Enum.Material.Rock})
			place("FarWall", 28.5, 4.8, 0, 1.6, 9.6, 35, stone, {Material = Enum.Material.Slate})
			for _, z in {-17,17} do
				place("SideWall", .5, 4.8, z, 57, 9.6, 1.4, stone, {Material = Enum.Material.Slate})
				place("BandedRock", .5, 2.1, z*.96, 57, .5, .7, wallTrim, {
					Material = Enum.Material.Slate, CanCollide = false, CanQuery = false,
				})
				place("BandedRock", .5, 6.9, z*.97, 57, .96, .7, wallTrim, {
					Material = Enum.Material.Rock, CanCollide = false, CanQuery = false,
				})
			end
			for _, side in {-1,1} do
				for index = 1,5 do
					local x = -24 + (index-1)*11
					local rise = 1.9+(index*3%5)*.48
					local turn = side*math.pi*.5 + (index%3-1)*.32
					fracture("FracturedLedge",x,rise*.5,side*15.1,4.5,rise,9.1,turn,wallTrim)
					fracture("OverheadStrata",x+2,8.14,side*14.6,3.9,2.2,8.8,turn+math.pi,palette.stone)
				end
			end
			for index,z in {-13.1,-7.8,-2.3,3.4,9,14.1} do
				local rise=4.3+(index*3%4)*.9
				fracture("FaultScarp",27.6,rise*.5,z,5.4,rise,7.2,math.pi*.5+index*.12,wallTrim)
			end
			local galleryVein = C.fromMatrix(V.new(roomX+27.52,y+5.65,roomZ-3),V.zAxis,-V.xAxis)
			ctx.crystal.cluster(ctx,floor,"FaultVein",galleryVein*C.Angles(0,.5,0),tier,2.28,true)
			local wallLamp = place("FaultLight",25.55,5.65,-3,.14,.14,.14,palette.light,{
				Transparency=1,CanCollide=false,CanQuery=false,
			})
			new("PointLight","MineralLight",wallLamp,{Range=18,Brightness=1.3,Color=ctx.color(palette.light)})
			for _, x in {-19,0,19} do
				for _, z in {-12,12} do
					place("TimberPost", x, 4, z, 1.05, 8, 1.05, timber, {Material = Enum.Material.Wood})
					place("PostBoot", x, .32, z, 1.55, .64, 1.55, "283A3D", {Material = Enum.Material.Metal})
				end
				place("TimberTie", x, 8, 0, 1.15, 1.15, 25, timber, {Material = Enum.Material.Wood})
				for _, z in {-5,5} do
					place("LampHousing",x,7.47,z,1.25,.36,.85,"324348",{Material=Enum.Material.Metal})
					local fixture = place("WarmLamp",x,7.17,z,.91,.21,.64,"FFE0AF",{Material=Enum.Material.Neon})
					new("PointLight","WorkLight",fixture,{Range=15,Brightness=.98,Color=ctx.color("FFE0AF")})
				end
			end
			for _, sample in {{-22,-14,2.7},{7,-14.9,2.3},{25,13.8,3.2}} do
				local x,z,scale = table.unpack(sample)
				local base = place("VeinShelf",x,.32,z,5.3,.64,3.4,palette.stone,{
					Material=Enum.Material.Rock,CanCollide=false,CanQuery=false,
				})
				ctx.crystal.cluster(ctx,floor,"MineralOutcrop",base.CFrame*C.new(0,.32,0)*C.Angles(0,.4*x,0),tier,scale,true)
				local glow = place("VeinLight",x,2.25,z, .3,.3,.3,palette.light,{
					Transparency=1,CanCollide=false,CanQuery=false,
				})
				new("PointLight","MineralLight",glow,{Range=16,Brightness=1.05,Color=ctx.color(palette.light)})
			end
			for _, z in {-1.2,1.2} do
				place("TrackRail", -10, .08, z, 34, .11, .16, metal, {Material = Enum.Material.Metal, CanCollide = false, CanQuery = false})
			end
			for index = 1,14 do
				place("TrackTie",-27+(index-1)*2.5,.034,0,.36,.08,3.24,"6B5445",{
					Material=Enum.Material.Wood,CanCollide=false,CanQuery=false,
				})
			end
			local seller = place("Market", 13, 1.25, 11, 5, 2.5, 3, timber, {Material = Enum.Material.WoodPlanks})
			place("MarketTop", 13, 2.6, 11, 5.4, .3, 3.2, "967255", {Material = Enum.Material.Wood})
			sign(seller, "광물 매입", "가방 속 광석과 암석 판매", "DACDB7")
			prompt(seller, "Sell", "전부 판매", "가방")
		end

		local liftX, liftZ = 22, tier == 1 and 9 or -11
		place("ElevatorPad", liftX, .16, liftZ+3.8, 6.6, .3, 6.6, metal, {Material = Enum.Material.Metal})
		place("Arrival", liftX, .36, liftZ+3.8, 2, .11, 2, gold, {CanCollide = false, CanQuery = false, Material = Enum.Material.Neon})
		local lift = place("Lift", liftX, 1.7, liftZ, 3.6, 3.4, .9, "314D54", {Material = Enum.Material.DiamondPlate})
		for _, side in {-1,1} do
			place("LiftJamb",liftX+side*2.6,2.6,liftZ+.75,.48,5.2,.62,"2A4046",{
				Material=Enum.Material.Metal,CanCollide=false,CanQuery=false,
			})
			place("LiftSignal",liftX+side*2.6,4.08,liftZ+1.12,.21,1.12,.16,palette.light,{
				Material=Enum.Material.Neon,CanCollide=false,CanQuery=false,
			})
		end
		place("LiftHeader",liftX,5.03,liftZ+.75,5.65,.49,.74,"2A4046",{Material=Enum.Material.Metal,CanCollide=false,CanQuery=false})
		sign(lift, ("%d층 · %s"):format(tier, spec.name), "이미 도달한 층으로 이동", "E9CB96")
		if tier < 3 then
			prompt(lift, "Lift", "아래층", tostring(tier+1) .. "층", tier+1)
		end
		if tier > 1 then
			local up = prompt(lift, "Lift", "위층", tostring(tier-1) .. "층", tier-1)
			up.KeyboardKeyCode = Enum.KeyCode.R
			up.GamepadKeyCode = Enum.KeyCode.ButtonY
		end

		local socketX, socketZ = tier == 1 and 14 or -2, tier == 1 and -18 or -11
		local socket = place("Socket", socketX, .49, socketZ, 6.8, .98, 6.3, metal, {Material = Enum.Material.DiamondPlate})
		if tier > 1 then
			sign(socket, ("%d층 드릴 받침대"):format(tier), "제작한 드릴 설치 · 상자 수거", "DCC28D")
			prompt(socket, "Socket", "설치 / 수거", item.name, tier)
		else
			sign(socket, "지상 드릴 견본", "1층 드릴은 내 작업장에 설치하세요", "DCC28D")
		end
		place("Chest", socketX+4, 1, socketZ, 2.8, 2, 2.8, "7B5B43", {Material = Enum.Material.WoodPlanks})
		place("ChestBand", socketX+4, 1.45, socketZ, 2.95, .27, 2.95, metal, {Material = Enum.Material.Metal, CanCollide = false, CanQuery = false})
		place("OreCache", socketX, .99, socketZ, 3.7, .32, 2.9, palette.stone, {Material = Enum.Material.Slate, CanCollide = false, CanQuery = false})
		for _, x in {-1.6,1.6} do
			place("SocketStripe",socketX+x,1.17,socketZ, .17,.05,2.75,palette.light,{
				Material=Enum.Material.Neon,CanCollide=false,CanQuery=false,
			})
		end
		local motion = new("Folder", "DrillVisual", floor)
		for _, piece in {
			{-2,2.7,0,.63,3.7,2.7,"304A50","Stand"},
			{2,2.7,0,.63,3.7,2.7,"304A50","RearStand"},
			{0,4.7,0,4.6,.65,2.8,"C18A51","Crown"},
			{0,4.18,0,2.4,.55,2.2,palette.body,"MotorHousing"},
			{0,3.15,0,1.35,2.9,1.35,"A8ACA5","Bit"},
		} do
			part(motion,piece[8],V.new(roomX+socketX+piece[1],y+piece[2],roomZ+socketZ+piece[3]),
				V.new(piece[4],piece[5],piece[6]),piece[7],{CanCollide = false, CanQuery = false, Transparency = 1, Material = Enum.Material.Metal})
		end
	end

	local workshop = part(industry, "Workshop", V.new(-11,1.7,-13), V.new(6.5,3.4,4.7), "665149", {Material = Enum.Material.Brick})
	sign(workshop,"제련소","광석 제련 · 드릴 제작","FAC68C")
	prompt(workshop,"Workshop","작업대 열기","제련소")
	local function forgeDetail(name, pose, size, hex, material)
		return part(industry,name,pose,size,hex,{Material=material or Enum.Material.Metal,CanCollide=false,CanQuery=false})
	end
	forgeDetail("FurnaceCollar",V.new(-11,1.55,-10.58),V.new(3.79,1.89,.37),"303F43")
	local ember = forgeDetail("ForgeGlow",V.new(-11,1.53,-10.36),V.new(2.77,1.18,.07),"FF9B52",Enum.Material.Neon)
	new("PointLight","ForgeLight",ember,{Range=14,Brightness=1.2,Color=ctx.color("FF9B52")})
	for _, x in {-11.86,-11.29,-10.71,-10.14} do
		forgeDetail("Grate",V.new(x,1.53,-10.31),V.new(.12,1.22,.15),"433731")
	end
	forgeDetail("FurnaceCap", V.new(-11,3.59,-13), V.new(7,.66,4.9), "31494F")
	forgeDetail("Chimney",V.new(-12.65,5.04,-14),V.new(1.24,3.4,1.24),"374A4D")
	forgeDetail("ChimneyHood",V.new(-12.65,6.55,-14),V.new(1.68,.31,1.62),"AE784C")
	for _, route in {
		{C.new(10,-.02,-4),V.new(12,.16,1.2),"6C6561"},
		{C.new(13,.02,-1.5)*C.Angles(0,.7,0),V.new(6,.16,1.15),"AE875A"},
		{C.new(13,.02,-6)*C.Angles(0,-.7,0),V.new(6,.16,1.15),"847558"},
	} do
		part(industry,"SortTrack",route[1],route[2],route[3],{Material=Enum.Material.Metal,CanCollide=false,CanQuery=false})
	end
	part(industry,"Divider",V.new(11,.5,-4),V.new(.18,.55,2.1),"DFBF82",{
		CanCollide=false,CanQuery=false,Transparency=1,Material=Enum.Material.Metal,
	})
end

return build
