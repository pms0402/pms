local Players = game:GetService("Players")
local Replicated = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")
local RunService = game:GetService("RunService")
local UserInput = game:GetService("UserInputService")
local TweenService = game:GetService("TweenService")

local player = Players.LocalPlayer
local industry = workspace:WaitForChild("GrindWorld"):WaitForChild("MineIndustry")
local remote = Replicated:WaitForChild("GemMineWorkshop")
local config = HttpService:JSONDecode(Replicated:WaitForChild("GemMineBlueprints").Value)
local gui = script.Parent

local ink = Color3.fromRGB(19, 30, 47)
local panelColor = Color3.fromRGB(32, 47, 66)
local white = Color3.fromRGB(220, 236, 246)
local muted = Color3.fromRGB(164, 185, 204)
local mint = Color3.fromRGB(157, 233, 190)
local gold = Color3.fromRGB(247, 194, 118)

local function create(class, name, parent, props)
	local instance = Instance.new(class)
	instance.Name = name
	for key, value in pairs(props or {}) do instance[key] = value end
	instance.Parent = parent
	return instance
end

local function round(parent, radius)
	create("UICorner", "Radius", parent, {CornerRadius = UDim.new(0, radius)})
end

local function label(parent, name, size, position, text, color)
	return create("TextLabel", name, parent, {
		Size = size, Position = position, Text = text, BackgroundTransparency = 1,
		TextColor3 = color or white, TextSize = 14, Font = Enum.Font.GothamMedium,
		TextXAlignment = Enum.TextXAlignment.Left, TextTruncate = Enum.TextTruncate.AtEnd,
	})
end

local function button(parent, name, size, position, text)
	local control = create("TextButton", name, parent, {
		Size = size, Position = position, Text = text, BackgroundColor3 = panelColor,
		TextColor3 = white, TextSize = 13, Font = Enum.Font.GothamBold, BorderSizePixel = 0,
	})
	round(control, 7)
	return control
end

local view = create("Frame", "Workbench", gui, {
	AnchorPoint = Vector2.new(.5, .5), Position = UDim2.fromScale(.5, .5),
	Size = UDim2.new(1, -20, 1, -20), BackgroundColor3 = ink, BorderSizePixel = 0, Visible = false, ZIndex = 10,
})
round(view, 14)
create("UISizeConstraint", "Bounds", view, {MaxSize = Vector2.new(590, 560)})
local heading = label(view, "Heading", UDim2.new(1,-68,0,28), UDim2.fromOffset(16,9), "광산 작업대", mint)
heading.TextSize = 20
local close = button(view, "Close", UDim2.fromOffset(43,32), UDim2.new(1,-55,0,8), "닫기")
close.Activated:Connect(function() view.Visible = false end)
local wallet = label(view, "Wallet", UDim2.new(1,-30,0,22), UDim2.fromOffset(16,40), "불러오는 중…", gold)
local report = label(view, "Report", UDim2.new(1,-30,0,22), UDim2.fromOffset(16,65), "", mint)
local list = create("ScrollingFrame", "RecipesAndEquipment", view, {
	Position = UDim2.fromOffset(14,93), Size = UDim2.new(1,-28,1,-106),
	BackgroundTransparency = 1, AutomaticCanvasSize = Enum.AutomaticSize.Y,
	CanvasSize = UDim2.fromOffset(0,0), ScrollBarThickness = 5, BorderSizePixel = 0,
})
create("UIListLayout", "Layout", list, {Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder})
local order = 0
local function row(height)
	order += 1
	local frame = create("Frame", "Row", list, {
		LayoutOrder = order, Size = UDim2.new(1,-8,0,height), BackgroundColor3 = panelColor, BorderSizePixel = 0,
	})
	round(frame, 8)
	return frame
end

local ovens = {}
local drillRows = {}
for tier, recipe in ipairs(config.floors) do
	local frame = row(64)
	local title = label(frame,"Recipe",UDim2.new(1,-103,0,22),UDim2.fromOffset(10,4),recipe.part.." 제련",white)
	title.TextSize = 14
	local details = label(frame,"Details",UDim2.new(1,-103,0,26),UDim2.fromOffset(10,29),"",muted)
	details.TextSize = 12
	local act = button(frame,"Smelt",UDim2.fromOffset(86,40),UDim2.new(1,-94,0,12),"제련 시작")
	act.BackgroundColor3 = Color3.fromRGB(100,72,53)
	act.Activated:Connect(function() remote:FireServer("Smelt", tier) end)
	ovens[tier] = details

	local plan = config.blueprints["Drill" .. tier]
	local craftRow = row(62)
	label(craftRow,"Drill",UDim2.new(1,-104,0,22),UDim2.fromOffset(10,5),plan.name,mint)
	local materials = label(craftRow,"Materials",UDim2.new(1,-104,0,25),UDim2.fromOffset(10,29),"",gold)
	materials.TextSize = 12
	materials.TextWrapped = true
	local craft = button(craftRow,"Craft",UDim2.fromOffset(86,40),UDim2.new(1,-94,0,11),"제작")
	craft.BackgroundColor3 = Color3.fromRGB(50,81,70)
	craft.Activated:Connect(function() remote:FireServer("CraftDrill", tier) end)
	drillRows[tier] = {plan = plan, materials = materials, button = craft}
end

local buyButtons = {}
for _, key in {"Cart","Bin","Lantern","Sorter","Scanner","AutoForge","Power","Hoist"} do
	local plan = config.blueprints[key]
	local frame = row(69)
	label(frame,"Title",UDim2.new(1,-111,0,20),UDim2.fromOffset(10,4),plan.name,white)
	local text = label(frame,"Effect",UDim2.new(1,-111,0,18),UDim2.fromOffset(10,24),plan.effect,muted)
	text.TextSize = 11
	local costs = {tostring(plan.coins) .. "코인"}
	for tier, count in ipairs(plan.parts) do
		if count > 0 then table.insert(costs, config.floors[tier].part .. " " .. count) end
	end
	local requirement = plan.requires and (" · " .. config.blueprints[plan.requires].name .. " 필요") or ""
	local price = label(frame,"Cost",UDim2.new(1,-111,0,18),UDim2.fromOffset(10,44),table.concat(costs," · ") .. requirement,gold)
	price.TextSize = 11
	local buy = button(frame,"Install",UDim2.fromOffset(86,40),UDim2.new(1,-94,0,14),"설치")
	buy.BackgroundColor3 = Color3.fromRGB(50,81,70)
	buy.Activated:Connect(function() remote:FireServer(key) end)
	buyButtons[key] = buy
end

local routeButtons = {}
for tier, recipe in ipairs(config.floors) do
	local frame = row(48)
	label(frame,"Floor",UDim2.new(1,-145,1,0),UDim2.fromOffset(10,0),tier.."층 · "..recipe.name,white)
	local route = button(frame,"Route",UDim2.fromOffset(126,34),UDim2.new(1,-134,0,7),"판매 경로")
	route.BackgroundColor3 = Color3.fromRGB(48,71,101)
	route.Activated:Connect(function() remote:FireServer("Route",tier) end)
	routeButtons[tier] = route
end
local powerFrame = row(45)
label(powerFrame,"Title",UDim2.new(1,-148,1,0),UDim2.fromOffset(10,0),"전력 배분",white)
local power = button(powerFrame,"Power",UDim2.fromOffset(126,32),UDim2.new(1,-134,0,7),"균형")
power.BackgroundColor3 = Color3.fromRGB(48,71,101)
power.Activated:Connect(function() remote:FireServer("PowerMode") end)

local dock = create("Frame", "IndustryState", gui, {
	AnchorPoint = Vector2.new(.5,1), Position = UDim2.new(.5,0,1,-60),
	Size = UDim2.new(0.62,0,0,62), BackgroundColor3 = ink, BorderSizePixel = 0,
})
create("UISizeConstraint","Bounds",dock,{MaxSize=Vector2.new(245,62)})
round(dock, 8)
local floorStatus = label(dock,"Floor",UDim2.new(1,-12,0,19),UDim2.fromOffset(6,3),"1층 · 비취 광산",mint)
local chest = label(dock,"Chest",UDim2.new(1,-12,0,17),UDim2.fromOffset(6,23),"하린의 작업대에서 드릴 제작",muted)
chest.TextSize = 11
local scan = button(dock,"Scanner",UDim2.new(1,-12,0,18),UDim2.fromOffset(6,41),"Q · 광맥 스캔")
scan.TextSize = 11
scan.Visible = false
local function scanNow() remote:FireServer("Scan") end
scan.Activated:Connect(scanNow)
UserInput.InputBegan:Connect(function(input, processed)
	if not processed and scan.Visible and input.KeyCode == Enum.KeyCode.Q then scanNow() end
end)

local state
local floors = {}
local colors = {Color3.fromRGB(125,235,175), Color3.fromRGB(181,147,255), Color3.fromRGB(247,170,89)}
local visuals = create("Folder", "LocalCargo", industry)
local line = industry:WaitForChild("OreLine")
local furnace = industry:WaitForChild("Furnace")
local indicators = line.Indicators
local gateArm = line.GateArm
local restGate = gateArm.CFrame
local progressFill = furnace.ProgressPane.ProgressPanel.Fill
local heat = furnace.Crucible.Heat
local furnaceFraction = 0
local progressTween
local paths = {}
for _, destination in {"Sale","Forge","Reserve"} do
	local markers = line.Waypoints
	local junction = markers.Junction.Position
	local finish = markers[destination].Position
	local positions = {markers.Intake.Position,markers.RampEnd.Position,junction,finish}
	local lengths,total = {},0
	for index=1,#positions-1 do
		local length=(positions[index+1]-positions[index]).Magnitude
		lengths[index]=length
		total+=length
	end
	paths[destination] = {
		positions=positions,lengths=lengths,total=total,
		steer=CFrame.lookAt(restGate.Position,restGate.Position+(finish-junction))*CFrame.Angles(0,math.pi*.5,0),
	}
end
local activeCargo = {}
local ownPlot, personalBit, bitStart
local plotModels = workspace:WaitForChild("GrindWorld"):WaitForChild("MiningCommons"):WaitForChild("Plots")
local function mapPlot()
	local assigned = player:GetAttribute("PlotSlot")
	ownPlot = assigned and plotModels:FindFirstChild("Plot"..assigned) or nil
	personalBit = ownPlot and ownPlot.DrillParts:FindFirstChild("DrillBit") or nil
	bitStart = personalBit and personalBit.CFrame or nil
end
plotModels.ChildAdded:Connect(mapPlot)
player:GetAttributeChangedSignal("PlotSlot"):Connect(mapPlot)
mapPlot()

for tier = 1, 3 do
	local floor = industry:WaitForChild("Floor" .. tier)
	local machine = floor:WaitForChild("DrillVisual")
	floors[tier] = {floor = floor, machine = machine, bit = machine.Bit, origin = machine.Bit.CFrame}
end

local function cargo(tier, destination, rare, delay)
	if #activeCargo >= 22 then return end
	local path = paths[destination]
	local chunk = create("WedgePart", "OreInTransit", visuals, {
		CFrame = CFrame.new(path.positions[1]), Size = Vector3.new(.64,.48,.72),
		Anchored = true, CanCollide = false, CanTouch = false, CanQuery = false,
		Color = rare and gold or colors[tier], Material = Enum.Material.Slate,
	})
	table.insert(activeCargo, {part=chunk,started=os.clock()+delay,path=path,destination=destination})
end

local function showStatus()
	report.Text = player:GetAttribute("Status") or ""
end
player:GetAttributeChangedSignal("Status"):Connect(showStatus)

local function refresh()
	local raw = player:GetAttribute("MineWorks")
	if not raw then return end
	local updated = HttpService:JSONDecode(raw)
	local floorIndex = player:GetAttribute("MineFloor") or 1
	local localFloor = updated.floors[floorIndex]
	local plotNumber = player:GetAttribute("PlotSlot") or 1
	floorStatus.Text = ("%d층 · 내 작업장 %d번"):format(floorIndex,plotNumber)
	if localFloor.drill then
		chest.Text = ("드릴 상자 %d/%d · 희귀 보관 %d"):format(localFloor.chest, localFloor.cap, localFloor.reserve)
	elseif localFloor.crafted then
		chest.Text = "제작 완료 · 받침대에서 설치"
	else
		chest.Text = "하린의 작업대에서 드릴 제작"
	end
	scan.Visible = updated.owned.Scanner
	wallet.Text = ("%s코인  ·  코어 %d  ·  렌즈 %d  ·  합금 %d"):format(updated.coins, table.unpack(updated.parts))
	gateArm.Transparency = updated.owned.Sorter and 0 or 1
	local jobTier=updated.jobTier
	local fraction=jobTier and math.clamp(1-updated.job/config.floors[jobTier].seconds,0,1) or 0
	if furnaceFraction~=fraction then
		if progressTween then progressTween:Cancel() end
		progressTween=TweenService:Create(progressFill,TweenInfo.new(.3,Enum.EasingStyle.Linear),{
			Size=UDim2.fromScale(fraction,1),
		})
		progressTween:Play()
		furnaceFraction=fraction
	end
	furnace.Crucible.Material=jobTier and Enum.Material.Neon or Enum.Material.Metal
	furnace.Crucible.Color=jobTier and gold or Color3.fromRGB(117,65,42)
	heat.Brightness=jobTier and 1.27 or .13
	for tier, recipe in ipairs(config.floors) do
		local data = updated.floors[tier]
		ovens[tier].Text = ("원광 %d/%d · %d개 · %d초"):format(data.available, recipe.input, recipe.output, recipe.seconds)
		if jobTier == tier then
			ovens[tier].Text ..= " · 제련로 " .. updated.job .. "초"
		end
		local drill = drillRows[tier]
		drill.button.Interactable = not data.drill and not data.crafted
		if data.drill then
			drill.button.Text = "설치됨"
			drill.materials.Text = drill.plan.effect
		elseif data.crafted then
			drill.button.Text = "제작 완료"
			drill.materials.Text = tier == 1 and "내 작업장 받침대에서 설치" or ("%d층 받침대에서 설치"):format(tier)
		else
			drill.button.Text = "제작"
			local parts = {}
			for materialTier, needed in ipairs(drill.plan.parts) do
				if needed > 0 then
					table.insert(parts, ("%s %d/%d"):format(config.floors[materialTier].part, updated.parts[materialTier], needed))
				end
			end
			drill.materials.Text = table.concat(parts, " · ")
		end
		routeButtons[tier].Text = data.route == "Forge" and "일반 → 제련소" or "일반 → 판매대"
		local floor = floors[tier]
		for _, part in ipairs(floor.machine:GetChildren()) do
			part.Transparency = data.drill and 0 or 1
		end
		if state and floorIndex == 1 and updated.owned.Cart then
			local before = state.floors[tier]
			local wasSorting = state.owned.Sorter
			local regularDestination = wasSorting and before.route == "Forge" and "Forge" or "Sale"
			for i=1,math.min(data.movedRegular-before.movedRegular,4) do
				cargo(tier,regularDestination,false,(i-1)*.19)
			end
			for i=1,math.min(data.movedRare-before.movedRare,3) do
				cargo(tier,wasSorting and "Reserve" or "Sale",true,.12+(i-1)*.23)
			end
		end
	end
	for key, button in pairs(buyButtons) do
		button.Text = updated.owned[key] and "설치됨" or "설치"
	end
	power.Text = ({"균형","채굴 우선","제련 우선"})[updated.power+1]
	state = updated
	showStatus()
end

remote.OnClientEvent:Connect(function(action)
	view.Visible = action ~= "Close"
end)
for _, attr in {"MineWorks","MineFloor","PlotSlot"} do
	player:GetAttributeChangedSignal(attr):Connect(refresh)
end
refresh()

RunService.RenderStepped:Connect(function(dt)
	if not state then return end
	local now = os.clock()
	local tier = player:GetAttribute("MineFloor") or 1
	local floor = floors[tier]
	local data = state.floors[tier]
	if data.drill and data.chest < data.cap then
		floor.bit.CFrame = floor.origin * CFrame.Angles(0, now * 4, 0) + Vector3.new(0, math.sin(now * 9) * .28, 0)
	elseif floor.bit.CFrame ~= floor.origin then
		floor.bit.CFrame = floor.origin
	end
	local surface = state.floors[1]
	if personalBit and surface.drill and surface.chest < surface.cap then
		personalBit.CFrame = bitStart * CFrame.Angles(0,now*4,0) + Vector3.new(0,math.sin(now*9)*.22,0)
	elseif personalBit and personalBit.CFrame ~= bitStart then
		personalBit.CFrame = bitStart
	end
	local branch, gatePose
	for index = #activeCargo, 1, -1 do
		local ore = activeCargo[index]
		local distance = (now-ore.started)*(state.owned.Hoist and 16 or 11)
		if distance >= ore.path.total then
			ore.part:Destroy()
			table.remove(activeCargo,index)
		elseif distance >= 0 then
			for leg, length in ipairs(ore.path.lengths) do
				if distance < length then
					local ratio=distance/length
					local p=ore.path.positions
					ore.part.CFrame=CFrame.new(p[leg]:Lerp(p[leg+1],ratio))*CFrame.Angles(.18,now*3.3+index,.32)
					if leg == 3 or (leg == 2 and ratio > .72) then
						branch,gatePose=ore.destination,ore.path.steer
					end
					break
				end
				distance-=length
			end
		end
	end
	if state.owned.Sorter then gateArm.CFrame=gateArm.CFrame:Lerp(gatePose or restGate,1-math.exp(-dt*15)) end
	for destination in pairs(paths) do
		indicators[destination].Transparency=branch==destination and 0 or .58
	end
end)
