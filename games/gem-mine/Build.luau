local roblox = require("@lune/roblox")
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local Color3, Vector3, CFrame = roblox.Color3, roblox.Vector3, roblox.CFrame
local UDim, UDim2, Enum = roblox.UDim, roblox.UDim2, roblox.Enum

local source = "src/"
local dig = require("./src/DigLayout")
local layout = require("./src/PlotLayout")
local crystal = require("./src/CrystalArt")
local function color(hex)
	return Color3.fromHex(hex)
end

local config = {
	id = "GemMine", mode = "Mine", title = "보석 광산", gear = "곡괭이",
	instruction = "내 작업장의 이동 안내판에서 공용 갱도로 갈 수 있어요. 땅을 클릭해 채굴하세요.",
	action = "채굴", accent = "EDCA87", ink = "202B28",
	sky = "D7E8F3", clock = 14.7,
	orderGoal = 13, firstOrderGoal = 9, expeditionGoal = 11, tokenReward = 2,
	training = true, rankBoard = true,
	industry = {
		upgrades = {90, 420, 1550, 5200},
		floors = {
			{name = "비취 광산", level = 1, part = "비취 코어", input = 8, output = 2, seconds = 24, interval = 9, storage = 24},
			{name = "자수정 갱도", level = 2, part = "자수정 렌즈", input = 9, output = 2, seconds = 34, interval = 14, storage = 20},
			{name = "태양석 심층", level = 4, part = "태양석 합금", input = 10, output = 2, seconds = 45, interval = 20, storage = 18},
		},
		blueprints = {
			Drill1 = {name = "비취 드릴", floor = 1, parts = {2, 0, 0}, effect = "비취를 계속 캐서 내 상자로 보내요."},
			Drill2 = {name = "자수정 드릴", floor = 2, parts = {3, 1, 0}, effect = "2층에서도 자수정이 자동으로 쌓여요."},
			Drill3 = {name = "심층 드릴", floor = 3, parts = {4, 0, 1}, effect = "태양석을 자동으로 캘 수 있어요."},
			Cart = {name = "운반 카트", requires = "Drill1", coins = 340, parts = {3, 0, 0}, effect = "드릴 상자에서 판매대까지 자동으로 운반해요."},
			Bin = {name = "대형 상자", requires = "Drill1", coins = 250, parts = {2, 0, 0}, effect = "드릴 저장량과 오프라인 생산 한도가 3배가 돼요."},
			Sorter = {name = "광석 분류기", requires = "Cart", coins = 900, parts = {4, 1, 0}, effect = "희귀 광석을 보관하고 일반 광석의 경로를 바꿀 수 있어요."},
			Scanner = {name = "광맥 스캐너", level = 2, coins = 520, parts = {2, 1, 0}, effect = "현재 층에 숨은 희귀 광맥이 보여요."},
			Lantern = {name = "심층 랜턴", level = 2, coins = 320, parts = {0, 2, 0}, effect = "곡괭이 Lv.4에서 어두운 3층에 들어갈 수 있어요."},
			AutoForge = {name = "자동 제련로", requires = "Sorter", coins = 1450, parts = {4, 2, 0}, effect = "제련소로 보낸 원광이 자동으로 가공돼요."},
			Power = {name = "전력 배분 장치", requires = "AutoForge", coins = 3100, parts = {0, 0, 2}, effect = "채굴 우선과 제련 우선을 바꿀 수 있어요."},
			Hoist = {name = "화물 승강기", requires = "Drill3", coins = 6200, parts = {2, 1, 3}, effect = "세 층의 광석을 빠르게 실어 나르기 시작해요."},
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
		{name = "비취", level = 1, strength = 8, value = 9, color = "7CE8AE"},
		{name = "자수정", level = 2, strength = 24, value = 19, color = "B68BFC"},
		{name = "태양석", level = 4, strength = 46, value = 37, color = "FFAA60"},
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
		Size = UDim2.fromOffset(176, 55), StudsOffsetWorldSpace = Vector3.new(0, 5.8, 0),
		MaxDistance = 33, LightInfluence = 0, AlwaysOnTop = false,
	})
	local box = new("Frame", "SignPanel", gui, {
		Size = UDim2.fromScale(1, 1), BackgroundColor3 = color("202923"),
		BackgroundTransparency = 0.16, BorderSizePixel = 0,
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
	part(world,name.."Counter",Vector3.new(x,1,7),Vector3.new(6.2,2,3.4),"685341",{Material=Enum.Material.WoodPlanks})
	part(world,name.."OakTop",Vector3.new(x,2.1,7),Vector3.new(6.55,.27,3.7),"AD926A",{Material=Enum.Material.Wood})
	part(world,name.."CounterPaint",Vector3.new(x,1.15,8.72),Vector3.new(5.38,1.06,.15),accent,{
		Material=Enum.Material.WoodPlanks,CanCollide=false,CanQuery=false,
	})
	for _, offset in {-2.83,2.83} do
		part(world,name.."CounterTrim",Vector3.new(x+offset,1.08,8.78),Vector3.new(.17,1.72,.18),"C4A97B",{
			Material=Enum.Material.Wood,CanCollide=false,CanQuery=false,
		})
	end
	for _, offset in {-2.65,2.65} do
		part(world,name.."Upright",Vector3.new(x+offset,2.4,5.2),Vector3.new(.34,4.8,.34),"6B513D",{Material=Enum.Material.Wood})
	end
	part(world,name.."Awning",CFrame.new(x,4.9,6.2)*CFrame.Angles(math.rad(8),0,0),Vector3.new(6.9,.20,4.5),accent,{Material=Enum.Material.Fabric})
	part(world,name.."AwningTrim",Vector3.new(x,4.68,8.44),Vector3.new(6.96,.22,.19),"C3AD7F",{
		Material=Enum.Material.Wood,CanCollide=false,CanQuery=false,
	})
	part(world,name.."SampleCrate",Vector3.new(x-1.73,2.42,6.68),Vector3.new(.98,.5,1.04),"8C7354",{
		Material=Enum.Material.WoodPlanks,CanCollide=false,CanQuery=false,
	})
	local terminal=part(world,name,Vector3.new(x,1.5,8.75),Vector3.new(3.3,2,1.1),"715943",{
		CanCollide=false,CanQuery=false,Transparency=1,
	})
	return terminal
end

local function buildWorld(model, config)
	local workspace = model:GetService("Workspace")
	workspace.FallenPartsDestroyHeight = -620
	workspace:SetAttribute("SupporterPassId", 0)
	local lighting = model:GetService("Lighting")
	lighting.ClockTime = config.clock
	lighting.Brightness = 2.5
	lighting.Ambient = color("6C6B7C")
	lighting.OutdoorAmbient = color("AAAEC0")
	lighting.GlobalShadows = true
	new("Atmosphere", "Dust", lighting, {
		Density = 0.19, Offset = 0.07, Color = color(config.sky), Decay = color("C2B49B"), Haze = 0.55, Glare = 0.08,
	})
	new("ColorCorrectionEffect","QuarryGrade",lighting,{
		Brightness=.016,Contrast=.08,Saturation=.15,TintColor=color("FFF8ED"),
	})
	new("BloomEffect","MineralGlow",lighting,{Intensity=.24,Size=24,Threshold=1.35})

	local world = new("Folder", "GrindWorld", workspace)
	part(world,"CampBedrock",Vector3.new(0,-5,0),Vector3.new(76,10,66),"675847",{Material=Enum.Material.Rock})
	part(world,"CampGround",Vector3.new(0,-.29,0),Vector3.new(76,.55,66),"766957",{Material=Enum.Material.Ground})
	local context={
		new=new,part=part,sign=sign,prompt=addPrompt,Vector3=Vector3,CFrame=CFrame,Enum=Enum,color=color,dig=dig,layout=layout,
		Instance=roblox.Instance,Color3=Color3,Font=roblox.Font,Vector2=roblox.Vector2,UDim2=UDim2,crystal=crystal,
	}
	require("./src/QuarryArt")(context,world)
	part(world,"Trail",Vector3.new(0,.03,-4.2),Vector3.new(10.8,.07,55),"A2937C",{Material=Enum.Material.Cobblestone,CanCollide=false,CanQuery=false})
	local spawn = new("SpawnLocation", "StartSpawn", workspace, {
		Anchored = true, Neutral = true, Duration = 0, Material = Enum.Material.SmoothPlastic,
		Size = Vector3.new(7,.2,6), CFrame = CFrame.new(0,.12,17), Transparency = 1,
	})
	spawn.AllowTeamChangeOnTouch = false
	for index = 1, 14 do
		part(world,"TimberSleeper",Vector3.new(0,.09,-index*2.1+2),Vector3.new(4.2,.13,.46),"73543B",{
			Material=Enum.Material.Wood,CanCollide=false,CanQuery=false,
		})
	end
	for _, x in {-1.15,1.15} do
		part(world,"MineRail",Vector3.new(x,.19,-14),Vector3.new(.12,.13,34),"8A867B",{
			Material=Enum.Material.Metal,CanCollide=false,CanQuery=false,
		})
	end

	for _, position in {{-20,16},{8,9},{25,17},{-16,-21},{31,-11},{-29,1}} do
		part(world,"MineCrate",CFrame.new(position[1],.95,position[2])*CFrame.Angles(0,.22,0),Vector3.new(1.8,1.9,2.1),"806142",{Material=Enum.Material.WoodPlanks})
	end

	local seller = booth(world,"Market",-10,"447B65")
	sign(seller,"광물 매입","가방 속 자원 판매","E6D4A8")

	local upgrades = booth(world,"Upgrades",10,"A36A45")
	sign(upgrades,"장비점","곡괭이 · 가방 강화","F5D59F")

	local earnedAura = booth(world,"TokenShop",-24,"5F6280")
	sign(earnedAura,"작업 토큰 상점","골드 오라 · 160토큰","F5D59F")
	addPrompt(earnedAura,"EarnAura","토큰으로 구매","골드 오라")
	local pass=part(world,"Supporter",Vector3.new(27,1.2,15),Vector3.new(3.2,2.4,2.8),"C19B65",{
		CanCollide=false,CanQuery=false,Transparency=1,Material=Enum.Material.Wood,
	})
	sign(pass,"골드 오라","로벅스 게임 패스","F5D59F").Enabled=false
	addPrompt(pass,"Supporter","로벅스로 구매","골드 오라").Enabled=false

	require("./src/IndustryWorld")(context,world,config)
	require("./src/ShaftWorld")(context,world)
	require("./src/SocialWorld")(context,world)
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
		Position = UDim2.fromOffset(12, 12), Size = UDim2.new(1, -24, 0, 139),
		BackgroundColor3 = color(config.ink), BackgroundTransparency = 0.08, BorderSizePixel = 0,
	})
	corner(panel, 15)
	new("UISizeConstraint", "MaxWidth", panel, {MaxSize = roblox.Vector2.new(405, height)})
	new("UIStroke", "Outline", panel, {Color = color(config.accent), Transparency = 0.66, Thickness = 1})
	label(panel, "Title", config.title, config.accent, {
		Position = UDim2.fromOffset(13, 7), Size = UDim2.new(1, -95, 0, 23), TextSize = 20,
	})
	local details = new("TextButton", "DetailsToggle", panel, {
		Position=UDim2.new(1,-75,0,8),Size=UDim2.fromOffset(65,24),Text="광산 기록",
		TextColor3=color("F5D398"),TextSize=11,BackgroundColor3=color("4B4034"),BorderSizePixel=0,
	})
	corner(details,6)
	label(panel, "Stats", "", "FFFFFF", {
		Position = UDim2.fromOffset(13, 34), Size = UDim2.new(1, -26, 0, 20), TextSize = 15,
	})
	label(panel, "Objective", "", "F0D09D", {
		Position=UDim2.fromOffset(13,61),Size=UDim2.new(1,-26,0,20),TextSize=14,
	})
	label(panel, "ObjectiveDetail", "", "D6E5D7", {
		Position=UDim2.fromOffset(13,84),Size=UDim2.new(1,-26,0,18),TextSize=12,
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
		for index, name in {"Fitness", "Hauling", "Strength"} do
			label(panel, name, "", "B8DBED", {
				Position = UDim2.fromOffset(13, 119 + playtimeHeight + (index - 1) * 18),
				Size = UDim2.new(1, -26, 0, 16), TextSize = 12,
			})
		end
	end
	panel:SetAttribute("ExpandedHeight",height)
	panel:SetAttribute("ExpandedStatusY",119 + playtimeHeight + trainingHeight)
	label(panel, "Status", config.instruction, "ECF2FA", {
		Position = UDim2.fromOffset(13, 103), Size = UDim2.new(1, -26, 0, 32),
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
	new("RemoteEvent", "GemMineDig", replicated)
	new("RemoteEvent", "GemMineRebirth", replicated)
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
new("ModuleScript", "Rebirth", folder, {Source = fs.readFile(source .. "Rebirth.luau")})
new("ModuleScript", "Plots", folder, {Source = fs.readFile(source .. "Plots.luau")})
new("ModuleScript", "MineGuide", folder, {Source = fs.readFile(source .. "MineGuide.luau")})
new("ModuleScript", "PlotLayout", folder, {Source = fs.readFile(source .. "PlotLayout.luau")})
new("ModuleScript", "MineWorks", folder, {Source = fs.readFile(source .. "MineWorks.luau")})
new("ModuleScript", "DigLayout", folder, {Source = fs.readFile(source .. "DigLayout.luau")})
new("ModuleScript", "CrystalArt", folder, {Source = fs.readFile(source .. "CrystalArt.luau")})
new("ModuleScript", "DigTerrain", folder, {Source = fs.readFile(source .. "DigTerrain.luau")})
new("ModuleScript", "Rules", folder, {Source = fs.readFile(source .. "Rules.luau")})
new("Script", "Server", folder, {Source = fs.readFile(source .. "Server.luau")})
buildWorld(model, config)
buildHud(model, config)
new("LocalScript", "RebirthHud", model:GetService("StarterGui").ProgressHud, {
	Source = fs.readFile(source .. "RebirthHud.luau"),
})
new("LocalScript", "DigHud", model:GetService("StarterGui").ProgressHud, {
	Source = fs.readFile(source .. "DigHud.luau"),
})
new("ModuleScript", "PickaxeArt", model:GetService("StarterGui").ProgressHud, {
	Source = fs.readFile(source .. "PickaxeArt.luau"),
})
new("LocalScript", "MineLighting", model:GetService("StarterGui").ProgressHud, {
	Source = fs.readFile(source .. "MineLighting.luau"),
})
new("LocalScript", "TrainingPose", model:GetService("StarterGui").ProgressHud, {
	Source = fs.readFile(source .. "TrainingPose.luau"),
})
if config.industry then
	new("LocalScript", "MineIndustry", model:GetService("StarterGui").ProgressHud, {
		Source = fs.readFile(source .. "IndustryHud.luau"),
	})
end

local place = config.id .. ".rbxl"
fs.writeFile(place, roblox.serializePlace(model))
print("Wrote", place)
