local player = game:GetService("Players").LocalPlayer
local panel = script.Parent.Panel
local playtime = panel:FindFirstChild("Playtime")
local strength = panel:FindFirstChild("Strength")
local rankToggle = script.Parent:FindFirstChild("RankToggle")
if rankToggle then
	local rank = script.Parent.RankBoard
	local snapshot = game:GetService("ReplicatedStorage"):WaitForChild("GemMineRank")
	local function drawRank()
		rank.Entries.Text = snapshot.Value
	end
	rankToggle.Activated:Connect(function()
		rank.Visible = not rank.Visible
	end)
	snapshot:GetPropertyChangedSignal("Value"):Connect(drawRank)
	drawRank()
end

local details = panel.DetailsToggle
local expanded = false
local function arrange()
	for _, name in {"Upgrade","Order","Expedition","Playtime","PlaytimeReward","Strength","Hauling","Appraisal"} do
		local item = panel:FindFirstChild(name)
		if item then item.Visible = expanded end
	end
	panel.Status.Position = UDim2.fromOffset(13, expanded and panel:GetAttribute("ExpandedStatusY") or 65)
	panel.Size = UDim2.new(1,-24,0,expanded and panel:GetAttribute("ExpandedHeight") or 112)
	details.Text = expanded and "기록 접기" or "광산 기록"
end
details.Activated:Connect(function()
	expanded = not expanded
	arrange()
end)
arrange()

local function draw()
	local resets = player:GetAttribute("Rebirths") or 0
	panel.Title.Text = resets > 0 and ("보석 광산 · 환생 %d회"):format(resets) or "보석 광산"
	local coins = player:GetAttribute("CoinsText") or "0"
	local bag = player:GetAttribute("Bag") or 0
	local capacity = player:GetAttribute("Capacity") or 9
	local level = player:GetAttribute("Level") or 1
	local tuning = player:GetAttribute("Tuning") or 0
	local tokens = player:GetAttribute("Tokens") or 0
	local cost = player:GetAttribute("AuraCost") or 160
	local rank = tuning > 0 and ("%d+%d"):format(level, tuning) or tostring(level)

	panel.Stats.Text = ("코인 %s  ·  가방 %d/%d  ·  장비 %s"):format(coins, bag, capacity, rank)
	local wallet = ("토큰 %d/%d"):format(tokens, cost)
	if player:GetAttribute("OwnsSupporter") then
		wallet = ("토큰 %d  ·  골드 오라 보유"):format(tokens)
	end
	panel.Upgrade.Text = wallet .. "  ·  " .. (player:GetAttribute("UpgradeLine") or "")
	panel.Order.Text = player:GetAttribute("OrderLine") or ""
	panel.Expedition.Text = player:GetAttribute("ExpeditionLine") or ""
	panel.Status.Text = player:GetAttribute("Status") or "불러오는 중…"
	if strength then
		strength.Text = player:GetAttribute("StrengthLine") or ""
		panel.Hauling.Text = player:GetAttribute("HaulingLine") or ""
		panel.Appraisal.Text = player:GetAttribute("AppraisalLine") or ""
	end
	if playtime then
		playtime.Text = player:GetAttribute("PlaytimeLine") or ""
		panel.PlaytimeReward.Text = player:GetAttribute("PlaytimeReward") or ""
	end
end

for _, attribute in {
	"CoinsText", "Bag", "Capacity", "Level", "Tuning", "Tokens", "AuraCost",
	"UpgradeLine", "OwnsSupporter", "OrderLine", "ExpeditionLine", "Status", "PlaytimeLine", "PlaytimeReward", "Rebirths", "StrengthLine", "HaulingLine", "AppraisalLine",
} do
	player:GetAttributeChangedSignal(attribute):Connect(draw)
end
draw()
