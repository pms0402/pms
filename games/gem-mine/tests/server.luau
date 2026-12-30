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
local dig = load(scripts.DigLayout)
local terrainModule = load(scripts.DigTerrain, {
	script={Parent={DigLayout=dig}},require=passThrough,
	Enum=roblox.Enum,Vector3=roblox.Vector3,CFrame=roblox.CFrame,Color3=roblox.Color3,Instance=roblox.Instance,
})
local mineRemote = {OnServerEvent=signal()}
local breaks = 0
mineRemote.FireAllClients = function(_, command)
	assert(command=="Break")
	breaks += 1
end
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
	ReplicatedStorage = {WaitForChild = function(_, name)
		if name=="GemMineWorkshop" then return remote end
		if name=="GemMineDig" then return mineRemote end
		return {}
	end},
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
local blocks = model:GetService("Workspace").GrindWorld.Excavation.Blocks
local excavation = {WaitForChild = function() return blocks end}
local now = 2000
local industrial = {
	Workshop = workshop.Parent,
	FindFirstChild = function(_, name) return {Arrival = {Position = cube[name].Arrival.CFrame.Position}} end,
}
local world = {
	WaitForChild = function(_, name)
		if name=="MineIndustry" then return industrial end
		assert(name=="Excavation")
		return excavation
	end,
	GetDescendants = function() return {workshop,socket,lift} end,
}
local selected
local workspace = {
	WaitForChild = function(_, name)
		if name=="StartSpawn" then return {CFrame=roblox.CFrame.new(0,0,17)} end
		return world
	end,
	GetAttribute = function() return 0 end,
	GetServerTimeNow = function() return now end,
	Raycast = function() return selected and {Instance=selected} end,
}
local workers = {}
local scheduler = {
	spawn=function(callback,...)
		local thread=coroutine.create(callback)
		local ok, errorMessage=coroutine.resume(thread,...)
		assert(ok,errorMessage)
		if coroutine.status(thread)~="dead" then table.insert(workers,thread) end
	end,
	wait=function() coroutine.yield() end,
}
local function tick()
	for _, worker in workers do
		local ok, errorMessage=coroutine.resume(worker)
		assert(ok,errorMessage)
	end
end
load(scripts.Server, {
	script = {Parent = {MineWorks = works, Money = money, Rules = rules, Config = config, DigLayout=dig, DigTerrain=terrainModule}},
	require = passThrough, workspace = workspace, os = {time = function() return math.floor(now) end, clock = os.clock},
	game = {GetService = function(_, name) return services[name] end, BindToClose = function() end},
	task = scheduler,
	Random = {new = function() return {NextNumber = function() return .9 end, NextInteger = function() return 1 end} end},
	CFrame = roblox.CFrame, Vector3 = roblox.Vector3,
	RaycastParams = {new = function() return {} end}, Enum = roblox.Enum,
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
assert(type(attrs.SurveyKey)=="string" and attrs.SurveyKey~="")
for _, part in blocks:GetChildren() do
	if part:GetAttribute("DigKey")==attrs.SurveyKey then selected=part break end
end
assert(selected)
local candidate=selected
root.Position=candidate.Position+roblox.Vector3.new(0,5,0)
now+=.4
mineRemote.OnServerEvent:Fire(miner,"Hit",candidate)
assert(attrs.Bag==0 and candidate:GetAttribute("Health")<candidate:GetAttribute("MaxHealth"))
now+=.4
mineRemote.OnServerEvent:Fire(miner,"Hit",candidate)
assert(attrs.Bag==1 and attrs.SurveyKey=="" and attrs.Status:find("희귀") and breaks==1)
now+=.4
mineRemote.OnServerEvent:Fire(miner,"Hit",candidate)
assert(attrs.Bag==1 and breaks==1)

at(lift,function() lift.Triggered:Fire(miner) end)
assert(attrs.MineFloor==1 and attrs.Status:find("50m"))
root.Position=roblox.Vector3.new(0,-178,dig.centerZ)
now+=1
tick()
assert(attrs.MineFloor==2 and attrs.DigMeters==50)
now+=.4
mineRemote.OnServerEvent:Fire(miner,"Recall")
assert(root.Position.Z==17 and attrs.DigMeters==0)
at(lift,function() lift.Triggered:Fire(miner) end)
assert(attrs.MineFloor == 2 and root.Position.Y < -170)
assert(replicated[miner] == "Close")
at(socket,function() remote.OnServerEvent:Fire(miner,"Bin") end)
assert(not json:JSONDecode(attrs.MineWorks).owned.Bin)
players.PlayerRemoving:Fire(miner)
assert(records.player_1.works.owned.Scanner and records.player_1.lock == nil and records.player_1.deepestFloor==2)
local idle, _, idleAttrs = player(2)
assert(idleAttrs.Status:find("오프라인 생산"))
assert(json:JSONDecode(idleAttrs.MineWorks).floors[1].chest == 24)
players.PlayerRemoving:Fire(idle)
print("Verified real dig remote and health, ore on final hit only, scanner, 50m depth gate, elevator, recall and save.")
