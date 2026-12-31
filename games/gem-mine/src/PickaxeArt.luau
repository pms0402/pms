local Pickaxe = {}

local steel = {
	Color3.fromHex("5E6C71"), Color3.fromHex("8497A0"), Color3.fromHex("427C83"),
	Color3.fromHex("A97845"), Color3.fromHex("6C518D"),
}
local gunmetal = Color3.fromHex("2F4146")
local brass = Color3.fromHex("AA8054")
local ash = Color3.fromHex("A77B54")
local leather = Color3.fromHex("47362F")
local silver = Color3.fromHex("D7E0DC")
local mint = Color3.fromHex("B9E7D6")

-- Each station gives the X position and the lower and upper edges of the forged head.
local profile = {
	{-.94, 1.56, 1.72},
	{-.81, 1.48, 1.78},
	{-.47, 1.44, 1.83},
	{-.10, 1.40, 1.86},
	{ .28, 1.42, 1.84},
	{ .63, 1.37, 1.76},
	{ .96, 1.25, 1.59},
	{1.20, 1.09, 1.38},
	{1.36,  .92, 1.10},
	{1.38,  .86,  .88},
}

local function neutralHand(character, hand)
	local root = character:FindFirstChild("HumanoidRootPart")
	if not root then return CFrame.identity end

	local byChild = {}
	for _, joint in character:GetDescendants() do
		if joint:IsA("Motor6D") and joint.Part0 and joint.Part1 then
			byChild[joint.Part1] = joint
		end
	end
	local frame, limb = CFrame.identity, hand
	for _=1,8 do
		if limb == root then return frame end
		local joint = byChild[limb]
		if not joint then break end
		frame = joint.C0 * joint.C1:Inverse() * frame
		limb = joint.Part0
	end
	return root.CFrame:ToObjectSpace(hand.CFrame)
end

function Pickaxe.restPose(character, hand)
	local grip = hand:FindFirstChild("RightGripAttachment")
	local palm = grip and grip:IsA("Attachment") and grip.Position
		or Vector3.new(0, -hand.Size.Y*(hand.Name == "Right Arm" and .44 or .18), 0)
	local neutral = neutralHand(character, hand)
	local forward = -Vector3.zAxis
	local up = (Vector3.yAxis + forward*.39 + Vector3.xAxis*.09).Unit
	local cuttingSide = (forward - up*forward:Dot(up)).Unit
	return CFrame.fromMatrix(palm,neutral:VectorToObjectSpace(cuttingSide),neutral:VectorToObjectSpace(up))
end

function Pickaxe.attach(character, hand, rest)
	local model = Instance.new("Model")
	model.Name = "LocalPickaxe"
	local worldGrip = hand.CFrame * rest

	local function piece(class, name, pose, size, color, material, finish, level)
		local part = Instance.new(class)
		part.Name = name
		part.Size = size
		part.CFrame = worldGrip * pose
		part.Color = color
		part.Material = material
		part.Massless = true
		part.CanCollide, part.CanQuery, part.CanTouch = false, false, false
		part:SetAttribute("Finish", finish)
		part:SetAttribute("GearLevel", level)
		part.Parent = model
		return part
	end
	local function ring(name, height, length, width, color, material, finish, level)
		local part = piece("Part",name,CFrame.new(0,height,0)*CFrame.Angles(0,0,math.pi*.5),
			Vector3.new(length,width,width),color,material,finish,level)
		part.Shape = Enum.PartType.Cylinder
		return part
	end

	local pivot = piece("Part","GripPivot",CFrame.identity,Vector3.new(.1,.1,.1),gunmetal,Enum.Material.SmoothPlastic)
	pivot.Transparency = 1
	pivot.CastShadow = false
	ring("AshHandle",.50,2.11,.176,ash,Enum.Material.Wood)
	ring("LeatherGrip",0,.65,.244,leather,Enum.Material.Leather)
	for index=1,4 do
		ring("GripStitch",-.24+(index-1)*.16,.031,.251,ash,Enum.Material.Leather)
	end
	ring("GripCollar",.345,.073,.256,brass,Enum.Material.Metal)
	ring("HeelCap",-.54,.16,.268,gunmetal,Enum.Material.Metal)
	ring("HeelBand",-.49,.04,.276,brass,Enum.Material.Metal)
	ring("SocketCollar",1.34,.32,.29,gunmetal,Enum.Material.Metal)
	ring("SocketFerrule",1.25,.086,.307,brass,Enum.Material.Metal)
	ring("ReinforcedSocket",1.465,.19,.379,gunmetal,Enum.Material.Metal,nil,3)

	local function triangle(a, b, c, thickness, finish)
		local ab, ac, bc = b-a, c-a, c-b
		if ab.Magnitude > ac.Magnitude and ab.Magnitude > bc.Magnitude then
			c,a = a,c
		elseif ac.Magnitude > bc.Magnitude then
			a,b = b,a
		end
		ab, ac, bc = b-a, c-a, c-b
		local right = ac:Cross(ab).Unit
		local back = bc.Unit
		local up = back:Cross(right).Unit
		local height = math.abs(ab:Dot(up))
		if height < .003 then return end
		local function half(point, across, along)
			local width = math.abs((point-a):Dot(back))
			if width < .003 then return end
			piece("WedgePart","ForgedHead",CFrame.fromMatrix((a+point)*.5,across,up,along),
				Vector3.new(thickness,height,width),steel[1],Enum.Material.Metal,finish)
		end
		half(b,right,back)
		half(c,-right,-back)
	end

	local function blade(thickness, finish)
		for index=1,#profile-1 do
			local left, right = profile[index], profile[index+1]
			local function edges(station)
				local x, lower, upper = table.unpack(station)
				local bevel = lower + math.min(.067,(upper-lower)*.42)
				return Vector3.new(x,finish=="Bevel" and lower or bevel,0),
					Vector3.new(x,finish=="Bevel" and bevel or upper,0)
			end
			local lowA, highA = edges(left)
			local lowB, highB = edges(right)
			triangle(highA,lowA,highB,thickness,finish)
			triangle(highB,lowA,lowB,thickness,finish)
		end
	end

	blade(.28,"Steel")
	blade(.236,"Bevel")
	for _, side in {-1,1} do
		local rivet = piece("Part","HeadRivet",CFrame.new(.02,1.633,side*.167)*CFrame.Angles(0,math.pi*.5,0),
			Vector3.new(.055,.188,.188),brass,Enum.Material.Metal,nil,2)
		rivet.Shape = Enum.PartType.Cylinder
		local inlay = piece("Part","InsetGem",CFrame.new(.02,1.633,side*.197)*CFrame.Angles(0,math.pi*.5,0),
			Vector3.new(.019,.095,.095),mint,Enum.Material.Neon,"Inlay",5)
		inlay.Shape = Enum.PartType.Cylinder
	end

	for _, part in model:GetChildren() do
		if part ~= pivot then
			local weld = Instance.new("WeldConstraint")
			weld.Part0, weld.Part1 = pivot, part
			weld.Parent = part
		end
	end
	model.PrimaryPart = pivot
	model.Parent = character
	local grip = Instance.new("Motor6D")
	grip.Name = "PickGrip"
	grip.Part0, grip.Part1, grip.C0 = hand, pivot, rest
	grip.Parent = hand
	return model, grip
end

function Pickaxe.style(model, level)
	level = math.clamp(level,1,#steel)
	for _, part in model:GetChildren() do
		if part == model.PrimaryPart then continue end
		local finish = part:GetAttribute("Finish")
		part.Transparency = level >= (part:GetAttribute("GearLevel") or 1) and 0 or 1
		if finish == "Steel" then
			part.Color = steel[level]
		elseif finish == "Bevel" then
			part.Color = steel[level]:Lerp(silver,.67)
		elseif finish == "Inlay" then
			part.Color = steel[level]:Lerp(mint,.64)
		end
	end
end

return Pickaxe
