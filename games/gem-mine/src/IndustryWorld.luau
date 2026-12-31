local function build(ctx, world, config)
	local new, part, sign, prompt = ctx.new, ctx.part, ctx.sign, ctx.prompt
	local V, C, Enum, dig = ctx.Vector3, ctx.CFrame, ctx.Enum, ctx.dig
	local industry = new("Folder", "MineIndustry", world)
	local timber, metal, gold = "6D4930", "4F5252", "D2A461"

	for tier, spec in ipairs(config.industry.floors) do
		local item = config.items[tier]
		local y = -dig.layerStuds * (tier - 1)
		local roomX, roomZ = tier == 1 and 0 or 55, tier == 1 and 0 or dig.centerZ
		local floor = new("Folder", "Floor" .. tier, industry)
		local function place(name, x, depth, z, width, height, length, color, extra)
			return part(floor, name, V.new(roomX+x, y+depth, roomZ+z), V.new(width, height, length), color, extra)
		end
		local lumen = tier == 2 and "E1C7B0" or "FFD596"
		if tier > 1 then
			local stone = tier == 2 and "4C5356" or "55443E"
			place("Bedrock", .5, -2, 0, 57, 4, 35, stone, {Material = Enum.Material.Slate})
			place("Ceiling", .5, 10, 0, 57, 2, 35, "3C3733", {Material = Enum.Material.Rock})
			place("FarWall", 28.5, 4.8, 0, 1.6, 9.6, 35, stone, {Material = Enum.Material.Slate})
			for _, z in {-17,17} do
				place("SideWall", .5, 4.8, z, 57, 9.6, 1.4, stone, {Material = Enum.Material.Slate})
			end
			for _, x in {-19,0,19} do
				for _, z in {-12,12} do
					place("TimberPost", x, 4, z, 1.05, 8, 1.05, timber, {Material = Enum.Material.Wood})
				end
				place("TimberTie", x, 8, 0, 1.15, 1.15, 25, timber, {Material = Enum.Material.Wood})
				local fixture = place("WarmLamp", x, 7.2, 0, 1.1, .42, .8, lumen, {Material = Enum.Material.Neon})
				new("PointLight", "Light", fixture, {Range = 29, Brightness = 1.45, Color = ctx.color(lumen)})
			end
			for _, z in {-1.2,1.2} do
				place("TrackRail", -10, .08, z, 34, .11, .16, metal, {Material = Enum.Material.Metal, CanCollide = false, CanQuery = false})
			end
			local seller = place("Market", 13, 1.25, 11, 5, 2.5, 3, timber, {Material = Enum.Material.WoodPlanks})
			place("MarketTop", 13, 2.6, 11, 5.4, .3, 3.2, "967255", {Material = Enum.Material.Wood})
			sign(seller, "광물 매입", "가방 속 광석과 암석 판매", "DACDB7")
			prompt(seller, "Sell", "전부 판매", "가방")
		end

		local liftX, liftZ = 22, tier == 1 and 9 or -11
		place("ElevatorPad", liftX, .16, liftZ+3.8, 6.6, .3, 6.6, metal, {Material = Enum.Material.Metal})
		place("Arrival", liftX, .36, liftZ+3.8, 2, .11, 2, gold, {CanCollide = false, CanQuery = false, Material = Enum.Material.Neon})
		local lift = place("Lift", liftX, 1.7, liftZ, 3.6, 3.4, .9, "66645B", {Material = Enum.Material.DiamondPlate})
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
		place("OreCache", socketX, .99, socketZ, 3.7, 1.02, 2.9, item.color, {Material = Enum.Material.Slate, CanCollide = false, CanQuery = false})
		local motion = new("Folder", "DrillVisual", floor)
		for _, piece in {
			{-2,2.7,0,.63,3.7,2.7,"696D67","Stand"},
			{2,2.7,0,.63,3.7,2.7,"696D67","RearStand"},
			{0,4.7,0,4.6,.65,2.8,"B68F54","Crown"},
			{0,3.15,0,1.35,2.9,1.35,"A8ACA5","Bit"},
		} do
			part(motion,piece[8],V.new(roomX+socketX+piece[1],y+piece[2],roomZ+socketZ+piece[3]),
				V.new(piece[4],piece[5],piece[6]),piece[7],{CanCollide = false, CanQuery = false, Transparency = 1, Material = Enum.Material.Metal})
		end
	end

	local workshop = part(industry, "Workshop", V.new(-11,1.7,-13), V.new(6.5,3.4,4.7), "665149", {Material = Enum.Material.Brick})
	sign(workshop,"제련소","광석 제련 · 드릴 제작","FAC68C")
	prompt(workshop,"Workshop","작업대 열기","제련소")
	part(industry,"ForgeGlow",V.new(-11,1.52,-10.6),V.new(3,.86,.18),"F09442",{Material=Enum.Material.Neon,CanCollide=false,CanQuery=false})
	part(industry,"Chimney",V.new(-12.9,3.7,-14.2),V.new(.85,4.7,.85),"5E4539",{Material=Enum.Material.Brick,CanCollide=false})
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
