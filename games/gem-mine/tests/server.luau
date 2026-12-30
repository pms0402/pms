local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")
local model = roblox.deserializePlace(fs.readFile("GemMine.rbxl"))
local scripts = model:GetService("ServerScriptService").GrindGame
local function load(module, environment)
	return luau.load(module.Source, {environment = environment})()
end
local passThrough = function(value) return value end
local function signal()
	return {
		Connect = function(self, callback) self.callback = callback end,
		Fire = function(self, ...) return self.callback(...) end,
	}
end
local json = {
	JSONDecode = function(_, value) return serde.decode("json", value) end,
	JSONEncode = function(_, value) return serde.encode("json", value) end,
	GenerateGUID = function() return "test-guid" end,
}
local money = load(scripts.Money)
local works = load(scripts.MineWorks, {script = {Parent = {Money = money}}, require = passThrough})
local rules = load(scripts.Rules, {script = {Parent = {Money = money, MineWorks = works}}, require = passThrough})
local config = load(scripts.Config, {game = {GetService = function() return json end}})
local replicated = {}
local remote = {
	OnServerEvent = signal(),
	FireClient = function(_, player, action) replicated[player] = action or "Open" end,
}
local players = {
	PlayerAdded = signal(), PlayerRemoving = signal(), GetPlayers = function() return {} end,
}
local records = {
	player_1 = {level=4,coins=5000,works={parts={50,30,10}}},
	player_2 = {level=1,coins=40,works={clock=1000,floors={{drill=true}}}},
}
local store = {
	UpdateAsync = function(_, key, transform)
		local result = transform(records[key])
		if result then records[key] = result end
		return result
	end,
}
local services = {
	Players = players, MarketplaceService = {PromptGamePassPurchaseFinished = signal()}, HttpService = json,
	DataStoreService = {GetDataStore = function() return store end, GetOrderedDataStore = function() return {} end},
	RunService = {IsStudio = function() return false end},
	ReplicatedStorage = {WaitForChild = function(_, name) return name == "GemMineWorkshop" and remote or {} end},
}
local cube = model:GetService("Workspace").GrindWorld.MineIndustry
local function wrap(part)
	local prompt = part:FindFirstChild("Interact")
	if not prompt then
		for _, child in part:GetChildren() do
			if child:IsA("ProximityPrompt") then prompt = child break end
		end
	end
	local attrs = part:GetAttributes()
	local values = prompt:GetAttributes()
	return {
		Triggered = signal(), MaxActivationDistance = prompt.MaxActivationDistance,
		IsA = function(_, class) return class == "ProximityPrompt" end,
		GetAttribute = function(_, key) return values[key] end,
		Parent = {Position = part.CFrame.Position, GetAttribute = function(_, key) return attrs[key] end},
	}
end
local workshop = wrap(cube.Workshop)
local socket = wrap(cube.Floor1.Socket)
local lift = wrap(cube.Floor1.Lift)
local survey = wrap(cube.Floor1.Survey1)
local now = 2000
local industrial = {
	Workshop = workshop.Parent,
	FindFirstChild = function(_, name) return {Arrival = {Position = cube[name].Arrival.CFrame.Position}} end,
}
local world = {
	WaitForChild = function(_, name) assert(name == "MineIndustry") return industrial end,
	GetDescendants = function() return {workshop,socket,lift,survey} end,
}
local workspace = {
	WaitForChild = function() return world end, GetAttribute = function() return 0 end,
	GetServerTimeNow = function() return now end,
}
load(scripts.Server, {
	script = {Parent = {MineWorks = works, Money = money, Rules = rules, Config = config}},
	require = passThrough, workspace = workspace, os = {time = function() return math.floor(now) end, clock = os.clock},
	game = {GetService = function(_, name) return services[name] end, BindToClose = function() end},
	task = {spawn = function() end, wait = function() end},
	Random = {new = function() return {NextNumber = function() return .9 end, NextInteger = function() return 1 end} end},
	CFrame = roblox.CFrame, Vector3 = roblox.Vector3,
})
local function player(id)
	local attrs = {}
	local root = {Position = workshop.Parent.Position}
	local miner = {
		Parent = players, Name = "Miner" .. id, UserId = id, CharacterAdded = signal(),
		SetAttribute = function(_, key, value) attrs[key] = value end,
		GetAttribute = function(_, key) return attrs[key] end,
		Character = {
			FindFirstChild = function() return root end,
			FindFirstChildOfClass = function() return {Health=100} end,
			PivotTo = function(_, at) root.Position = at.Position end,
		},
	}
	players.PlayerAdded:Fire(miner)
	return miner,root,attrs
end
local miner, root, attrs = player(1)
local function at(target, action)
	root.Position = target.Parent.Position
	now += 0.4
	action()
end
local function buy(name)
	at(workshop, function() remote.OnServerEvent:Fire(miner, name) end)
end
at(workshop,function() workshop.Triggered:Fire(miner) end)
assert(replicated[miner] == "Open")
buy("Cart")
assert(attrs.Status:find("비취 드릴부터"))
at(socket,function() socket.Triggered:Fire(miner) end)
assert(json:JSONDecode(attrs.MineWorks).floors[1].drill)
buy("Cart")
buy("Sorter")
buy("Scanner")
buy("Lantern")
assert(json:JSONDecode(attrs.MineWorks).owned.Scanner)
now += .4
remote.OnServerEvent:Fire(miner,"Scan")
assert(attrs.SurveyKey == 11)
at(survey,function() survey.Triggered:Fire(miner) end)
assert(attrs.Bag == 1 and attrs.SurveyKey == 0 and attrs.Status:find("희귀"))
at(lift,function() lift.Triggered:Fire(miner) end)
assert(attrs.MineFloor == 2 and root.Position.Y < 0)
assert(replicated[miner] == "Close")
at(socket,function() remote.OnServerEvent:Fire(miner,"Bin") end)
assert(not json:JSONDecode(attrs.MineWorks).owned.Bin)
players.PlayerRemoving:Fire(miner)
assert(records.player_1.works.owned.Scanner and records.player_1.lock == nil)
local idle, _, idleAttrs = player(2)
assert(idleAttrs.Status:find("오프라인 생산"))
assert(json:JSONDecode(idleAttrs.MineWorks).floors[1].chest == 24)
players.PlayerRemoving:Fire(idle)
print("Verified server prompt and remote routing, scanner reveals, elevator movement, and offline load/save.")
