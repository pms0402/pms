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
local Pickaxe = require(screen:WaitForChild("PickaxeArt"))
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
local targetBox = create("Frame","FocusedBlock",screen,{
	AnchorPoint=Vector2.new(.5,0),Position=UDim2.new(.5,0,.5,42),
	Size=UDim2.fromOffset(234,49),BackgroundColor3=Color3.fromRGB(24,34,39),
	BackgroundTransparency=.11,BorderSizePixel=0,Visible=false,
})
round(targetBox,7)
local rim = create("UIStroke","MetalRim",targetBox,{Thickness=1,Transparency=.45,Color=gold})
local accent = create("Frame","OreSwatch",targetBox,{
	Size=UDim2.fromOffset(6,6),Position=UDim2.fromOffset(13,14),
	Rotation=45,BackgroundColor3=gold,BorderSizePixel=0,
})
local targetLabel = text(targetBox,"Material",UDim2.new(1,-94,0,24),UDim2.fromOffset(26,5),"",14)
targetLabel.TextXAlignment = Enum.TextXAlignment.Left
local targetHealth = text(targetBox,"Durability",UDim2.fromOffset(62,24),UDim2.new(1,-73,0,5),"",12)
targetHealth.TextXAlignment = Enum.TextXAlignment.Right
local gauge = create("Frame","IntegrityTrack",targetBox,{
	Size=UDim2.new(1,-24,0,6),Position=UDim2.fromOffset(12,33),BackgroundColor3=Color3.fromRGB(58,69,72),
	BorderSizePixel=0,ClipsDescendants=true,
})
round(gauge,3)
local fill=create("Frame","Integrity",gauge,{
	Size=UDim2.fromScale(1,1),BackgroundColor3=gold,BorderSizePixel=0,
})
round(fill,3)
for section = 1,3 do
	create("Frame","GaugeTick",gauge,{
		Position=UDim2.fromScale(section*.25,0),Size=UDim2.new(0,1,1,0),
		BackgroundColor3=targetBox.BackgroundColor3,BackgroundTransparency=.25,BorderSizePixel=0,ZIndex=2,
	})
end

local pickup=text(screen,"PickupPopup",UDim2.fromOffset(210,28),UDim2.new(.5,0,.5,-38),"",17)
pickup.AnchorPoint=Vector2.new(.5,.5)
pickup.TextStrokeTransparency=.46
pickup.Visible=false
local popupTween
local popupVersion=0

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
local beacon=control("ReturnBeacon","G · 광맥 복귀",UDim2.new(1,-12,1,-147))
local touchDig=control("TouchDig","채굴",UDim2.new(1,-12,1,-194))
local function showBeacon()
	beacon.Visible=player:GetAttribute("HasBeacon")==true and (player:GetAttribute("DigMeters") or 0)<2
end
player:GetAttributeChangedSignal("HasBeacon"):Connect(showBeacon)
player:GetAttributeChangedSignal("DigMeters"):Connect(showBeacon)
showBeacon()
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
local pickaxeRest
local swingTween
local tool
local function stylePickaxe()
	if tool and tool.Parent then Pickaxe.style(tool,player:GetAttribute("Level") or 1) end
end
player:GetAttributeChangedSignal("Level"):Connect(stylePickaxe)

local function attachPickaxe(character)
	pickaxeMotor=nil
	local hand=character:FindFirstChild("RightHand") or character:FindFirstChild("Right Arm")
		or character:WaitForChild("RightHand",2)
	if not hand or player.Character~=character then return end
	pickaxeRest=Pickaxe.restPose(character,hand)
	tool,pickaxeMotor=Pickaxe.attach(character,hand,pickaxeRest)
	stylePickaxe()
end
player.CharacterAdded:Connect(function(character) task.spawn(attachPickaxe,character) end)
if player.Character then task.spawn(attachPickaxe,player.Character) end

local function swing()
	local now=os.clock()
	if not focused or focused.Parent~=mine or now-lastSwing<.29 then return end
	lastSwing=now
	remote:FireServer("Hit",focused,impact)
	local handle=pickaxeMotor
	if not handle then return end
	local rest=pickaxeRest
	if swingTween then swingTween:Cancel() end
	handle.C0=rest*CFrame.Angles(0,0,math.rad(47))
	local strike = TweenService:Create(handle,TweenInfo.new(.095,Enum.EasingStyle.Quad,Enum.EasingDirection.In),{
		C0=rest*CFrame.Angles(0,0,math.rad(-67)),
	})
	swingTween=strike
	strike.Completed:Once(function(playback)
		if playback~=Enum.PlaybackState.Completed or pickaxeMotor~=handle or swingTween~=strike then return end
		swingTween=TweenService:Create(handle,TweenInfo.new(.14,Enum.EasingStyle.Quad,Enum.EasingDirection.Out),{C0=rest})
		swingTween:Play()
	end)
	strike:Play()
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
local function returnToFace()
	if beacon.Visible then
		holding=false
		remote:FireServer("Beacon")
	end
end
beacon.Activated:Connect(returnToFace)
touchDig.Activated:Connect(swing)
UserInput.InputBegan:Connect(function(input, processed)
	if processed then return end
	if input.KeyCode==Enum.KeyCode.T then recall() end
	if input.KeyCode==Enum.KeyCode.B then returnHome() end
	if input.KeyCode==Enum.KeyCode.G then returnToFace() end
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

local FX=create("Folder","LocalMiningEffects",workspace,{})
local hitUntil=0
remote.OnClientEvent:Connect(function(action, value, auxiliary, ore, detail, rare)
	if action=="Loot" then
		popupVersion+=1
		local id=popupVersion
		if popupTween then popupTween:Cancel() end
		pickup.Visible=true
		pickup.Position=UDim2.new(.5,0,.5,-39)
		pickup.Text=("%s  +%d"):format(value,auxiliary)
		pickup.TextColor3=rare and gold or (ore and detail:Lerp(linen,.28) or linen)
		pickup.TextTransparency=0
		pickup.TextStrokeTransparency=.46
		task.delay(.55,function()
			if id~=popupVersion then return end
			popupTween=TweenService:Create(pickup,TweenInfo.new(.27),{
				TextTransparency=1,TextStrokeTransparency=1,Position=UDim2.new(.5,0,.5,-58),
			})
			popupTween:Play()
		end)
		return
	end
	if action~="Break" and action~="Strike" then return end
	local camera=workspace.CurrentCamera
	if not camera or (camera.CFrame.Position-value).Magnitude>85 then return end
	if #FX:GetChildren() >= 115 then return end
	local final=action=="Break"
	if not final then hitUntil=os.clock()+.14 end
	local normal = detail or Vector3.yAxis
	local origin = value + normal*.095
	for index=1,final and (rare and 13 or ore and 9 or 6) or 4 do
		local random=math.random()
		local spark = index <= (rare and 5 or ore and 2 or 0)
		local spread=final and 1.85 or .6
		local size=final and (.26+random*.24) or (.11+random*.13)
		local aim=CFrame.Angles(random*3,random*4,random*2)
		local chip=create(spark and "Part" or "WedgePart","Chip",FX,{
			CFrame=CFrame.new(origin)*aim,
			Size=spark and Vector3.new(.06,size*1.8,.06) or Vector3.new(size,size*.7,size),
			Color=spark and auxiliary:Lerp(linen,.63) or auxiliary,
			Material=spark and Enum.Material.Neon or ore and Enum.Material.Slate or Enum.Material.Rock,
			Anchored=true,CanCollide=false,CanQuery=false,CanTouch=false,CastShadow=false,
		})
		local toss=Vector3.new(math.random()-.5,math.random()*.78,math.random()-.5)*spread*2
		local endPoint=origin+normal*(spread+random*.5)+toss
		local duration=final and (.29+random*.12) or .21
		TweenService:Create(chip,TweenInfo.new(duration,Enum.EasingStyle.Quad,Enum.EasingDirection.Out),{
			CFrame=CFrame.new(endPoint)*CFrame.Angles(random*5,random*4,random*6),
			Transparency=1,Size=Vector3.new(.04,.04,.04),
		}):Play()
		Debris:AddItem(chip,duration+.03)
	end
	if final and ore then
		local flare=create("Part","CrystalFlash",FX,{
			CFrame=CFrame.new(origin),Size=Vector3.new(.1,.1,.1),Transparency=1,
			Anchored=true,CanCollide=false,CanQuery=false,CanTouch=false,
		})
		local light=create("PointLight","MineralFlash",flare,{
			Color=auxiliary,Range=rare and 13 or 8,Brightness=rare and 2.4 or 1.2,
		})
		TweenService:Create(light,TweenInfo.new(.27),{Brightness=0}):Play()
		Debris:AddItem(flare,.3)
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
		if hit then
			local part = hit.Instance
			local surface = part.Parent
			if surface and surface:GetAttribute("OreSurface") then part = surface.Parent end
			if part and part.Parent==mine and (part.Position-root.Position).Magnitude<=15.3 then
				focused, impact=part, hit.Position
			end
		end
	end
	targetBox.Visible=focused~=nil
	selection.Adornee=focused
	selection.Enabled=focused~=nil
	selection.FillTransparency=os.clock()<hitUntil and .67 or .9
	if focused then
		local hp, max=focused:GetAttribute("Health"),focused:GetAttribute("MaxHealth")
		if hp and max then
			local tint=focused:GetAttribute("OreTint") or gold
			targetLabel.Text=focused:GetAttribute("BlockName") or "지층"
			targetHealth.Text=("%d / %d"):format(hp,max)
			accent.BackgroundColor3=tint
			rim.Color=tint
			selection.FillColor=tint
			selection.OutlineColor=tint:Lerp(linen,.35)
			fill.Size=UDim2.fromScale(hp/max,1)
			fill.BackgroundColor3=tint
		end
		if holding then swing() end
	end
end)
