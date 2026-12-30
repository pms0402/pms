local function build(ctx, world, config)
	local new, part, sign, prompt, mineArt = ctx.new, ctx.part, ctx.sign, ctx.prompt, ctx.mineArt
	local V, C, Enum = ctx.Vector3, ctx.CFrame, ctx.Enum
	local industry = new("Folder", "MineIndustry", world)

	for tier, spec in ipairs(config.industry.floors) do
		local item = config.items[tier]
		local y = -34 * (tier - 1)
		local floor = new("Folder", "Floor" .. tier, industry)
		local function place(name, x, depth, z, width, height, length, color, extra)
			return part(floor, name, V.new(x, y + depth, z), V.new(width, height, length), color, extra)
		end
		if tier > 1 then
			place("Bedrock", 0, -2, -4, 68, 4, 58, tier == 2 and "403951" or "503C3E", {Material = Enum.Material.Slate})
			for _, x in {-33, 33} do
				place("Wall", x, 7, -4, 2, 14, 58, "293448", {Material = Enum.Material.Slate})
			end
			for _, z in {-32, 24} do
				place("Wall", 0, 7, z, 67, 14, 2, "293448", {Material = Enum.Material.Slate})
			end
			for _, x in {-24, 0, 24} do
				local fixture = place("Lamp", x, 9, -7, 1.4, 0.3, 1.4, item.color, {Material = Enum.Material.Neon})
				new("PointLight", "Light", fixture, {Range = 24, Brightness = 1.4})
			end
			local mining = new("Folder", "ManualVein", floor)
			local vein = mineArt(mining, -15, -11, item)
			for _, child in mining:GetDescendants() do
				if child:IsA("BasePart") then child.CFrame = child.CFrame + V.new(0,y,0) end
			end
			vein.Name = "Station" .. tier
			sign(vein, item.name, ("Lv.%d · 직접 채굴"):format(item.level), item.color)
			prompt(vein, "Gather", "채굴", item.name, tier)

			local seller = place("Market", -14, 1.15, 13, 5, 2.3, 3, "496C67")
			sign(seller, "판매대", "가방 속 광석을 코인으로", "7CE8AE")
			prompt(seller, "Sell", "전부 판매", "가방")
		end

		place("ElevatorPad", 24, 0.2, 13, 8, 0.4, 8, "536782")
		place("Arrival", 24, 0.25, 13, 2, 0.4, 2, item.color, {CanCollide = false, Material = Enum.Material.Neon})
		local lift = place("Lift", 24, 2, 9, 4, 4, 1, "536782")
		sign(lift, ("%d층 · %s"):format(tier, spec.name), "승강기", item.color)
		if tier < 3 then
			prompt(lift, "Lift", "아래층", tostring(tier + 1) .. "층", tier + 1)
		end
		if tier > 1 then
			local up = prompt(lift, "Lift", "위층", tostring(tier - 1) .. "층", tier - 1)
			up.KeyboardKeyCode = Enum.KeyCode.R
			up.GamepadKeyCode = Enum.KeyCode.ButtonY
		end

		local socket = place("Socket", 10, 0.7, -15, 9, 1.4, 8, "3F536A")
		sign(socket, ("%d층 드릴 설치 블록"):format(tier), "설치 · 상자 수거", item.color)
		prompt(socket, "Socket", "설치 / 수거", item.name, tier)
		place("Chest", 14, 1, -15, 3, 2, 3, "987455")
		place("OreCache", 10, 1.25, -15, 3.8, 1.1, 3.8, item.color, {Material = Enum.Material.Slate, CanCollide = false})
		local motion = new("Folder", "DrillVisual", floor)
		for _, specPart in {
			{8,3,-15,0.6,3.4,3.0,"566F87","Stand"},
			{10,5,-15,4.6,0.65,2.8,"74889B","Crown"},
			{10,3.4,-15,1.6,2.7,1.6,item.color,"Bit"},
		} do
			part(motion, specPart[8], V.new(specPart[1],y + specPart[2],specPart[3]),
				V.new(specPart[4],specPart[5],specPart[6]), specPart[7], {CanCollide = false, Transparency = 1})
		end

		for index, coordinates in {{-25,-21}, {23,-20}} do
			local rare = place("Survey" .. index, coordinates[1], 1.6, coordinates[2], 2.2, 3.2, 2.2, item.color,
				{Transparency = 1, Material = Enum.Material.Neon, CanCollide = false})
			rare:SetAttribute("SurveyIndex", index)
			local label = sign(rare, "숨은 광맥", "스캐너로 발견한 희귀 광석", item.color)
			label.Enabled = false
			prompt(rare, "Survey", "희귀 광석 채굴", item.name, tier)
		end
	end

	local workshop = part(industry, "Workshop", V.new(0, 1.65, -2), V.new(7, 3.3, 5), "715747")
	sign(workshop, "제련소 · 작업대", "원광 → 부품 → 설비", "FFCB87")
	prompt(workshop, "Workshop", "작업대 열기", "제련소")
	part(industry, "ForgeGlow", V.new(0, 1.65, 0.53), V.new(4.6, 1.1, .16), "DE7A36", {Material = Enum.Material.Neon, CanCollide = false})
	for _, route in {
		{C.new(9.5,0.32,-5), V.new(12,0.5,1.3), "526B85"},
		{C.new(13,0.32,-2) * C.Angles(0,0.9,0), V.new(6,0.5,1.3), "C49B69"},
		{C.new(13,0.32,-8) * C.Angles(0,-0.9,0), V.new(6,0.5,1.3), "527C72"},
	} do
		part(industry, "SortTrack", route[1], route[2], route[3], {CanCollide = false})
	end
	local divider = part(industry, "Divider", V.new(11,0.85,-5), V.new(.18, .55, 2.1), "EFCE92", {CanCollide = false, Transparency = 1})
	divider:SetAttribute("IndustryVisual", true)

	local floor3 = industry.Floor3
	local deepArt = new("Folder", "DepthVein", floor3)
	local deep = mineArt(deepArt, 0, -23, {color = config.expeditionColor})
	for _, child in deepArt:GetDescendants() do
		if child:IsA("BasePart") then child.CFrame = child.CFrame + V.new(0,-68,0) end
	end
	deep.Name = "Station4"
	sign(deep, config.expeditionName, "곡괭이 Lv.5 · 무한 탐험", config.expeditionColor)
	prompt(deep, "Gather", "심층 채굴", config.expeditionName, 4)
end

return build
