local Layout = require(script.Parent.PlotLayout)
local Plots = {}
Plots.__index = Plots

local function signFor(site, name, description)
	local face = site.OwnerPlate.Sign.SignPanel
	face.Station.Text = name
	face.Details.Text = description
end

function Plots.new(root)
	local sites = {}
	for index = 1, Layout.capacity do
		sites[index] = assert(root.Plots:FindFirstChild("Plot" .. index), "Missing personal workshop " .. index)
	end
	return setmetatable({sites = sites, byUser = {}, occupied = {}}, Plots)
end

function Plots:assign(player)
	local old = self.byUser[player]
	if old then
		return old.site
	end
	for index, site in ipairs(self.sites) do
		if not self.occupied[index] then
			self.byUser[player] = {index = index, site = site}
			self.occupied[index] = player
			site:SetAttribute("OwnerUserId", player.UserId)
			player:SetAttribute("PlotSlot", index)
			signFor(site, player.DisplayName .. "의 작업장", ("자리 %d/%d"):format(index, Layout.capacity))
			return site
		end
	end
	return nil
end

function Plots:site(player)
	local plot = self.byUser[player]
	return plot and plot.site
end

function Plots:owns(player, index)
	return self.occupied[index] == player
end

function Plots:update(player, hasDrill)
	local site = self:site(player)
	if not site or site:GetAttribute("StarterDrill") == hasDrill then
		return
	end
	site:SetAttribute("StarterDrill", hasDrill)
	for _, part in site.DrillParts:GetChildren() do
		part.Transparency = hasDrill and 0 or 1
	end
end

function Plots:updateStock(player, floor)
	local site = self:site(player)
	if not site then return end
	local display = site.StockMeter.Stock
	local ratio = floor and floor.drill and floor.chest / floor.cap or 0
	display.Count.Text = floor and floor.drill and ("%d / %d"):format(floor.chest,floor.cap) or "드릴 상자"
	display.Fill.Size = UDim2.fromScale(ratio,1)
	display.Fill.BackgroundColor3 = Color3.fromHex(ratio >= 1 and "9C5A31" or "3A8166")
end

function Plots:updateEquipment(player, key, level, xp, price)
	local site = self:site(player)
	if not site then return end
	local machine = site[key]
	if machine:GetAttribute("EquipmentLevel") == level then return end
	machine:SetAttribute("EquipmentLevel", level)
	for _, piece in machine.Equipment:GetChildren() do
		piece.Transparency = level >= (piece:GetAttribute("MinEquipmentLevel") or 1) and 0 or 1
	end
	local lightColors = {"9ABF9C", "79D5C7", "7AC6F1", "C1A4F1", "F6C777"}
	machine.Equipment.LevelLight.Color = Color3.fromHex(lightColors[math.clamp(level, 1, #lightColors)])
	machine.Stand.Interact.Enabled = level > 0
	local terminal = machine.Terminal
	local benefit = key == "Treadmill" and "이동속도 훈련" or "가방 용량 훈련"
	terminal.Sign.SignPanel.Details.Text = level > 0 and ("Lv.%d · 회당 %d XP"):format(level, xp) or benefit
	terminal.Interact.Enabled = price ~= nil
	if price then
		terminal.Interact.ActionText = ("%s · %s코인"):format(level > 0 and "강화" or "구입", price)
	end
end

function Plots:release(player)
	local plot = self.byUser[player]
	if not plot then
		return
	end
	self:update(player, false)
	self:updateStock(player)
	self:updateEquipment(player, "Treadmill", 0, 0, "60")
	self:updateEquipment(player, "SquatRack", 0, 0, "75")
	self.occupied[plot.index] = nil
	self.byUser[player] = nil
	plot.site:SetAttribute("OwnerUserId", 0)
	signFor(plot.site, "빈 작업장", "접속하면 배정됩니다")
end

return Plots
