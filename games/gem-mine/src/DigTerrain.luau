local Dig = require(script.Parent.DigLayout)
local Crystal = require(script.Parent.CrystalArt)
local Terrain = {}
Terrain.__index = Terrain

local DIRECTIONS = {
	{1,0,0,"East"},{-1,0,0,"West"},{0,1,0,"Below"},
	{0,-1,0,"Above"},{0,0,1,"South"},{0,0,-1,"North"},
}
local MATERIALS = {Enum.Material.Ground, Enum.Material.Slate, Enum.Material.Basalt}
local artApi = {Instance = Instance, Color3 = Color3, Vector3 = Vector3, CFrame = CFrame, Enum = Enum}

function Terrain:revealVeins(part, block)
	if not block.ore then return end
	for _, side in DIRECTIONS do
		local dx, dr, dz, name = table.unpack(side)
		local rowInLayer = (block.row - 1) % Dig.rowsPerLayer + 1
		local entrance = dx == 1 and block.x == Dig.width and block.z >= 4 and block.z <= 6
			and block.layer < 3 and rowInLayer >= Dig.rowsPerLayer - 1
		local surface = dr == -1 and block.row == 1
		local neighbor = Dig.key(block.x + dx, block.row + dr, block.z + dz)
		if (entrance or surface or self.cleared[neighbor]) and not part:FindFirstChild(name) then
			local normal = Vector3.new(dx, -dr, dz)
			local tangent = dx == 0 and Vector3.xAxis or Vector3.zAxis
			local origin = CFrame.fromMatrix(part.Position + normal * (Dig.cell*.5-.04), tangent, normal)
			local turn = (block.x * 9 + block.row * 5 + block.z * 2) % 16
			Crystal.veinFace(artApi, part, name, origin, block.tier, turn, block.rare)
		end
	end
end

function Terrain:surfaceBlock(hit)
	if self.byPart[hit] then return hit end
	local surface = hit.Parent
	if surface and surface:GetAttribute("OreSurface") and self.byPart[surface.Parent] then
		return surface.Parent
	end
end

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
	if block.ore then
		local palette = Crystal.palettes[block.tier]
		part:SetAttribute("OreTint", Color3.fromHex(block.rare and palette.tip or palette.body))
	end
	block.x, block.row, block.z = x,row,z
	block.key, block.health = key,block.hardness

	self.byKey[key] = part
	self.byPart[part] = block
	self:revealVeins(part, block)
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
		local x, row, z = block.x+dir[1], block.row+dir[2], block.z+dir[3]
		local neighbor = self.byKey[Dig.key(x,row,z)]
		if neighbor then
			self:revealVeins(neighbor, self.byPart[neighbor])
		else
			self:spawn(x,row,z)
		end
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
