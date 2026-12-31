local roblox = require("@lune/roblox")
local fs = require("@lune/fs")
local luau = require("@lune/luau")

local model = roblox.deserializePlace(fs.readFile("GemMine.rbxl"))
local scripts = model:GetService("ServerScriptService").GrindGame
local dig = luau.load(scripts.DigLayout.Source)()
local crystal = luau.load(scripts.CrystalArt.Source)()
local gui = model:GetService("StarterGui").ProgressHud
assert(luau.compile(gui.DigHud.Source))
assert(luau.compile(gui.MineLighting.Source))
local pickaxe = luau.load(gui.PickaxeArt.Source,{environment={
	Instance=roblox.Instance,Enum=roblox.Enum,Color3=roblox.Color3,Vector3=roblox.Vector3,CFrame=roblox.CFrame,
}})()
local character = roblox.Instance.new("Model")
local hand = roblox.Instance.new("Part")
hand.CFrame = roblox.CFrame.identity
hand.Parent = character
local item, grip = pickaxe.attach(character,hand,roblox.CFrame.identity)
pickaxe.style(item,1)
assert(grip.Part1==item.HickoryShaft and item.CrystalCrest.Transparency==1)
assert(item.HeadRivet.Transparency==1 and not item.ForgedHead.CanCollide)
pickaxe.style(item,5)
assert(item.HeadRivet.Transparency==0 and item.CrystalCrest.Transparency==0)
assert(item.CrystalCrest.Material==roblox.Enum.Material.Neon)
local quarry = model:GetService("Workspace").GrindWorld.Excavation
for tier = 1,2 do
	local gate = quarry["DepthGate"..tier]
	assert(gate.DepthPlate.DepthSign.Level.Text:find(("%dm"):format(tier*50)))
	assert(gate.PortalSconce.GateLight and not gate.Jamb.CanCollide and not gate.Jamb.CanQuery)
end
assert(dig.rowCount == 90 and dig.rowsPerLayer == 30)
assert(dig.meters(dig.layerStuds) == 50)
assert(dig.meters(dig.layerStuds * 2) == 100)
assert(dig.meters(dig.layerStuds * 3) == 150)
assert(dig.floorAtDepth(179) == 1 and dig.floorAtDepth(180) == 2 and dig.floorAtDepth(360) == 3)

local terrainModule = luau.load(scripts.DigTerrain.Source,{environment={
	Instance=roblox.Instance,Enum=roblox.Enum,Color3=roblox.Color3,Vector3=roblox.Vector3,CFrame=roblox.CFrame,
	script={Parent={DigLayout=dig,CrystalArt=crystal}},require=function(value) return value end,
}})()
local terrain = terrainModule.new(roblox.Instance.new("Folder"),7)
local key=dig.key(5,1,9)
local exposed=terrain.byKey[key]
assert(exposed and exposed:GetAttribute("IsOre"))
assert(exposed:GetAttribute("OreTint")==roblox.Color3.fromHex(crystal.palettes[1].body))
assert(exposed.Size.Y==6 and exposed.CanCollide)
assert(exposed:FindFirstChild("Above") and not exposed:FindFirstChild("Below"))
for _, facet in exposed.Above:GetChildren() do
	assert(facet.Anchored and facet.CanQuery and not facet.CanTouch and not facet.CanCollide)
	assert(terrain:surfaceBlock(facet)==exposed)
end
assert(exposed.Above.OreCrust:IsA("WedgePart") and exposed.Above.OreShoulder:IsA("CornerWedgePart"))
local oreCrust = exposed.Above.OreCrust
assert(oreCrust.CFrame.Position.Y > exposed.Position.Y + exposed.Size.Y*.5)
assert(oreCrust.Size.X > exposed.Size.X*.5)
local neighbor = terrain.byKey[dig.key(5,1,8)]
assert(neighbor:GetAttribute("IsOre") and not neighbor:FindFirstChild("South"))
local below=dig.key(5,2,9)
assert(terrain.byKey[below]==nil)
local hp=exposed:GetAttribute("MaxHealth")
assert(hp==8)
local deepestOre = 0
for row = 31, dig.rowCount do
	for x = 1, dig.width do
		local block = dig.describe(x,row,5,7)
		if block.ore then deepestOre = math.max(deepestOre, block.hardness) end
	end
end
assert(deepestOre>=70)
assert(terrain:hit(exposed,1,true)=="Hit")
assert(exposed:GetAttribute("Health")==hp-1 and terrain.byKey[below]==nil)
assert(terrain:hit(exposed,99,false)=="Full")
assert(exposed.Parent==terrain.root)
local result,block=terrain:hit(exposed,99,true)
assert(result=="Broken" and block.ore and terrain.broken==1)
assert(terrain.byKey[key]==nil and terrain.byKey[below] and exposed.Parent==nil)
assert(neighbor:FindFirstChild("South"))
assert(neighbor.South.OreCrust.CFrame.Position.Z > neighbor.Position.Z + neighbor.Size.Z*.5)
assert(terrain:surfaceBlock(neighbor.South.MineralFacet)==neighbor)
assert(not terrain:hit(exposed,100,true))
assert(terrain:spawn(5,1,9)==nil and not terrain:spawn(0,1,1))
assert(terrain:scan(roblox.Vector3.new(0,4,-42),1).ore)
terrain:reset(19)
assert(terrain.broken==0 and terrain.byKey[key] and terrain.byKey[key]~=exposed)
print("Verified 50m layers, exposed-face minerals, physical block collisions, durability, bag-full handling, frontier generation, scan and reset.")
