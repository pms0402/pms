local roblox = require("@lune/roblox")
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local serde = require("@lune/serde")
local process = require("@lune/process")

local placePath = process.args[1] or "GemMine.rbxl"
local model = roblox.deserializePlace(fs.readFile(placePath))
local scripts = model:GetService("ServerScriptService").GrindGame
local function load(module, environment)
	return luau.load(module.Source, {environment = environment})()
end

local money = load(scripts.Money)
local requireStub = function(value) return value end
local rebirth = load(scripts.Rebirth, {script = {Parent = {Money = money}}, require = requireStub})
local works = load(scripts.MineWorks, {script = {Parent = {Money = money, Rebirth = rebirth}}, require = requireStub})
local rules = load(scripts.Rules, {script = {Parent = {Money = money, MineWorks = works, Rebirth = rebirth}}, require = requireStub})
local config = load(scripts.Config, {
	game = {GetService = function() return {JSONDecode = function(_, json) return serde.decode("json", json) end} end},
})
local gui = model:GetService("StarterGui").ProgressHud
assert(luau.compile(gui.MineIndustry.Source))
assert(luau.compile(gui.Hud.Source))
assert(luau.compile(gui.DigHud.Source))
assert(model:GetService("ReplicatedStorage").GemMineWorkshop:IsA("RemoteEvent"))
local world = model:GetService("Workspace").GrindWorld
local industry = world.MineIndustry
	assert(world.MiningCommons.Plots.Plot1.PlotSocket.Interact:GetAttribute("Action") == "PlotSocket")
	assert(world.TownNPCs.DepthWarden.Torso.Interact:GetAttribute("Action") == "Rebirth")
for tier = 1, 3 do
	local floor = industry["Floor" .. tier]
	assert(floor.Arrival.CFrame.Position.Y < 1)
	if tier > 1 then assert(floor.Socket.Interact:GetAttribute("Tier") == tier) end
end
assert(math.abs(industry.Floor3.Arrival.CFrame.Position.Y - industry.Floor2.Arrival.CFrame.Position.Y + 180) < .1)
assert(industry.Workshop.Interact:GetAttribute("Action") == "Workshop")
local line = industry.OreLine
for _, branch in {"Sale","Forge","Reserve"} do
	assert(line.Waypoints[branch].Transparency == 1 and line.Indicators[branch].Material == roblox.Enum.Material.Neon)
end
assert(line.Roller.Shape == roblox.Enum.PartType.Cylinder and not line.Roller.CanCollide)
assert(industry.Furnace.ProgressPane.ProgressPanel.Fill.Size.X.Scale == 0)

local profile = rules.newProfile()
local swing = {damage = {}}
local function haul(playerProfile, tier, hits, rare)
	for _ = 1, hits do rules.interact(config, playerProfile, swing, tier, 0, 0, rare and 0 or 1) end
end

for _ = 1, 5 do haul(profile, 1, 8, false) end
assert(profile.value == "45")
rules.sell(profile, true)
assert(#profile.works.lots == 0 and profile.coins == "45")
assert(profile.haulingXp == 0 and profile.fitnessXp == 0)
assert(rules.upgrade(profile, config.gear, config):find("45개"))
for _ = 1, 5 do haul(profile, 1, 8, false) end
rules.sell(profile)
assert(rules.upgrade(profile, config.gear, config):find("레벨 2"))
assert(profile.coins == "0" and rules.miningPower(profile) == 3)
for _ = 1, 8 do haul(profile, 1, 3, false) end
assert(profile.bag == 8)
assert(works.smelt(profile, config, 1):find("제련 시작"))
assert(works.snapshot(profile,config).jobTier==1)
assert(profile.bag == 0 and profile.value == "0")
assert(works.smelt(profile, config, 1):find("제련 중"))
works.advance(profile, config, 100, false)
works.advance(profile, config, 123, false)
assert(profile.works.parts[1] == 0)
assert(works.craftDrill(profile, config, 1):find("2개 더"))
works.advance(profile, config, 124, false)
assert(profile.works.parts[1] == 2)
assert(not works.snapshot(profile,config).jobTier)
assert(works.socket(profile, config, 1, rules.capacity(profile)):find("제작하세요"))
assert(not profile.works.floors[1].drill and profile.works.parts[1] == 2)
assert(works.craftDrill(profile, config, 1):find("제작 완료"))
assert(works.craftDrill(profile, config, 1):find("이미 제작"))
profile = rules.newProfile(profile)
assert(profile.coins == "0" and profile.works.parts[1] == 0)
assert(profile.works.floors[1].crafted and not profile.works.floors[1].drill)
assert(works.socket(profile, config, 1, rules.capacity(profile)):find("설치!"))
assert(profile.coins == "0" and profile.works.floors[1].drill and not profile.works.floors[1].crafted)
assert(not works.canEnter(profile, config, 3))
works.advance(profile, config, 133, false)
assert(profile.works.floors[1].regular == 1)
assert(works.socket(profile, config, 1, rules.capacity(profile)):find("1개"))
assert(profile.bag == 1 and profile.value == "9")
assert(rules.newProfile(profile).works.floors[1].drill)

local offline = rules.newProfile(profile)
local online = rules.newProfile(profile)
works.advance(offline, config, 151, true)
works.advance(online, config, 151, false)
assert(offline.works.floors[1].regular == 1 and online.works.floors[1].regular == 2)
local payout = works.advance(offline, config, 9*3600, true)
assert(payout.raw <= works.chestCapacity(offline, config, 1))
assert(works.advance(offline, config, 9*3600, true) == nil)
assert(offline.works.floors[1].regular + offline.works.floors[1].rare == 24)

local factory = rules.newProfile({level = 5, coins = 25000})
factory.works.parts = {60,40,20}
assert(works.craftDrill(factory, config, 1):find("제작 완료"))
assert(works.socket(factory, config, 1, rules.capacity(factory)):find("설치"))
assert(works.buy(factory, config, "Cart"):find("설치"))
assert(works.buy(factory, config, "Sorter"):find("설치"))
assert(works.buy(factory, config, "AutoForge"):find("설치"))
assert(works.buy(factory, config, "Lantern"):find("설치"))
assert(works.canEnter(factory, config, 3))
assert(works.buy(factory, config, "Scanner"):find("설치"))
local beforeCraft = factory.coins
assert(works.craftDrill(factory, config, 2):find("제작 완료"))
assert(works.craftDrill(factory, config, 3):find("제작 완료"))
assert(works.socket(factory, config, 2, rules.capacity(factory)):find("설치"))
assert(works.socket(factory, config, 3, rules.capacity(factory)):find("설치"))
assert(factory.coins == beforeCraft)
assert(works.buy(factory, config, "Hoist"):find("설치"))
assert(works.buy(factory, config, "Power"):find("설치"))
assert(works.buy(factory, config, "Bin"):find("설치"))
assert(works.chestCapacity(factory, config, 1) == 72)
local oldCoins = factory.coins
local oldParts = factory.works.parts[1]
assert(works.route(factory, config, 1):find("제련소"))
works.advance(factory, config, 200, false)
works.advance(factory, config, 560, false)
assert(factory.works.floors[1].reserve > 0)
assert(factory.works.parts[1] > oldParts)
assert(money.compare(factory.coins, oldCoins) > 0)
local reservations = factory.works.floors[1].reserve
assert(works.changePower(factory):find("채굴 우선"))
assert(works.changePower(factory):find("제련 우선"))
works.advance(factory, config, 620, true)
assert(factory.works.floors[1].reserve >= reservations)
local restored = rules.newProfile(factory)
assert(restored.works.owned.Sorter and restored.works.owned.Hoist and restored.works.power == 2)
assert(restored.works.clock == 620 and restored.works.floors[1].route == "Forge")
assert(restored.works.parts[1] == factory.works.parts[1])

local precise = rules.newProfile({bag = 7, value = "63"})
assert(works.smelt(precise, config, 1):find("0/8"))
assert(precise.bag == 7 and precise.value == "63")
local mixture = rules.newProfile()
for i = 1, 8 do haul(mixture,1,8,i==8) end
assert(mixture.bag == 8 and mixture.value == "90")
works.smelt(mixture,config,1)
assert(mixture.bag == 0 and mixture.value == "0")
print("Verified ore accounting, smelting, parts-only drill crafting and installation, saved crafted drills, and operating equipment.")
