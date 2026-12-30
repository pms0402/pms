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
	panel.Objective.Visible = not expanded
	panel.ObjectiveDetail.Visible = not expanded
	panel.Status.Position = UDim2.fromOffset(13, expanded and panel:GetAttribute("ExpandedStatusY") or 103)
	panel.Size = UDim2.new(1,-24,0,expanded and panel:GetAttribute("ExpandedHeight") or 139)
	details.Text = expanded and "기록 접기" or "광산 기록"
end
details.Activated:Connect(function()
	expanded = not expanded
	arrange()
end)
arrange()

local function draw()
	local resets = player:GetAttribute("Rebirths") or 0
	local meters = player:GetAttribute("DigMeters") or 0
	panel.Title.Text = meters > 0 and ("지하 %d m"):format(meters) or "지상 작업장"
	if resets > 0 then panel.Title.Text ..= (" · 환생 %d회"):format(resets) end
	panel.Objective.Text = player:GetAttribute("MineObjective") or "광산 준비 중…"
	panel.ObjectiveDetail.Text = player:GetAttribute("MineObjectiveDetail") or ""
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
	panel.Expedition.Text = ("최심 %dm  ·  %s"):format(
		player:GetAttribute("DigRecord") or 0, player:GetAttribute("ExpeditionLine") or ""
	)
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
	"CoinsText", "Bag", "Capacity", "Level", "DigMeters", "DigRecord", "MineObjective", "MineObjectiveDetail", "Tuning", "Tokens", "AuraCost",
	"UpgradeLine", "OwnsSupporter", "OrderLine", "ExpeditionLine", "Status", "PlaytimeLine", "PlaytimeReward", "Rebirths", "StrengthLine", "HaulingLine", "AppraisalLine",
} do
	player:GetAttributeChangedSignal(attribute):Connect(draw)
end
draw()
