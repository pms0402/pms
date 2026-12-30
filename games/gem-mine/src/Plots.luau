local Layout = require(script.Parent.PlotLayout)
local Plots = {}
Plots.__index = Plots

local function fill(site, index)
	site.Name = "Plot" .. index
	site:SetAttribute("PlotSlot", index)
	site:SetAttribute("OwnerUserId", 0)
	site.PlotSocket:SetAttribute("PlotSlot", index)
	site.MineGate:SetAttribute("PlotSlot", index)
end

local function signFor(site, name, description)
	local face = site.OwnerPlate.Sign.SignPanel
	face.Station.Text = name
	face.Details.Text = description
end

function Plots.new(root, template)
	return setmetatable({root=root, template=template, byUser={}, occupied={}, rings={[1]=true}},Plots)
end

function Plots:plaza(ring)
	if self.rings[ring] then return end
	self.rings[ring]=true
	local center=Layout.center(ring)
	local plaza=self.root.CircularPlaza:Clone()
	plaza.Name="CircularPlaza"..ring
	plaza.CFrame=plaza.CFrame+Vector3.new(0,0,center-Layout.startZ)
	plaza.Parent=self.root
	local ornaments=self.root.RingArt:Clone()
	ornaments.Name="RingArt"..ring
	local offset=Vector3.new(0,0,center-Layout.startZ)
	for _, part in ipairs(ornaments:GetDescendants()) do
		if part:IsA("BasePart") then part.CFrame=part.CFrame+offset end
	end
	ornaments.Parent=self.root
	local causeway=self.root.QuarryCauseway:Clone()
	causeway.Name="OverflowCauseway"..ring
	causeway.Size=Vector3.new(8,.25,17)
	causeway.CFrame=CFrame.new(0,.13,center-Layout.spacing/2)
	causeway.Parent=self.root
end

function Plots:assign(player)
	local old=self.byUser[player]
	if old then return old.site end
	local index=1
	while self.occupied[index] do index+=1 end
	local ring,x,z,center=Layout.slot(index)
	self:plaza(ring)
	local site=self.root.Plots:FindFirstChild("Plot"..index)
	if not site then
		site=self.template:Clone()
		fill(site,index)
		local origin=Vector3.new(x,.19,z)
		local placement=CFrame.lookAt(origin,Vector3.new(0,.19,center))
		local templateOrigin=site.Pivot.CFrame:Inverse()
		for _, object in ipairs(site:GetDescendants()) do
			if object:IsA("BasePart") then
				object.CFrame=placement * templateOrigin * object.CFrame
				if object.Name=="RoofPanel" then object.Color=Color3.fromHex(Layout.roof(index)) end
			end
		end
		site.Parent=self.root.Plots
	end
	self.byUser[player]={index=index,site=site}
	self.occupied[index]=player
	site:SetAttribute("OwnerUserId",player.UserId)
	player:SetAttribute("PlotSlot",index)
	signFor(site,player.DisplayName .. "의 작업장",("구역 %d · 자리 %d"):format(ring,(index-1)%Layout.perRing+1))
	return site
end

function Plots:site(player)
	local plot=self.byUser[player]
	return plot and plot.site
end

function Plots:owns(player,index)
	return self.occupied[index]==player
end

function Plots:update(player,hasDrill)
	local site=self:site(player)
	if not site or site:GetAttribute("StarterDrill") == hasDrill then return end
	site:SetAttribute("StarterDrill",hasDrill)
	for _, part in site.DrillParts:GetChildren() do
		part.Transparency=hasDrill and 0 or 1
	end
end

function Plots:release(player)
	local plot=self.byUser[player]
	if not plot then return end
	self:update(player,false)
	self.occupied[plot.index]=nil
	self.byUser[player]=nil
	plot.site:SetAttribute("OwnerUserId",0)
	signFor(plot.site,"빈 작업장","접속하면 배정됩니다")
end

return Plots
