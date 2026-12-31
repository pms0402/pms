local Crystal = {}

Crystal.palettes = {
	{stone = "223C39", body = "3EBA95", tip = "92F8C7", light = "66F6B6"},
	{stone = "302944", body = "8964D1", tip = "D6B9FF", light = "C390FF"},
	{stone = "47302C", body = "D58142", tip = "FFD498", light = "FFB766"},
	{stone = "322C44", body = "AC63B9", tip = "F8C7EF", light = "EE9DE9"},
}

function Crystal.cluster(api, parent, name, origin, tier, scale, rare)
	local C, V, Enum = api.CFrame, api.Vector3, api.Enum
	local palette = Crystal.palettes[tier]
	local group = api.Instance.new("Folder")
	group.Name = name
	group.Parent = parent

	local function facet(class, name, pose, size, color, material)
		local part = api.Instance.new(class)
		part.Name = name
		part.Size = size * scale
		part.CFrame = pose
		part.Color = api.Color3.fromHex(color)
		part.Material = material
		part.Anchored = true
		part.CanCollide = false
		part.CanTouch = false
		part.CanQuery = false
		part.CastShadow = scale > 1.5
		part.Parent = group
	end

	local function spear(x, z, width, length, tilt, yaw)
		local base = origin * C.new(x*scale, 0, z*scale) * C.Angles(0, yaw, tilt)
		local cap = width * .85
		facet("Part", "CrystalColumn", base * C.new(0, length*scale*.5, 0),
			V.new(width, length, width*.82), palette.body, Enum.Material.SmoothPlastic)
		facet("WedgePart", "CrystalTip", base * C.new(0, (length+cap*.5)*scale, 0) * C.Angles(0, math.pi*.5, 0),
			V.new(width*.82, cap, width), palette.tip, rare and Enum.Material.Neon or Enum.Material.SmoothPlastic)
	end

	spear(-.34,.06,.46,1.18,.27,.52)
	spear(.29,-.11,.37,.82,-.35,-.48)
	if rare or scale > 1.5 then
		spear(.02,.39,.31,.54,-.12,1.1)
	end
	return group
end

return Crystal
