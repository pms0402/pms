local Pickaxe = {}

local steel = {
	Color3.fromHex("867E6C"), Color3.fromHex("B3B6A8"), Color3.fromHex("76BDC2"),
	Color3.fromHex("D4AA63"), Color3.fromHex("C490DB"),
}
local dark = Color3.fromHex("2C3F44")
local copper = Color3.fromHex("A96941")
local walnut = Color3.fromHex("946741")

function Pickaxe.attach(character, hand, rest)
	local model = Instance.new("Model")
	model.Name = "LocalPickaxe"
	model.Parent = character

	local function piece(class, name, at, size, color, material, style, minimumLevel)
		local part = Instance.new(class)
		part.Name = name
		part.Size = size
		part.CFrame = hand.CFrame * rest * at
		part.Color = color
		part.Material = material
		part.Massless = true
		part.CanCollide, part.CanQuery, part.CanTouch = false, false, false
		part:SetAttribute("Finish", style)
		part:SetAttribute("GearLevel", minimumLevel)
		part.Parent = model
		return part
	end
	local function metal(name, at, size, style, minimumLevel)
		return piece("Part", name, at, size, style == "Edge" and steel[1] or dark, Enum.Material.Metal, style, minimumLevel)
	end
	local function tooth(at, size, minimumLevel)
		return piece("WedgePart", "CuttingTooth", at, size, steel[1], Enum.Material.Metal, "Edge", minimumLevel)
	end

	local shaft = piece("Part", "HickoryShaft", CFrame.identity, Vector3.new(.19,2.07,.22), walnut, Enum.Material.Wood)
	piece("Part","Grip",CFrame.new(0,-.47,0),Vector3.new(.25,.83,.26),dark,Enum.Material.Fabric)
	for index = 1,4 do
		piece("Part","GripWrap",CFrame.new(0,-.82+(index-1)*.19,0)*CFrame.Angles(0,0,.13),
			Vector3.new(.27,.075,.28),walnut,Enum.Material.Leather)
	end
	metal("ShaftCollar",CFrame.new(0,.71,0),Vector3.new(.34,.35,.36))
	metal("ForgedHead",CFrame.new(.12,.9,0)*CFrame.Angles(0,0,-.10),Vector3.new(1.34,.25,.32),"Edge")
	tooth(CFrame.new(.88,.82,0)*CFrame.Angles(0,-math.pi*.5,-.28),Vector3.new(.31,.26,.54))
	tooth(CFrame.new(-.57,.89,0)*CFrame.Angles(0,math.pi*.5,.13),Vector3.new(.33,.31,.35))
	local bolt = metal("HeadRivet",CFrame.new(0,.91,0)*CFrame.Angles(0,math.pi*.5,0),
		Vector3.new(.43,.23,.23),nil,2)
	bolt.Shape = Enum.PartType.Cylinder
	bolt.Color = copper
	tooth(CFrame.new(-.63,1.045,0)*CFrame.Angles(0,math.pi*.5,-.26),Vector3.new(.33,.22,.4),3)
	metal("Counterweight",CFrame.new(-.27,.88,0),Vector3.new(.33,.39,.43),nil,3)
	metal("ConductiveSpine",CFrame.new(.31,1.043,0)*CFrame.Angles(0,0,-.1),Vector3.new(.88,.095,.24),"Accent",4)
	tooth(CFrame.new(.47,1.1,0)*CFrame.Angles(0,-math.pi*.5,-.15),Vector3.new(.19,.16,.53),4)
	piece("WedgePart","CrystalCrest",CFrame.new(-.16,1.19,0)*CFrame.Angles(0,.63,.18),
		Vector3.new(.39,.38,.31),steel[5],Enum.Material.Neon,"Accent",5)

	for _, part in model:GetChildren() do
		if part ~= shaft then
			local weld = Instance.new("WeldConstraint")
			weld.Part0, weld.Part1 = shaft, part
			weld.Parent = part
		end
	end
	local grip = Instance.new("Motor6D")
	grip.Name = "PickGrip"
	grip.Part0, grip.Part1, grip.C0 = hand, shaft, rest
	grip.Parent = hand
	return model, grip
end

function Pickaxe.style(model, level)
	level = math.clamp(level, 1, #steel)
	for _, part in model:GetChildren() do
		local finish = part:GetAttribute("Finish")
		part.Transparency = level >= (part:GetAttribute("GearLevel") or 1) and 0 or 1
		if finish == "Edge" then
			part.Color = steel[level]
			part.Material = level == 1 and Enum.Material.Slate or Enum.Material.Metal
		elseif finish == "Accent" then
			part.Color = steel[level]:Lerp(Color3.new(1,1,1),.23)
			part.Material = Enum.Material.Neon
		end
	end
end

return Pickaxe
