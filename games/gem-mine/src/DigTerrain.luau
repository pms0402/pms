local Dig = require(script.Parent.DigLayout)
local Terrain = {}
Terrain.__index = Terrain

local DIRECTIONS = {
	{-1,0,0},{1,0,0},{0,-1,0},{0,1,0},{0,0,-1},{0,0,1},
}
local MATERIALS = {Enum.Material.Ground, Enum.Material.Slate, Enum.Material.Basalt}
local CRYSTAL = {Color3.fromRGB(134,217,156),Color3.fromRGB(183,150,246),Color3.fromRGB(253,188,104),Color3.fromRGB(223,162,241)}

function Terrain.new(root, seed)
	local self = setmetatable({
		root = root, byKey = {}, byPart = {}, cleared = {}, broken = 0, seed = seed or 7,
	}, Terrain)
	self:reset(self.seed)
	return self
end

function Terrain:spawn(x, row, z)
	if not Dig.valid(x,row,z) then
		return
	end
	local key = Dig.key(x,row,z)
	if self.byKey[key] or self.cleared[key] then
		return
	end

	local block = Dig.describe(x,row,z,self.seed)
	local position = Vector3.new(Dig.center(x,row,z))
	local part = Instance.new("Part")
	part.Name = "GroundBlock"
	part.Size = Vector3.new(Dig.cell,Dig.cell,Dig.cell)
	part.Position = position
	part.Color = Color3.fromHex(block.color)
	part.Material = MATERIALS[block.layer]
	part.Anchored = true
	part.CanTouch = false
	part.TopSurface, part.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	part:SetAttribute("DigKey", key)
	part:SetAttribute("BlockName", block.name)
	part:SetAttribute("MaxHealth", block.hardness)
	part:SetAttribute("Health", block.hardness)
	part:SetAttribute("BlockFloor", block.layer)
	part:SetAttribute("IsOre", block.ore)
	block.x, block.row, block.z = x,row,z
	block.key, block.health = key,block.hardness

	if block.ore then
		local hex = CRYSTAL[block.tier]
		for index, offset in {{-.9,.7,.8},{.62,-.6,-.45}} do
			local chip = Instance.new("Part")
			chip.Name = "CrystalChip"
			chip.Size = Vector3.new(.28,index == 1 and 1.2 or .75,.65)
			chip.CFrame = CFrame.new(position + Vector3.new(offset[1],offset[2],Dig.cell/2 + .006 + offset[3]*.02))
				* CFrame.Angles(0, .45*index, .6*index)
			chip.Anchored = true
			chip.CanCollide = false
			chip.CanQuery = false
			chip.CanTouch = false
			chip.CastShadow = false
			chip.Color = hex
			chip.Material = block.rare and Enum.Material.Neon or Enum.Material.Glass
			chip.Parent = part
		end
		local crown = Instance.new("Part")
		crown.Name = "CrystalCrown"
		crown.Size = Vector3.new(.95,.11,.54)
		crown.CFrame = CFrame.new(position + Vector3.new(.55,Dig.cell/2+.04, -.46)) * CFrame.Angles(0,.55,0)
		crown.Anchored = true
		crown.CanCollide, crown.CanTouch, crown.CanQuery = false,false,false
		crown.CastShadow = false
		crown.Color = hex
		crown.Material = Enum.Material.Glass
		crown.Parent = part
	end

	self.byKey[key] = part
	self.byPart[part] = block
	part.Parent = self.root
	return part
end

function Terrain:reset(seed)
	self.root:ClearAllChildren()
	table.clear(self.byKey)
	table.clear(self.byPart)
	table.clear(self.cleared)
	self.broken = 0
	self.seed = seed
	for x = 1, Dig.width do
		for z = 1, Dig.width do
			self:spawn(x,1,z)
		end
	end
	for _, row in {30,60} do
		for z = 4, 6 do
			self:spawn(Dig.width,row,z)
			self:spawn(Dig.width,row+1,z)
			self:spawn(Dig.width,row+2,z)
		end
	end
end

function Terrain:hit(part, power, canCollect)
	local block = self.byPart[part]
	if not block then
		return
	end
	if power < block.health then
		block.health -= power
		part:SetAttribute("Health", block.health)
		return "Hit", block
	end
	if not canCollect then
		return "Full", block
	end

	self.byPart[part] = nil
	self.byKey[block.key] = nil
	self.cleared[block.key] = true
	self.broken += 1
	part:Destroy()
	for _, dir in DIRECTIONS do
		self:spawn(block.x+dir[1],block.row+dir[2],block.z+dir[3])
	end
	return "Broken", block
end

function Terrain:scan(position, layer)
	local closest
	local best = math.huge
	for part, block in pairs(self.byPart) do
		if block.ore and block.layer == layer then
			local gap = (position - part.Position).Magnitude
			if gap < best then
				closest = block
				best = gap
			end
		end
	end
	return closest
end

return Terrain
