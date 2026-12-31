local Replicated = game:GetService("ReplicatedStorage")
local remote = Replicated:WaitForChild("GemMineRebirth")
local screen = script.Parent

local parchment = Color3.fromRGB(247, 230, 202)
local muted = Color3.fromRGB(201, 187, 165)
local bronze = Color3.fromRGB(240, 187, 115)
local slate = Color3.fromRGB(40, 34, 33)

local function create(class, name, parent, properties)
	local object=Instance.new(class)
	object.Name=name
	for key,value in pairs(properties) do object[key]=value end
	object.Parent=parent
	return object
end
local function corner(instance,radius)
	create("UICorner","Corners",instance,{CornerRadius=UDim.new(0,radius)})
end

local panel=create("Frame","RebirthPanel",screen,{
	AnchorPoint=Vector2.new(.5,.5),Position=UDim2.fromScale(.5,.5),
	Size=UDim2.new(1,-24,0,339),Visible=false,BackgroundColor3=slate,BorderSizePixel=0,ZIndex=20,
})
create("UISizeConstraint","Width",panel,{MaxSize=Vector2.new(450,339)})
corner(panel,14)
create("UIStroke","Border",panel,{Color=bronze,Transparency=.55,Thickness=1.3})

local function label(name, y, height, content, size, color)
	return create("TextLabel",name,panel,{
		Size=UDim2.new(1,-28,0,height),Position=UDim2.fromOffset(14,y),
		Text=content,TextSize=size,TextColor3=color,TextXAlignment=Enum.TextXAlignment.Left,
		TextWrapped=true,Font=Enum.Font.GothamMedium,BackgroundTransparency=1,ZIndex=21,
	})
end
local function button(name, pos, size, content, color)
	local item=create("TextButton",name,panel,{
		Size=size,Position=pos,Text=content,TextSize=13,TextColor3=parchment,
		Font=Enum.Font.GothamBold,BackgroundColor3=color,BorderSizePixel=0,ZIndex=21,
	})
	corner(item,7)
	return item
end

local title=label("Title",11,32,"감독관 도윤 · 환생",20,bronze)
local requirements=label("Requirements",49,34,"",13,muted)
local power=label("Power",92,20,"",14,parchment)
local sale=label("Sale",118,20,"",14,parchment)
local ore=label("Ore",144,20,"",14,parchment)
label("BeaconPerk",171,33,"첫 환생 보상 · 광맥 복귀 비콘(G)으로 왕복 줄이기",13,bronze)
label("Reset",205,48,"코인·곡괭이·가방은 초기화돼요. 설비·훈련·토큰·탐험 기록은 남아요.",12,muted)
local prompt=label("Status",253,30,"",12,bronze)
local cancel=button("Dismiss",UDim2.new(1,-183,1,-44),UDim2.fromOffset(69,34),"닫기",Color3.fromRGB(81,69,62))
local confirm=button("Confirm",UDim2.new(1,-108,1,-44),UDim2.fromOffset(95,34),"환생",Color3.fromRGB(125,84,55))

local status
local armed=false
cancel.Activated:Connect(function()
	panel.Visible=false
	armed=false
end)
local function draw()
	title.Text=("환생 %d회 · 감독관 도윤"):format(status.count)
	requirements.Text=("곡괭이 Lv.5 · 이번 깊이 %d/150m · %s코인"):format(status.depth,status.cost)
	power.Text=("추가 채굴력  +%d  →  +%d"):format(status.current.power,status.next.power)
	sale.Text=("광물 판매 배율  %.2f배  →  %.2f배"):format(status.current.salePercent/100,status.next.salePercent/100)
	ore.Text=("광물 블록 보너스  +%d개  →  +%d개"):format(status.current.ore,status.next.ore)
	prompt.Text=armed and "코인과 현재 곡괭이를 초기화할까요?" or status.reason
	confirm.Text=armed and "환생 확인" or "환생"
	confirm.Active=status.allowed
	confirm.AutoButtonColor=status.allowed
	confirm.BackgroundColor3=status.allowed and Color3.fromRGB(141,93,61) or Color3.fromRGB(77,65,59)
end
confirm.Activated:Connect(function()
	if not status or not status.allowed then return end
	if not armed then
		armed=true
		draw()
		return
	end
	armed=false
	confirm.Active=false
	confirm.Text="처리 중…"
	remote:FireServer("Confirm")
end)
remote.OnClientEvent:Connect(function(action,payload)
	armed=false
	if action=="Open" then
		status=payload
		draw()
		panel.Visible=true
	else
		panel.Visible=false
	end
end)
