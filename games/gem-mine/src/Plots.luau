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

function Plots:release(player)
	local plot = self.byUser[player]
	if not plot then
		return
	end
	self:update(player, false)
	self.occupied[plot.index] = nil
	self.byUser[player] = nil
	plot.site:SetAttribute("OwnerUserId", 0)
	signFor(plot.site, "빈 작업장", "접속하면 배정됩니다")
end

return Plots
