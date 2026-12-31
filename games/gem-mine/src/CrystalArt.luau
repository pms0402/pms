local Crystal = {}

Crystal.palettes = {
	{stone = "223C39", crust = "47766A", fracture = "609587", body = "3EBA95", tip = "92F8C7", light = "66F6B6"},
	{stone = "302944", crust = "5F5078", fracture = "816C9D", body = "8964D1", tip = "D6B9FF", light = "C390FF"},
	{stone = "47302C", crust = "875D42", fracture = "A67B55", body = "D58142", tip = "FFD498", light = "FFB766"},
	{stone = "322C44", crust = "735577", fracture = "92739C", body = "AC63B9", tip = "F8C7EF", light = "EE9DE9"},
}

local function newGroup(api, parent, name)
	local group = api.Instance.new("Folder")
	group.Name = name
	group.Parent = parent
	return group
end

local function faceBuilder(api, group, castShadow)
	local query = group:GetAttribute("OreSurface") == true
	return function(class, name, pose, size, color, material)
		local part = api.Instance.new(class)
		part.Name = name
		part.Size = size
		part.CFrame = pose
		part.Color = api.Color3.fromHex(color)
		part.Material = material
		part.Anchored = true
		part.CanCollide = false
		part.CanTouch = false
		part.CanQuery = query
		part.CastShadow = castShadow
		part.Parent = group
	end
end

function Crystal.cluster(api, parent, name, origin, tier, scale, rare)
	local C, V, Enum = api.CFrame, api.Vector3, api.Enum
	local palette = Crystal.palettes[tier]
	local group = newGroup(api, parent, name)
	local facet = faceBuilder(api, group, scale > 1.5)

	local function spear(x, z, width, length, tilt, yaw)
		local base = origin * C.new(x*scale, 0, z*scale) * C.Angles(0, yaw, tilt)
		local cap = width * .85
		facet("Part", "CrystalColumn", base * C.new(0, length*scale*.5, 0),
			V.new(width, length, width*.82)*scale, palette.body, Enum.Material.SmoothPlastic)
		facet("WedgePart", "CrystalTip", base * C.new(0, (length+cap*.5)*scale, 0) * C.Angles(0, math.pi*.5, 0),
			V.new(width*.82, cap, width)*scale, palette.tip, rare and Enum.Material.Neon or Enum.Material.SmoothPlastic)
	end

	spear(-.34,.06,.46,1.18,.27,.52)
	spear(.29,-.11,.37,.82,-.35,-.48)
	if rare or scale > 1.5 then
		spear(.02,.39,.31,.54,-.12,1.1)
	end
	return group
end

function Crystal.veinFace(api, parent, name, origin, tier, turn, rare)
	local C, V, Enum = api.CFrame, api.Vector3, api.Enum
	local palette = Crystal.palettes[tier]
	local group = newGroup(api, parent, name)
	group:SetAttribute("OreSurface", true)
	local facet = faceBuilder(api, group, true)
	local face = origin * C.Angles(0, turn * math.pi/8, 0)
	local variation = (turn % 3 - 1) * .13

	-- Sink the rock into the original face so the vein reads as one broken mass.
	facet("WedgePart", "OreCrust", face * C.new(-.13,.23,-.04) * C.Angles(0,.3,0),
		V.new(3.63,.94,2.99), palette.crust, Enum.Material.Rock)
	facet("CornerWedgePart", "OreShoulder", face * C.new(1.06,.46,.21) * C.Angles(0,2.25,0),
		V.new(1.72,1.24+variation,1.67), palette.fracture, Enum.Material.Slate)
	facet("WedgePart", "OreRidge", face * C.new(-1.1,.36,-.63) * C.Angles(0,-.63,0),
		V.new(1.79,1.06-variation,1.92), palette.stone, Enum.Material.Rock)
	facet("CornerWedgePart", "BrokenEdge", face * C.new(.17,.16,1.1) * C.Angles(0,3.84,0),
		V.new(1.9,.73,1.62), palette.crust, Enum.Material.Slate)

	facet("WedgePart", "ExposedMineral", face * C.new(-.22,.76,-.14) * C.Angles(.16,-.45,-.31),
		V.new(1.36,.89,1.18), palette.body, Enum.Material.SmoothPlastic)
	facet("WedgePart", "MineralFacet", face * C.new(-.48,1.08,-.25) * C.Angles(.12,.64,-.33),
		V.new(.83,.47,.71), palette.tip, rare and Enum.Material.Neon or Enum.Material.SmoothPlastic)
	facet("CornerWedgePart", "MineralSeam", face * C.new(.73,.56,.72) * C.Angles(0,1.1,0),
		V.new(.98,.62,1.1), palette.body, Enum.Material.SmoothPlastic)
	if rare then
		facet("WedgePart", "RareFacet", face * C.new(.92,.92,.26) * C.Angles(-.12,2.31,.27),
			V.new(.62,.69,.63), palette.light, Enum.Material.Neon)
	end
	return group
end

return Crystal
