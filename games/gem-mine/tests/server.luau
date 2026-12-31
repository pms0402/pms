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
local crystal = load(scripts.CrystalArt)
local terrainModule = load(scripts.DigTerrain, {
	script={Parent={DigLayout=dig,CrystalArt=crystal}},require=passThrough,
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
	Color3=roblox.Color3,UDim2=roblox.UDim2,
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
local fracture
mineRemote.FireClient = function(_,_,event)
	if event=="Strike" then
		strikes+=1
	elseif event=="Loot" then
		pickups+=1
	end
end
mineRemote.FireAllClients = function(_, command, point, tint, ore, normal, rare)
	assert(command=="Break")
	breaks += 1
	fracture = {point=point,tint=tint,ore=ore,normal=normal,rare=rare}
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
		Triggered = signal(), MaxActivationDistance = prompt.MaxActivationDistance, HoldDuration = prompt.HoldDuration,
		PromptButtonHoldBegan = signal(), PromptButtonHoldEnded = signal(),
		IsA = function(_, class) return class == "ProximityPrompt" end,
		GetAttribute = function(_, key) return values[key] end,
		Parent = {Position = part.CFrame.Position, CFrame = part.CFrame, GetAttribute = function(_, key) return attrs[key] end},
	}
end
local workshop = wrap(cube.Workshop)
local socket=wrap(commons.Plots.Plot1.PlotSocket)
local socketTwo=wrap(commons.Plots.Plot2.PlotSocket)
local plotFour=commons.Plots.Plot4
local treadmill, buyTreadmill = wrap(plotFour.Treadmill.Stand), wrap(plotFour.Treadmill.Terminal)
local squat, buySquat = wrap(plotFour.SquatRack.Stand), wrap(plotFour.SquatRack.Terminal)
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
	GetDescendants = function() return {workshop,socket,socketTwo,lift,guard,gateway,treadmill,buyTreadmill,squat,buySquat} end,
}
local selected, rayDirection
local workspace = {
	WaitForChild = function(_, name)
		if name=="StartSpawn" then return {CFrame=roblox.CFrame.new(0,0,17)} end
		return world
	end,
	GetAttribute = function() return 0 end,
	GetServerTimeNow = function() return now end,
	Raycast = function(_, _, direction)
		rayDirection = direction
		return selected and {Instance=selected}
	end,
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
	local humanoid = {Health=100,HipHeight=1.5}
	local miner = {
		Parent = players, Name = "Miner" .. id, DisplayName="Miner" .. id, UserId = id, CharacterAdded = signal(),
		SetAttribute = function(_, key, value) attrs[key] = value end,
		GetAttribute = function(_, key) return attrs[key] end,
		Kick = function(_, reason) attrs.Kicked = reason end,
		Character = {
			Parent=true,
			FindFirstChild = function() return root end,
			FindFirstChildOfClass = function() return humanoid end,
			PivotTo = function(_, at) root.Position = at.Position end,
		},
	}
	players.PlayerAdded:Fire(miner)
	return miner,root,attrs,humanoid
end
local miner, root, attrs = player(1)
local idle, idleRoot, idleAttrs = player(2)
assert(attrs.PlotSlot==1 and idleAttrs.PlotSlot==2 and root.Position~=idleRoot.Position)
assert(commons.Plots.Plot1:GetAttribute("OwnerUserId")==1 and commons.Plots.Plot2:GetAttribute("OwnerUserId")==2)
assert(idleAttrs.Status:find("오프라인 생산"))
assert(json:JSONDecode(idleAttrs.MineWorks).floors[1].chest == 24)
assert(commons.Plots.Plot2.StockMeter.Stock.Count.Text=="24 / 24")
assert(not json:JSONDecode(idleAttrs.MineWorks).floors[1].crafted)
local third, _, thirdAttrs = player(4)
local fourth, _, fourthAttrs = player(5)
local fifth, _, fifthAttrs = player(6)
assert(thirdAttrs.PlotSlot==3 and fourthAttrs.PlotSlot==4 and fifthAttrs.PlotSlot==5)
local rejected, _, rejectedAttrs = player(7)
assert(rejectedAttrs.Kicked:find("작업장") and rejectedAttrs.PlotSlot==nil and records.player_7==nil)
players.PlayerRemoving:Fire(rejected)
players.PlayerRemoving:Fire(fourth)
records.player_7 = {coins=500}
local replacement, trainingRoot, replacementAttrs, trainingHumanoid = player(7)
assert(replacementAttrs.Kicked==nil and replacementAttrs.PlotSlot==4)
assert(#commons.Plots:GetChildren()==5 and commons.Plots.Plot4:GetAttribute("OwnerUserId")==7)
local function exerciseAt(target)
	now += .5
	trainingRoot.Position = target.Parent.Position
end
exerciseAt(buyTreadmill)
buyTreadmill.Triggered:Fire(replacement)
assert(replacementAttrs.CoinsText=="440" and plotFour.Treadmill.Stand.Interact.Enabled)
exerciseAt(buyTreadmill)
buyTreadmill.Triggered:Fire(replacement)
assert(replacementAttrs.CoinsText=="290" and plotFour.Treadmill:GetAttribute("EquipmentLevel")==2)
exerciseAt(buySquat)
buySquat.Triggered:Fire(replacement)
assert(replacementAttrs.CoinsText=="215" and plotFour.SquatRack.Stand.Interact.Enabled)
exerciseAt(treadmill)
treadmill.PromptButtonHoldBegan:Fire(replacement)
now += .4
treadmill.PromptButtonHoldEnded:Fire(replacement)
now += treadmill.HoldDuration
treadmill.Triggered:Fire(replacement)
assert(replacementAttrs.FitnessLine:find("0/28") and trainingHumanoid.WalkSpeed==16)
local function repetition(prompt)
	exerciseAt(prompt)
	prompt.PromptButtonHoldBegan:Fire(replacement)
	now += prompt.HoldDuration
	prompt.Triggered:Fire(replacement)
	prompt.PromptButtonHoldEnded:Fire(replacement)
end
for _=1,3 do repetition(treadmill) end
for _=1,5 do repetition(squat) end
assert(trainingHumanoid.WalkSpeed>16 and replacementAttrs.FitnessLine:find("30/112"))
assert(replacementAttrs.Capacity==11 and replacementAttrs.HaulingLine:find("35/128"))
exerciseAt(treadmill)
idleRoot.Position = treadmill.Parent.Position
treadmill.PromptButtonHoldBegan:Fire(idle)
now += treadmill.HoldDuration
treadmill.Triggered:Fire(idle)
assert(idleAttrs.FitnessLine:find("0/28") and idleAttrs.Status:find("내 작업장"))
players.PlayerRemoving:Fire(third)
players.PlayerRemoving:Fire(fifth)
players.PlayerRemoving:Fire(replacement)
assert(records.player_7.fitnessXp==30 and records.player_7.haulingXp==35)
assert(records.player_7.treadmillLevel==2 and records.player_7.rackLevel==1)
assert(not plotFour.Treadmill.Stand.Interact.Enabled)
local returning, _, returningAttrs, returningHumanoid = player(7)
assert(returningAttrs.PlotSlot==3 and returningAttrs.Capacity==11 and returningHumanoid.WalkSpeed>16)
assert(commons.Plots.Plot3.Treadmill:GetAttribute("EquipmentLevel")==2)
players.PlayerRemoving:Fire(returning)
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
assert(attrs.Status:find("제작하세요") and not json:JSONDecode(attrs.MineWorks).floors[1].drill)
at(socket,function() remote.OnServerEvent:Fire(miner, "CraftDrill", 1) end)
assert(not json:JSONDecode(attrs.MineWorks).floors[1].crafted)
local cashBeforeDrill = attrs.CoinsText
at(workshop,function() remote.OnServerEvent:Fire(miner, "CraftDrill", 1) end)
assert(attrs.Status:find("제작 완료") and attrs.CoinsText==cashBeforeDrill)
assert(json:JSONDecode(attrs.MineWorks).floors[1].crafted and not commons.Plots.Plot1:GetAttribute("StarterDrill"))
at(workshop,function() remote.OnServerEvent:Fire(miner, "CraftDrill", 1) end)
assert(attrs.Status:find("이미 제작") and json:JSONDecode(attrs.MineWorks).parts[1]==48)
at(socket,function() socket.Triggered:Fire(miner) end)
assert(json:JSONDecode(attrs.MineWorks).floors[1].drill)
assert(commons.Plots.Plot1:GetAttribute("StarterDrill") and attrs.CoinsText==cashBeforeDrill)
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
selected=candidate.Above.MineralFacet
local impact=selected.CFrame.Position
local tint=candidate:GetAttribute("OreTint")
assert(impact.Y > candidate.Position.Y + dig.cell*.5 + .11)
local hits = math.ceil(candidate:GetAttribute("MaxHealth")/rules.miningPower(rules.newProfile(records.player_1)))
for index=1,hits do
	now+=.4
	mineRemote.OnServerEvent:Fire(miner,"Hit",candidate,impact)
	assert((rayDirection.Unit-(impact-root.Position).Unit).Magnitude<.001)
	if index<hits then assert(attrs.Bag==0 and candidate:GetAttribute("Health")<candidate:GetAttribute("MaxHealth")) end
end
assert(strikes==hits-1 and attrs.Bag==1 and attrs.SurveyKey=="" and attrs.Status:find("희귀") and breaks==1 and pickups==1)
assert(fracture.point==impact and fracture.tint==tint and fracture.normal==roblox.Vector3.yAxis)
assert(fracture.ore and fracture.rare)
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
print("Verified shared digging, five-player admission, owner-only plots and training, timed workouts, equipment upgrades, saved stats and rebirth.")
