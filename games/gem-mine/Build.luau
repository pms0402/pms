local roblox = require("@lune/roblox")
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local Color3, Vector3, CFrame = roblox.Color3, roblox.Vector3, roblox.CFrame
local UDim, UDim2, Enum = roblox.UDim, roblox.UDim2, roblox.Enum

local source = "src/"
local function color(hex)
	return Color3.fromHex(hex)
end

local config = {
	id = "GemMine", mode = "Mine", title = "보석 광산", gear = "곡괭이",
	instruction = "비취를 캐서 팔거나 제련하세요. 비취 코어로 설치 블록에 첫 드릴을 만드세요.",
	action = "채굴", accent = "7CE8AE", floor = "26354B", rim = "172235", ink = "172235",
	sky = "ABC9E8", pad = "33475F", clock = 15.5,
	orderGoal = 13, firstOrderGoal = 9, expeditionGoal = 11, tokenReward = 2,
	training = true, rankBoard = true,
	industry = {
		upgrades = {40, 190, 670, 2100},
		floors = {
			{name = "비취 광산", level = 1, part = "비취 코어", input = 8, output = 2, seconds = 24, interval = 9, storage = 24},
			{name = "자수정 갱도", level = 2, part = "자수정 렌즈", input = 9, output = 2, seconds = 34, interval = 14, storage = 20},
			{name = "태양석 심층", level = 4, part = "태양석 합금", input = 10, output = 2, seconds = 45, interval = 20, storage = 18},
		},
		blueprints = {
			Drill1 = {name = "비취 드릴", floor = 1, coins = 80, parts = {2, 0, 0}, effect = "비취를 계속 캐서 내 상자로 보내요."},
			Drill2 = {name = "자수정 드릴", floor = 2, coins = 260, parts = {3, 1, 0}, effect = "2층에서도 자수정이 자동으로 쌓여요."},
			Drill3 = {name = "심층 드릴", floor = 3, coins = 840, parts = {4, 0, 1}, effect = "태양석을 자동으로 캘 수 있어요."},
			Cart = {name = "운반 카트", requires = "Drill1", coins = 155, parts = {3, 0, 0}, effect = "드릴 상자에서 판매대까지 자동으로 운반해요."},
			Bin = {name = "대형 상자", requires = "Drill1", coins = 115, parts = {2, 0, 0}, effect = "드릴 저장량과 오프라인 생산 한도가 3배가 돼요."},
			Sorter = {name = "광석 분류기", requires = "Cart", coins = 410, parts = {4, 1, 0}, effect = "희귀 광석을 보관하고 일반 광석의 경로를 바꿀 수 있어요."},
			Scanner = {name = "광맥 스캐너", level = 2, coins = 235, parts = {2, 1, 0}, effect = "현재 층에 숨은 희귀 광맥이 보여요."},
			Lantern = {name = "심층 랜턴", level = 2, coins = 145, parts = {0, 2, 0}, effect = "곡괭이 Lv.4에서 어두운 3층에 들어갈 수 있어요."},
			AutoForge = {name = "자동 제련로", requires = "Sorter", coins = 610, parts = {4, 2, 0}, effect = "제련소로 보낸 원광이 자동으로 가공돼요."},
			Power = {name = "전력 배분 장치", requires = "AutoForge", coins = 1220, parts = {0, 0, 2}, effect = "채굴 우선과 제련 우선을 바꿀 수 있어요."},
			Hoist = {name = "화물 승강기", requires = "Drill3", coins = 2400, parts = {2, 1, 3}, effect = "세 층의 광석을 빠르게 실어 나르기 시작해요."},
		},
	},
	playtime = {
		{minutes = 5, percent = 10},
		{minutes = 10, percent = 14},
		{minutes = 20, percent = 18},
		{minutes = 30, percent = 22},
		{minutes = 60, percent = 28},
		{minutes = 120, percent = 36},
		{minutes = 180, percent = 44},
		{minutes = 300, percent = 56},
	},
	expeditionName = "심층 광맥", expeditionColor = "E0ACFF",
	expeditionItems = {"별철", "안개 수정", "흑요진주", "번개 석영", "백야 결정", "유리 코발트", "붉은 운모", "은빛 사금"},
	modifiers = {
		{name = "고밀도", strength = 15, amount = 1, valueScale = 1.36},
		{name = "쌍결정", strength = 10, amount = 2, valueScale = 0.72},
		{name = "균열", strength = 5, amount = 1, valueScale = 0.82},
	},
	items = {
		{name = "비취", level = 1, strength = 3, value = 9, color = "7CE8AE"},
		{name = "자수정", level = 2, strength = 6, value = 19, color = "B68BFC"},
		{name = "태양석", level = 4, strength = 10, value = 37, color = "FFAA60"},
	},
}

local function new(class, name, parent, props)
	local object = roblox.Instance.new(class)
	object.Name = name
	for key, value in props or {} do
		object[key] = value
	end
	object.Parent = parent
	return object
end

local function part(parent, name, at, size, hex, props)
	local object = new("Part", name, parent, {
		Anchored = true, CFrame = typeof(at) == "CFrame" and at or CFrame.new(at),
		Size = size, Color = color(hex), Material = Enum.Material.SmoothPlastic,
		TopSurface = Enum.SurfaceType.Smooth, BottomSurface = Enum.SurfaceType.Smooth,
	})
	for key, value in props or {} do
		object[key] = value
	end
	return object
end

local function corner(parent, radius)
	new("UICorner", "Radius", parent, {CornerRadius = UDim.new(0, radius)})
end

local function label(parent, name, text, hue, props)
	local object = new("TextLabel", name, parent, {
		Text = text, BackgroundTransparency = 1, TextColor3 = color(hue),
		FontFace = roblox.Font.new("rbxasset://fonts/families/BuilderSans.json", Enum.FontWeight.Bold, Enum.FontStyle.Normal), TextSize = 17,
		TextXAlignment = Enum.TextXAlignment.Left, TextTruncate = Enum.TextTruncate.AtEnd,
	})
	for key, value in props or {} do
		object[key] = value
	end
	return object
end

local function sign(base, headline, detail, accent)
	local gui = new("BillboardGui", "Sign", base, {
		Size = UDim2.fromOffset(198, 60), StudsOffsetWorldSpace = Vector3.new(0, 5.8, 0),
		MaxDistance = 33, LightInfluence = 0, AlwaysOnTop = true,
	})
	local box = new("Frame", "SignPanel", gui, {
		Size = UDim2.fromScale(1, 1), BackgroundColor3 = color("18243A"),
		BackgroundTransparency = 0.07, BorderSizePixel = 0,
	})
	corner(box, 12)
	label(box, "Station", headline, "FFFFFF", {
		Position = UDim2.fromOffset(0, 7), Size = UDim2.new(1, 0, 0, 22),
		TextXAlignment = Enum.TextXAlignment.Center, TextSize = 18,
	})
	label(box, "Details", detail, accent, {
		Position = UDim2.fromOffset(0, 33), Size = UDim2.new(1, 0, 0, 18),
		TextXAlignment = Enum.TextXAlignment.Center, TextSize = 13,
	})
	return gui
end

local function addPrompt(base, action, actionText, objectText, tier)
	local prompt = new("ProximityPrompt", "Interact", base, {
		ActionText = actionText, ObjectText = objectText, MaxActivationDistance = 9, HoldDuration = 0,
		RequiresLineOfSight = false, KeyboardKeyCode = Enum.KeyCode.E,
		GamepadKeyCode = Enum.KeyCode.ButtonX, Exclusivity = Enum.ProximityPromptExclusivity.OnePerButton,
	})
	prompt:SetAttribute("Action", action)
	if tier then
		prompt:SetAttribute("Tier", tier)
	end
	return prompt
end

local function booth(world, name, x, accent)
	part(world, name .. "Crate", Vector3.new(x, 0.55, 7), Vector3.new(6.5, 1.1, 4.5), "394A69")
	part(world, name .. "Trim", Vector3.new(x, 1.25, 7), Vector3.new(6.5, 0.35, 4.5), accent)
	local terminal = part(world, name, Vector3.new(x, 1.9, 7.7), Vector3.new(4.9, 1.1, 1.4), "273751")
	part(world, name .. "Light", Vector3.new(x, 2.05, 8.44), Vector3.new(3.8, 0.27, 0.09), accent, {
		Material = Enum.Material.Neon, CanCollide = false,
	})
	return terminal
end

local function mineArt(world, x, z, item)
	part(world, "Stone", Vector3.new(x, 0.65, z), Vector3.new(8.4, 1.35, 5.8), "32415C", {
		Material = Enum.Material.Slate,
	})
	for index = -2, 2 do
		local crystalHeight = 3.6 - math.abs(index) * 0.53
		local offset = Vector3.new(x + index * 1.22, 0.95 + crystalHeight / 2, z + 0.31 * math.abs(index))
		local tilt = CFrame.new(offset) * CFrame.Angles(0, math.rad(index * 26), math.rad(index * -12))
		part(world, "Crystal", tilt, Vector3.new(1.32, crystalHeight, 1.32), item.color, {
			Material = index == 0 and Enum.Material.Neon or Enum.Material.Glass,
			Transparency = index == 0 and 0 or 0.12,
		})
	end
	return part(world, "OreInteraction", Vector3.new(x, 1.5, z + 2.15), Vector3.new(3, 2, 1), item.color, {
		Transparency = 1, CanCollide = false,
	})
end

local function buildWorld(model, config)
	local workspace = model:GetService("Workspace")
	workspace.FallenPartsDestroyHeight = -100
	workspace:SetAttribute("SupporterPassId", 0)
	local lighting = model:GetService("Lighting")
	lighting.ClockTime = config.clock
	lighting.Brightness = 2.5
	lighting.Ambient = color("ADB7CC")
	lighting.OutdoorAmbient = color("8994A9")
	new("Atmosphere", "Air", lighting, {
		Density = 0.23, Offset = 0.12, Color = color(config.sky), Haze = 0.5, Glare = 0.06,
	})

	local world = new("Folder", "GrindWorld", workspace)
	part(world, "Foundation", Vector3.new(0, -2.25, -6), Vector3.new(70, 4.5, 66), config.floor)
	part(world, "FoundationTrim", Vector3.new(0, -4.83, -6), Vector3.new(70.1, 0.65, 66.1), config.rim)
	part(world, "CentralPath", Vector3.new(0, 0.025, -0.3), Vector3.new(4.25, 0.05, 27), config.pad)
	local spawn = new("SpawnLocation", "StartSpawn", workspace, {
		Anchored = true, Neutral = true, Duration = 0, Material = Enum.Material.SmoothPlastic,
		Size = Vector3.new(8, 0.4, 7), CFrame = CFrame.new(0, 0.22, 16), Color = color(config.accent),
	})
	spawn.AllowTeamChangeOnTouch = false
	part(world, "HomeTrim", Vector3.new(0, 0.09, 11.25), Vector3.new(8, 0.12, 0.36), config.accent, {
		CanCollide = false, Material = Enum.Material.Neon,
	})

	for _, x in {-34.65, 34.65} do
		part(world, "Edge", Vector3.new(x, 0.43, -6), Vector3.new(0.65, 0.86, 65), config.rim)
	end
	for _, z in {-38.65, 26.65} do
		part(world, "Edge", Vector3.new(0, 0.43, z), Vector3.new(69, 0.86, 0.65), config.rim)
	end

	local seller = booth(world, "Market", -13, "A0EBC1")
	sign(seller, "판매대", "가방 속 물건을 코인으로", "A0EBC1")
	addPrompt(seller, "Sell", "전부 판매", "판매대")

	local upgrades = booth(world, "Upgrades", 13, "FFD581")
	sign(upgrades, "업그레이드", config.gear .. " · 가방 확장", "FFD581")
	addPrompt(upgrades, "Upgrade", "업그레이드", config.gear)

	local earnedAura = booth(world, "TokenShop", -25, "FFD581")
	sign(earnedAura, "작업 토큰 상점", "골드 오라 · 작업 토큰 160개", "FFD581")
	addPrompt(earnedAura, "EarnAura", "토큰으로 구매", "골드 오라")

	local pass = part(world, "Supporter", Vector3.new(25, 1.2, 7), Vector3.new(5, 2.4, 4), "FFD581", {
		CanCollide = false, Transparency = 1, Material = Enum.Material.Neon,
	})
	sign(pass, "골드 오라", "로벅스 게임 패스", "FFD581").Enabled = false
	addPrompt(pass, "Supporter", "로벅스로 구매", "골드 오라").Enabled = false

	local item = config.items[1]
	part(world, "StationPad", Vector3.new(-19, 0.055, -17), Vector3.new(13.5, 0.1, 11.5), config.pad, {CanCollide = false})
	local vein = mineArt(world, -19, -17, item)
	vein.Name = "Station1"
	sign(vein, item.name, "곡괭이 Lv.1 · 직접 채굴", item.color)
	addPrompt(vein, "Gather", "채굴", item.name, 1)

	local buildIndustry = require("./src/IndustryWorld")
	buildIndustry({
		new = new, part = part, sign = sign, prompt = addPrompt, mineArt = mineArt,
		Vector3 = Vector3, CFrame = CFrame, Enum = Enum,
	}, world, config)

	for index = 1, 10 do
		local x = (index - 5.5) * 7
		local height = 3.5 + (index % 3) * 1.35
		part(world, "CaveRock", CFrame.new(x, height / 2, -36) * CFrame.Angles(0, index * 0.5, 0.08),
			Vector3.new(7.5, height, 6.5), "29384E", {Material = Enum.Material.Slate})
	end

end

local function buildHud(model, config)
	local starter = model:GetService("StarterGui")
	local hud = new("ScreenGui", "ProgressHud", starter, {
		ResetOnSpawn = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
	})
	local playtimeHeight = config.playtime and 40 or 0
	local trainingHeight = config.training and 58 or 0
	local height = 174 + playtimeHeight + trainingHeight
	local panel = new("Frame", "Panel", hud, {
		Position = UDim2.fromOffset(12, 12), Size = UDim2.new(1, -24, 0, height),
		BackgroundColor3 = color(config.ink), BackgroundTransparency = 0.08, BorderSizePixel = 0,
	})
	corner(panel, 15)
	new("UISizeConstraint", "MaxWidth", panel, {MaxSize = roblox.Vector2.new(454, height)})
	new("UIStroke", "Outline", panel, {Color = color(config.accent), Transparency = 0.66, Thickness = 1})
	label(panel, "Title", config.title, config.accent, {
		Position = UDim2.fromOffset(13, 7), Size = UDim2.new(1, -26, 0, 23), TextSize = 20,
	})
	label(panel, "Stats", "", "FFFFFF", {
		Position = UDim2.fromOffset(13, 34), Size = UDim2.new(1, -26, 0, 20), TextSize = 15,
	})
	label(panel, "Upgrade", "", config.accent, {
		Position = UDim2.fromOffset(13, 56), Size = UDim2.new(1, -26, 0, 16), TextSize = 12,
	})
	label(panel, "Order", "", "F0F5FC", {
		Position = UDim2.fromOffset(13, 77), Size = UDim2.new(1, -26, 0, 16), TextSize = 13,
	})
	label(panel, "Expedition", "", "C5D6F0", {
		Position = UDim2.fromOffset(13, 99), Size = UDim2.new(1, -26, 0, 16), TextSize = 13,
	})
	if config.playtime then
		label(panel, "Playtime", "", "EDCB8D", {
			Position = UDim2.fromOffset(13, 119), Size = UDim2.new(1, -26, 0, 16), TextSize = 13,
		})
		label(panel, "PlaytimeReward", "", "A1E7C0", {
			Position = UDim2.fromOffset(13, 138), Size = UDim2.new(1, -26, 0, 16), TextSize = 13,
		})
	end
	if config.training then
		for index, name in {"Strength", "Hauling", "Appraisal"} do
			label(panel, name, "", "B8DBED", {
				Position = UDim2.fromOffset(13, 119 + playtimeHeight + (index - 1) * 18),
				Size = UDim2.new(1, -26, 0, 16), TextSize = 12,
			})
		end
	end
	label(panel, "Status", config.instruction, "ECF2FA", {
		Position = UDim2.fromOffset(13, 119 + playtimeHeight + trainingHeight), Size = UDim2.new(1, -26, 0, 46),
		TextSize = 14, TextWrapped = true, TextTruncate = Enum.TextTruncate.None,
	})
	if config.rankBoard then
		local toggle = new("TextButton", "RankToggle", hud, {
			AnchorPoint = roblox.Vector2.new(1, 1), Position = UDim2.new(1, -12, 1, -12),
			Size = UDim2.fromOffset(103, 38), Text = "리더보드",
			TextColor3 = color("E9EFF7"), TextSize = 14, BackgroundColor3 = color("263954"),
			BorderSizePixel = 0,
		})
		corner(toggle, 8)
		local rank = new("Frame", "RankBoard", hud, {
			AnchorPoint = roblox.Vector2.new(1, 1), Position = UDim2.new(1, -12, 1, -56),
			Size = UDim2.new(1, -24, 0, 252), BackgroundColor3 = color(config.ink),
			BorderSizePixel = 0, Visible = false,
		})
		new("UISizeConstraint", "MaxWidth", rank, {MaxSize = roblox.Vector2.new(315, 252)})
		corner(rank, 12)
		label(rank, "Heading", "심층 탐험 리더보드", config.accent, {
			Position = UDim2.fromOffset(12, 8), Size = UDim2.new(1, -24, 0, 22), TextSize = 15,
		})
		label(rank, "Entries", "기록을 불러오는 중…", "ECF2FA", {
			Position = UDim2.fromOffset(12, 35), Size = UDim2.new(1, -24, 0, 207),
			TextSize = 13, TextYAlignment = Enum.TextYAlignment.Top,
		})
	end
	new("LocalScript", "Hud", hud, {Source = fs.readFile(source .. "Hud.luau")})
end

local model = roblox.Instance.new("DataModel")
local replicated = model:GetService("ReplicatedStorage")
if config.industry then
	new("RemoteEvent", "GemMineWorkshop", replicated)
	new("StringValue", "GemMineBlueprints", replicated, {Value = serde.encode("json", config.industry)})
end
if config.rankBoard then
	new("StringValue", "GemMineRank", replicated, {Value = "기록을 불러오는 중…"})
end
local scripts = model:GetService("ServerScriptService")
local folder = new("Folder", "GrindGame", scripts)
new("ModuleScript", "Config", folder, {
	Source = ("local HttpService = game:GetService('HttpService')\nreturn HttpService:JSONDecode(%q)"):format(serde.encode("json", config)),
})
new("ModuleScript", "Money", folder, {Source = fs.readFile(source .. "Money.luau")})
new("ModuleScript", "MineWorks", folder, {Source = fs.readFile(source .. "MineWorks.luau")})
new("ModuleScript", "Rules", folder, {Source = fs.readFile(source .. "Rules.luau")})
new("Script", "Server", folder, {Source = fs.readFile(source .. "Server.luau")})
buildWorld(model, config)
buildHud(model, config)
if config.industry then
	new("LocalScript", "MineIndustry", model:GetService("StarterGui").ProgressHud, {
		Source = fs.readFile(source .. "IndustryHud.luau"),
	})
end

local place = config.id .. ".rbxl"
fs.writeFile(place, roblox.serializePlace(model))
print("Wrote", place)
