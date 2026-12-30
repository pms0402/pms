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
local rebirth = load(scripts.Rebirth, {script = {Parent = {Money = money}}, require = passThrough})
local works = load(scripts.MineWorks, {script = {Parent = {Money = money, Rebirth = rebirth}}, require = passThrough})
local rules = load(scripts.Rules, {script = {Parent = {Money = money, MineWorks = works, Rebirth = rebirth}}, require = passThrough})
local config = load(scripts.Config, {game = {GetService = function() return json end}})
local dig = load(scripts.DigLayout)
local terrainModule = load(scripts.DigTerrain, {
	script={Parent={DigLayout=dig}},require=passThrough,
	Enum=roblox.Enum,Vector3=roblox.Vector3,CFrame=roblox.CFrame,Color3=roblox.Color3,Instance=roblox.Instance,
})
local runtimeTerrain
local newTerrain=terrainModule.new
terrainModule.new=function(...)
	runtimeTerrain=newTerrain(...)
	return runtimeTerrain
end
local guide=load(scripts.MineGuide,{script={Parent={Money=money}},require=passThrough})
local plotLayout=load(scripts.PlotLayout)
local plotModule=load(scripts.Plots, {
	script={Parent={PlotLayout=plotLayout}},require=passThrough,
	Vector3=roblox.Vector3,CFrame=roblox.CFrame,Color3=roblox.Color3,
})
local mineRemote = {OnServerEvent=signal()}
local rebirthPayload
local rebirthRemote = {
	OnServerEvent=signal(),
	FireClient=function(_,_,action,payload)
		rebirthPayload= action=="Open" and payload or nil
	end,
}
local breaks, strikes, pickups = 0, 0, 0
mineRemote.FireClient = function(_,_,event)
	if event=="Strike" then
		strikes+=1
	elseif event=="Loot" then
		pickups+=1
	end
end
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
	player_3 = {level=5,coins=18000,deepestMeters=150,deepestFloor=3,tokens=77,strengthXp=14,works={
		parts={7,2,2},owned={Lantern=true},floors={{drill=true}},
	}},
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
		if name=="GemMineRebirth" then return rebirthRemote end
		return {}
	end},
}
local actualWorld=model:GetService("Workspace").GrindWorld
local cube=actualWorld.MineIndustry
local commons=actualWorld.MiningCommons
local warden=actualWorld.TownNPCs.DepthWarden.Torso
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
local socket=wrap(commons.Plots.Plot1.PlotSocket)
local socketTwo=wrap(commons.Plots.Plot2.PlotSocket)
local guard=wrap(warden)
local gateway=wrap(commons.Plots.Plot1.MineGate)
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
		if name=="MiningCommons" then return commons end
		if name=="TownNPCs" then
			return {WaitForChild=function() return {WaitForChild=function() return guard.Parent end} end}
		end
		assert(name=="Excavation")
		return excavation
	end,
	GetDescendants = function() return {workshop,socket,socketTwo,lift,guard,gateway} end,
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
	script = {Parent = {MineWorks = works, Money = money, Rules = rules, Config = config, DigLayout=dig, DigTerrain=terrainModule, Rebirth=rebirth, Plots=plotModule, MineGuide=guide}},
	require = passThrough, workspace = workspace, os = {time = function() return math.floor(now) end, clock = os.clock},
	game = {GetService = function(_, name) return services[name] end, BindToClose = function() end},
	task = scheduler,
	Random = {new = function() return {NextNumber = function() return .9 end, NextInteger = function() return 1 end} end},
	CFrame = roblox.CFrame, Vector3 = roblox.Vector3,
	RaycastParams = {new = function() return {} end}, Enum = roblox.Enum,
})
local function player(id)
	local attrs = {}
	local root = {Position = workshop.Parent.Position,Size=roblox.Vector3.new(2,2,1)}
	local miner = {
		Parent = players, Name = "Miner" .. id, DisplayName="Miner" .. id, UserId = id, CharacterAdded = signal(),
		SetAttribute = function(_, key, value) attrs[key] = value end,
		GetAttribute = function(_, key) return attrs[key] end,
		Kick = function(_, reason) attrs.Kicked = reason end,
		Character = {
			Parent=true,
			FindFirstChild = function() return root end,
			FindFirstChildOfClass = function() return {Health=100,HipHeight=1.5} end,
			PivotTo = function(_, at) root.Position = at.Position end,
		},
	}
	players.PlayerAdded:Fire(miner)
	return miner,root,attrs
end
local miner, root, attrs = player(1)
local idle, idleRoot, idleAttrs = player(2)
assert(attrs.PlotSlot==1 and idleAttrs.PlotSlot==2 and root.Position~=idleRoot.Position)
assert(commons.Plots.Plot1:GetAttribute("OwnerUserId")==1 and commons.Plots.Plot2:GetAttribute("OwnerUserId")==2)
assert(idleAttrs.Status:find("오프라인 생산"))
assert(json:JSONDecode(idleAttrs.MineWorks).floors[1].chest == 24)
local third, _, thirdAttrs = player(4)
local fourth, _, fourthAttrs = player(5)
local fifth, _, fifthAttrs = player(6)
assert(thirdAttrs.PlotSlot==3 and fourthAttrs.PlotSlot==4 and fifthAttrs.PlotSlot==5)
local rejected, _, rejectedAttrs = player(7)
assert(rejectedAttrs.Kicked:find("작업장") and rejectedAttrs.PlotSlot==nil and records.player_7==nil)
players.PlayerRemoving:Fire(rejected)
players.PlayerRemoving:Fire(fourth)
local replacement, _, replacementAttrs = player(7)
assert(replacementAttrs.Kicked==nil and replacementAttrs.PlotSlot==4)
assert(#commons.Plots:GetChildren()==5 and commons.Plots.Plot4:GetAttribute("OwnerUserId")==7)
players.PlayerRemoving:Fire(third)
players.PlayerRemoving:Fire(fifth)
players.PlayerRemoving:Fire(replacement)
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
at(socketTwo,function() socketTwo.Triggered:Fire(miner) end)
assert(attrs.Status:find("다른 광부"))
assert(json:JSONDecode(idleAttrs.MineWorks).floors[1].chest == 24)
at(socket,function() socket.Triggered:Fire(miner) end)
assert(json:JSONDecode(attrs.MineWorks).floors[1].drill)
assert(commons.Plots.Plot1:GetAttribute("StarterDrill"))
at(gateway,function() gateway.Triggered:Fire(miner) end)
assert(root.Position.Z == -22)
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
assert(attrs.Bag==0 and strikes==1 and candidate:GetAttribute("Health")<candidate:GetAttribute("MaxHealth"))
now+=.4
mineRemote.OnServerEvent:Fire(miner,"Hit",candidate)
assert(attrs.Bag==1 and attrs.SurveyKey=="" and attrs.Status:find("희귀") and breaks==1 and pickups==1)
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
assert(commons.Plots.Plot1:GetAttribute("OwnerUserId")==0)
local veteran,veteranRoot,veteranAttrs=player(3)
assert(veteranAttrs.PlotSlot==1 and idleAttrs.PlotSlot==2)
veteranRoot.Position=guard.Parent.Position
now+=.4
rebirthRemote.OnServerEvent:Fire(veteran,"Confirm")
assert(veteranAttrs.Rebirths==0)
now+=.4
guard.Triggered:Fire(veteran)
assert(rebirthPayload.allowed and rebirthPayload.next.salePercent==135)
rebirthRemote.OnServerEvent:Fire(veteran,"Confirm")
assert(veteranAttrs.Rebirths==1 and veteranAttrs.Level==1 and veteranAttrs.CoinsText=="0")
assert(veteranAttrs.Tokens==77 and veteranRoot.Position.Z>65)
assert(records.player_3.rebirths==1 and records.player_3.runDepth==0)
rebirthRemote.OnServerEvent:Fire(veteran,"Confirm")
assert(veteranAttrs.Rebirths==1)
local foothold=runtimeTerrain:spawn(4,4,8)
assert(foothold)
local face=roblox.CFrame.new(foothold.Position+roblox.Vector3.new(0,6,0))
veteranRoot.Position, veteranRoot.CFrame=face.Position,face
selected=foothold
now+=2
mineRemote.OnServerEvent:Fire(veteran,"Recall")
assert(veteranAttrs.HasBeacon and veteranRoot.Position.Z==17)
now+=2
mineRemote.OnServerEvent:Fire(veteran,"Beacon")
assert(veteranRoot.Position==face.Position)
now+=2
mineRemote.OnServerEvent:Fire(veteran,"Recall")
runtimeTerrain:hit(foothold,999,true)
now+=2
mineRemote.OnServerEvent:Fire(veteran,"Beacon")
assert(veteranRoot.Position.Z==17 and not veteranAttrs.HasBeacon)
players.PlayerRemoving:Fire(veteran)
players.PlayerRemoving:Fire(idle)
print("Verified shared digging, five-player admission, owner-only storage, plot reuse, NPC rebirth checks, and saved bonuses.")
