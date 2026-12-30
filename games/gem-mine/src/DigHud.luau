local Players = game:GetService("Players")
local Replicated = game:GetService("ReplicatedStorage")
local UserInput = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")

local player = Players.LocalPlayer
local remote = Replicated:WaitForChild("GemMineDig")
local mine = workspace:WaitForChild("GrindWorld"):WaitForChild("Excavation"):WaitForChild("Blocks")
local screen = script.Parent
local linen = Color3.fromRGB(245, 232, 204)
local gold = Color3.fromRGB(238, 183, 108)
local ash = Color3.fromRGB(37, 32, 27)

local function create(class, name, owner, properties)
	local instance = Instance.new(class)
	instance.Name = name
	for key, value in pairs(properties) do instance[key] = value end
	instance.Parent = owner
	return instance
end

local function text(owner, name, size, pos, value, fontSize)
	return create("TextLabel",name,owner,{
		Size=size,Position=pos,Text=value,TextColor3=linen,TextSize=fontSize,Font=Enum.Font.GothamMedium,
		BackgroundTransparency=1,TextTruncate=Enum.TextTruncate.AtEnd,
	})
end

local function round(owner, radius)
	create("UICorner","Radius",owner,{CornerRadius=UDim.new(0,radius)})
end
local depth = create("Frame","DepthGauge",screen,{
	AnchorPoint=Vector2.new(1,0),Position=UDim2.new(1,-12,0,12),
	Size=UDim2.fromOffset(156,48),BackgroundColor3=ash,BackgroundTransparency=.1,BorderSizePixel=0,
})
round(depth,8)
local elevation = text(depth,"Now",UDim2.new(1,-10,0,22),UDim2.fromOffset(5,3),"지하 0 m",17)
local record = text(depth,"Record",UDim2.new(1,-10,0,17),UDim2.fromOffset(5,25),"최심 0 m",11)
record.TextColor3 = Color3.fromRGB(197,173,141)

local targetBox = create("Frame","FocusedBlock",screen,{
	AnchorPoint=Vector2.new(.5,0),Position=UDim2.new(.5,0,.5,42),
	Size=UDim2.fromOffset(198,48),BackgroundColor3=ash,BackgroundTransparency=.13,BorderSizePixel=0,Visible=false,
})
round(targetBox,8)
local targetLabel = text(targetBox,"Material",UDim2.new(1,-8,0,25),UDim2.fromOffset(4,3),"",14)
local gauge = create("Frame","IntegrityTrack",targetBox,{
	Size=UDim2.new(1,-20,0,5),Position=UDim2.fromOffset(10,34),BackgroundColor3=Color3.fromRGB(97,80,63),
	BorderSizePixel=0,ClipsDescendants=true,
})
round(gauge,3)
local fill=create("Frame","Integrity",gauge,{
	Size=UDim2.fromScale(1,1),BackgroundColor3=gold,BorderSizePixel=0,
})
round(fill,3)

local function control(name, value, position)
	local button=create("TextButton",name,screen,{
		AnchorPoint=Vector2.new(1,1),Position=position,
		Size=UDim2.fromOffset(110,36),Text=value,TextColor3=linen,TextSize=13,Font=Enum.Font.GothamBold,
		BackgroundColor3=ash,BorderSizePixel=0,BackgroundTransparency=.12,
	})
	round(button,8)
	return button
end
local escape=control("ReturnSurface","T · 지상 복귀",UDim2.new(1,-12,1,-54))
local home=control("ReturnPlot","B · 내 작업장",UDim2.new(1,-12,1,-102))
local touchDig=control("TouchDig","채굴",UDim2.new(1,-12,1,-146))
touchDig.Visible=UserInput.TouchEnabled
local dot=text(screen,"Aim",UDim2.fromOffset(20,20),UDim2.fromScale(.5,.5),"·",24)
dot.AnchorPoint=Vector2.new(.5,.5)
dot.Visible=UserInput.TouchEnabled or UserInput.GamepadEnabled

local selection=create("Highlight","SelectedGround",workspace,{
	DepthMode=Enum.HighlightDepthMode.Occluded,FillColor=gold,FillTransparency=.85,
	OutlineColor=linen,OutlineTransparency=.05,Enabled=false,
})
local signal=create("Highlight","SurveySignal",workspace,{
	DepthMode=Enum.HighlightDepthMode.AlwaysOnTop,FillColor=Color3.fromRGB(244,175,93),FillTransparency=.7,
	OutlineColor=Color3.fromRGB(255,219,160),OutlineTransparency=.1,Enabled=false,
})

local focused, impact
local lastSwing=-1
local holding=false
local pickaxeMotor
local swingTween

local function attachPickaxe(character)
	pickaxeMotor=nil
	local hand=character:FindFirstChild("RightHand") or character:WaitForChild("RightHand",2) or character:FindFirstChild("Right Arm")
	if not hand or player.Character~=character then return end
	local item=create("Model","LocalPickaxe",character,{})
	local handle=create("Part","HickoryHandle",item,{
		Size=Vector3.new(.17,1.84,.19),Color=Color3.fromRGB(151,100,62),Material=Enum.Material.Wood,
		Massless=true,CanCollide=false,CanQuery=false,CanTouch=false,CFrame=hand.CFrame,
	})
	local head=create("Part","ForgedHead",item,{
		Size=Vector3.new(1.24,.2,.28),Color=Color3.fromRGB(153,164,163),Material=Enum.Material.Metal,
		Massless=true,CanCollide=false,CanQuery=false,CanTouch=false,CFrame=handle.CFrame*CFrame.new(.14,.85,0),
	})
	create("WeldConstraint","HeadJoint",head,{Part0=handle,Part1=head})
	for _, dir in {-1,1} do
		local tip=create("WedgePart","PickTip",item,{
			Size=Vector3.new(.29,.24,.3),Color=head.Color,Material=Enum.Material.Metal,
			Massless=true,CanCollide=false,CanQuery=false,CanTouch=false,
			CFrame=head.CFrame*CFrame.new(dir*.62,.025,0)*CFrame.Angles(0,dir*math.pi*.5,0),
		})
		create("WeldConstraint","TipJoint",tip,{Part0=head,Part1=tip})
	end
	pickaxeMotor=create("Motor6D","PickGrip",hand,{
		Part0=hand,Part1=handle,C0=CFrame.new(.13,-.16,-.14)*CFrame.Angles(math.rad(65),0,math.rad(-12)),
	})
end
player.CharacterAdded:Connect(function(character) task.spawn(attachPickaxe,character) end)
if player.Character then task.spawn(attachPickaxe,player.Character) end

local rest=CFrame.new(.13,-.16,-.14)*CFrame.Angles(math.rad(65),0,math.rad(-12))
local function swing()
	local now=os.clock()
	if not focused or focused.Parent~=mine or now-lastSwing<.29 then return end
	lastSwing=now
	remote:FireServer("Hit",focused,impact)
	local handle=pickaxeMotor
	if not handle then return end
	if swingTween then swingTween:Cancel() end
	handle.C0=rest*CFrame.Angles(math.rad(-70),0,.34)
	swingTween=TweenService:Create(handle,TweenInfo.new(.21,Enum.EasingStyle.Quad,Enum.EasingDirection.Out),{C0=rest})
	swingTween:Play()
end

local function recall()
	holding=false
	remote:FireServer("Recall")
end
escape.Activated:Connect(recall)
local function returnHome()
	holding=false
	remote:FireServer("Home")
end
home.Activated:Connect(returnHome)
touchDig.Activated:Connect(swing)
UserInput.InputBegan:Connect(function(input, processed)
	if processed then return end
	if input.KeyCode==Enum.KeyCode.T then recall() end
	if input.KeyCode==Enum.KeyCode.B then returnHome() end
	if input.UserInputType==Enum.UserInputType.MouseButton1 or input.KeyCode==Enum.KeyCode.ButtonR2 then
		holding=true
		swing()
	end
end)
UserInput.InputEnded:Connect(function(input)
	if input.UserInputType==Enum.UserInputType.MouseButton1 or input.KeyCode==Enum.KeyCode.ButtonR2 then holding=false end
end)
UserInput.WindowFocusReleased:Connect(function() holding=false end)

local cast = RaycastParams.new()
cast.FilterType=Enum.RaycastFilterType.Exclude
cast.IgnoreWater=true
local function refreshSignal()
	local key=player:GetAttribute("SurveyKey")
	local candidate
	if key and key~="" then
		for _, part in mine:GetChildren() do
			if part:GetAttribute("DigKey")==key then candidate=part break end
		end
	end
	signal.Adornee=candidate
	signal.Enabled=candidate~=nil
end
player:GetAttributeChangedSignal("SurveyKey"):Connect(refreshSignal)
refreshSignal()

local function refreshDepth()
	local meters=player:GetAttribute("DigMeters") or 0
	elevation.Text=("지하 %d m"):format(meters)
	record.Text=("최심 %d m"):format(player:GetAttribute("DigRecord") or 0)
end
for _, stat in {"DigMeters","DigRecord"} do player:GetAttributeChangedSignal(stat):Connect(refreshDepth) end
refreshDepth()

local FX=create("Folder","LocalMiningEffects",workspace,{})
remote.OnClientEvent:Connect(function(name, position, pigment, premium)
	if name~="Break" then return end
	local camera=workspace.CurrentCamera
	if not camera or (camera.CFrame.Position-position).Magnitude>105 then return end
	for i=1, premium and 6 or 4 do
		local seed=math.random()
		local size=.25+seed*.29
		local chip=create("Part","Chip",FX,{
			Position=position+Vector3.new((math.random()-.5)*3,(math.random()-.5)*3,(math.random()-.5)*3),
			Size=Vector3.new(size,size,size),Color=pigment,Material=premium and Enum.Material.Neon or Enum.Material.Rock,
			Anchored=true,CanCollide=false,CanQuery=false,CanTouch=false,CastShadow=false,
		})
		local endPoint=chip.Position+Vector3.new((math.random()-.5)*5,1+seed*2,(math.random()-.5)*5)
		TweenService:Create(chip,TweenInfo.new(.34),{Position=endPoint,Transparency=1,Size=Vector3.new(.07,.07,.07)}):Play()
		Debris:AddItem(chip,.37)
	end
end)

RunService.RenderStepped:Connect(function()
	local camera, character=workspace.CurrentCamera,player.Character
	local root=character and character:FindFirstChild("HumanoidRootPart")
	local panel=screen:FindFirstChild("Workbench")
	local rebirth=screen:FindFirstChild("RebirthPanel")
	focused, impact=nil,nil
	if root and camera and not (panel and panel.Visible) and not (rebirth and rebirth.Visible) then
		local pointer=UserInput:GetMouseLocation()
		local input=UserInput:GetLastInputType()
		if input==Enum.UserInputType.Touch or input.Name:match("^Gamepad") then
			pointer=camera.ViewportSize*.5
		end
		cast.FilterDescendantsInstances={character,FX}
		local ray=camera:ViewportPointToRay(pointer.X,pointer.Y)
		local hit=workspace:Raycast(ray.Origin,ray.Direction*105,cast)
		if hit and hit.Instance.Parent==mine and (hit.Instance.Position-root.Position).Magnitude<=15.3 then
			focused, impact=hit.Instance, hit.Position
		end
	end
	targetBox.Visible=focused~=nil
	selection.Adornee=focused
	selection.Enabled=focused~=nil
	if focused then
		local hp, max=focused:GetAttribute("Health"),focused:GetAttribute("MaxHealth")
		if hp and max then
			targetLabel.Text=("%s · %d/%d"):format(focused:GetAttribute("BlockName") or "지층",hp,max)
			fill.Size=UDim2.fromScale(hp/max,1)
		end
		if holding then swing() end
	end
end)
