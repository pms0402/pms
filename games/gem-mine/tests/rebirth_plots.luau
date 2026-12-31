local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")
local model = roblox.deserializePlace(fs.readFile("GemMine.rbxl"))
local scripts = model:GetService("ServerScriptService").GrindGame
local world = model:GetService("Workspace").GrindWorld
local function load(module, environment)
	return luau.load(module.Source,{environment=environment})()
end
local function pass(value) return value end
local money = load(scripts.Money)
local rebirth = load(scripts.Rebirth,{script={Parent={Money=money}},require=pass})
local works = load(scripts.MineWorks,{script={Parent={Money=money,Rebirth=rebirth}},require=pass})
local rules = load(scripts.Rules,{script={Parent={Money=money,Rebirth=rebirth,MineWorks=works}},require=pass})
local guide=load(scripts.MineGuide,{script={Parent={Money=money}},require=pass})
local layout = load(scripts.PlotLayout)
local plots = load(scripts.Plots,{script={Parent={PlotLayout=layout}},require=pass,Color3=roblox.Color3,UDim2=roblox.UDim2})
local config = load(scripts.Config,{game={GetService=function()
	return {JSONDecode=function(_, value) return serde.decode("json",value) end}
end}})

local gui=model:GetService("StarterGui").ProgressHud
assert(luau.compile(gui.RebirthHud.Source))
assert(luau.compile(gui.TrainingPose.Source))
assert(#world.TownNPCs:GetChildren()==4)
assert(world.MiningCommons.RingArt.CommonsLift.Interact:GetAttribute("Action")=="PublicMine")
-- The two nearest plots flank the northbound causeway.
local plazaPlots=world.MiningCommons.Plots
assert(layout.capacity==5 and #plazaPlots:GetChildren()==5)
local left=plazaPlots.Plot4.Pivot.CFrame.Position
local right=plazaPlots.Plot3.Pivot.CFrame.Position
assert(left.X < -25 and right.X > 25 and math.abs(left.Z-right.Z)<.01)
local causewayWidth = world.MiningCommons.QuarryCauseway.Size.X
for _, part in world.MiningCommons.RingArt:GetChildren() do
	if part.Name == "OuterCurb" and part.CFrame.Position.Z < layout.startZ then
		local cf = part.CFrame
		local halfWidth = (math.abs(cf.RightVector.X)*part.Size.X + math.abs(cf.LookVector.X)*part.Size.Z)*.5
		assert(math.abs(cf.Position.X) - halfWidth >= causewayWidth*.5)
	end
end
for _, npc in world.TownNPCs:GetChildren() do
	assert(npc.Head and npc.Torso.Interact:GetAttribute("Action"))
end

local town=plots.new(world.MiningCommons)
local players={}
local positions={}
for index=1,layout.capacity do
	local attributes={}
	local player={
		UserId=index,DisplayName="광부 "..index,
		SetAttribute=function(_,name,value) attributes[name]=value end,
	}
	local assigned=town:assign(player)
	assert(town:assign(player)==assigned and assigned:GetAttribute("OwnerUserId")==index)
	assert(attributes.PlotSlot==index and town:owns(player,index))
	assert(assigned.PlotSocket:GetAttribute("PlotSlot")==index)
	assert(assigned.MineGate:GetAttribute("PlotSlot")==index)
	local position=assigned.Pivot.CFrame.Position
	for _, other in positions do
		assert((position-other).Magnitude>50)
	end
	table.insert(positions,position)
	table.insert(players,player)
end
local replacement={UserId=500,DisplayName="New Miner",SetAttribute=function() end}
assert(town:assign(replacement)==nil and town:site(replacement)==nil)
assert(#plazaPlots:GetChildren()==5)
assert(not town:owns(players[1],2))
town:update(players[1],true)
assert(town:site(players[1]).DrillParts.DrillBit.Transparency==0)
town:updateStock(players[1],{drill=true,chest=6,cap=24})
assert(town:site(players[1]).StockMeter.Stock.Fill.Size.X.Scale==.25)
town:release(players[1])
local first=town:assign(replacement)
assert(first.Name=="Plot1" and first.DrillParts.DrillBit.Transparency==1)
assert(first.StockMeter.Stock.Count.Text=="드릴 상자" and first.StockMeter.Stock.Fill.Size.X.Scale==0)
assert(first:GetAttribute("OwnerUserId")==replacement.UserId and town:owns(replacement,1))

local function nextStep(state)
	local snapshot=works.snapshot(state,config)
	snapshot.coins=money.format(state.coins)
	return guide.next(config,state,snapshot)
end
local miner=rules.newProfile()
assert(nextStep(miner)=="첫 곡괭이 강화")
miner.bag,miner.value,miner.coins=5,"45","45"
assert(nextStep(miner):find("준비 완료"))
miner.coins="90"
assert(nextStep(miner):find("라온"))
rules.upgrade(miner,config.gear,config)
miner.works.floors[1].feed=8
assert(nextStep(miner):find("비취 제련"))
works.smelt(miner,config,1)
assert(nextStep(miner):find("제련 중"))
miner.works.parts[1]=2
assert(nextStep(miner):find("비취 드릴 제작"))
works.craftDrill(miner,config,1)
assert(nextStep(miner):find("지금 설치"))
works.socket(miner,config,1,rules.capacity(miner))
assert(nextStep(miner):find("운반 카트"))

local profile=rules.newProfile({
	level=5,coins=16000,deepestMeters=150,deepestFloor=3,tokens=24,
	strengthXp=31,haulingXp=23,appraisalXp=12,bag=2,value="30",earnedAura=true,
	fitnessXp=112,treadmillLevel=8,rackLevel=3,
	works={parts={2,4,9},floors={{drill=true},{crafted=true}},owned={Cart=true,Lantern=true}},
})
assert(rebirth.check(profile) and profile.runDepth==150)
assert(rebirth.apply(profile))
assert(profile.rebirths==1 and profile.level==1 and profile.coins=="0" and profile.bag==0)
assert(profile.runDepth==0 and profile.deepestMeters==150 and profile.deepestFloor==3)
assert(profile.works.owned.Cart and profile.works.parts[3]==9 and profile.earnedAura and profile.tokens==24)
assert(profile.works.floors[1].drill and profile.works.floors[2].crafted)
assert(profile.strengthXp==31 and rules.miningPower(profile)==3)
assert(profile.fitnessXp==112 and profile.haulingXp==23 and profile.treadmillLevel==8 and profile.rackLevel==3)
assert(not rebirth.apply(profile))
local ore={ore=true,tier=1,layer=1}
assert(rules.blockAmount(config,profile,ore)==2)
rules.harvestBlock(config,profile,ore,false)
assert(profile.bag==2 and profile.value=="20")
rules.sell(profile,true)
assert(profile.coins=="27")

local function cartProfile(count)
	local current=rules.newProfile({rebirths=count,works={
		clock=100,owned={Cart=true},floors={{drill=true}},
	}})
	return current
end
local firstTimer,secondTimer=cartProfile(0),cartProfile(1)
assert(works.advance(firstTimer,config,118,true).coins==9)
assert(works.advance(secondTimer,config,118,true).coins==12)
assert(#money.percent(string.rep("9",4096),135)==4096)
assert(money.percent("100000000000000000000000",135)=="135000000000000000000000")
assert(money.percent("1",1)=="0")
local saved=rules.newProfile(profile)
assert(saved.rebirths==1 and saved.runDepth==0 and saved.coins=="27")
local trainer=rules.newProfile({treadmillLevel=120, haulingXp=128})
local upgrade=rules.equipmentPrice(trainer,"Treadmill")
assert(#upgrade>20 and trainer.rackLevel==0 and rules.capacity(trainer)==13)
trainer.coins=upgrade
rules.buyEquipment(trainer,"Treadmill")
assert(trainer.treadmillLevel==121 and trainer.coins=="0")
assert(money.compare(rules.equipmentPrice(trainer,"Treadmill"),upgrade)>0)
assert(rules.equipmentXp(trainer.treadmillLevel)>rules.equipmentXp(120))
print("Verified five spaced radial plots, full capacity and reuse, four interactive NPCs, saved rebirth reset, yield, mining power and manual/offline sale bonuses.")
