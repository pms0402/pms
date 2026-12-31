local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local MarketplaceService = game:GetService("MarketplaceService")
local RunService = game:GetService("RunService")
local HttpService = game:GetService("HttpService")

local Rules = require(script.Parent.Rules)
local Money = require(script.Parent.Money)
local Dig = require(script.Parent.DigLayout)
local DigTerrain = require(script.Parent.DigTerrain)
local Rebirth = require(script.Parent.Rebirth)
local Plots = require(script.Parent.Plots)
local Guide = require(script.Parent.MineGuide)
local Works = script.Parent.MineWorks and require(script.Parent.MineWorks)
local Config = require(script.Parent.Config)
local world = workspace:WaitForChild("GrindWorld")
local entries = {}
local random = Random.new()
local passId = workspace:GetAttribute("SupporterPassId") or 0
local saveStore
if not RunService:IsStudio() then
	saveStore = DataStoreService:GetDataStore("Grind_" .. Config.id .. "_v1")
end
local rankBoard, rankStore
if Config.rankBoard then
	rankBoard = game:GetService("ReplicatedStorage"):WaitForChild("GemMineRank")
	if saveStore then
		rankStore = DataStoreService:GetOrderedDataStore("GemMine_Expedition_Rank_v1")
	end
end
local workshopRemote, industry
local digRemote = game:GetService("ReplicatedStorage"):WaitForChild("GemMineDig")
local rebirthRemote = game:GetService("ReplicatedStorage"):WaitForChild("GemMineRebirth")
local commons = world:WaitForChild("MiningCommons")
local plots = Plots.new(commons)
local warden = world:WaitForChild("TownNPCs"):WaitForChild("DepthWarden"):WaitForChild("Torso")
local terrain = DigTerrain.new(world:WaitForChild("Excavation"):WaitForChild("Blocks"), 7)
local idleMineSince
if Config.industry then
	workshopRemote = game:GetService("ReplicatedStorage"):WaitForChild("GemMineWorkshop")
	industry = world:WaitForChild("MineIndustry")
end
local rankNames = {}

local function updateRankBoard()
	local rows = {}
	if rankStore then
		local ok, page = pcall(function()
			return rankStore:GetSortedAsync(false, 10):GetCurrentPage()
		end)
		if ok then
			table.insert(rows, "전체 서버 · 완료한 탐험 단계")
			for index, record in page do
				local userId = tonumber(record.key)
				if userId and not rankNames[userId] then
					local named, result = pcall(function()
						return Players:GetNameFromUserIdAsync(userId)
					end)
					if named then
						rankNames[userId] = result
					end
				end
				local name = userId and rankNames[userId] or "광부"
				table.insert(rows, ("%d.  %s  ·  %d단계"):format(index, name, record.value))
			end
			if #rows == 1 then
				table.insert(rows, "등록된 기록이 없어요.")
			end
			rankBoard.Value = table.concat(rows, "\n")
			return
		end
	end

	local localPlayers = {}
	for player, entry in entries do
		if entry.profile and not entry.closing then
			table.insert(localPlayers, {name = player.Name, stage = entry.profile.expedition - 1, userId = player.UserId})
		end
	end
	table.sort(localPlayers, function(a, b)
		if a.stage ~= b.stage then
			return a.stage > b.stage
		end
		return a.userId < b.userId
	end)
	table.insert(rows, "현재 서버 · 완료한 탐험 단계")
	for index = 1, math.min(10, #localPlayers) do
		local row = localPlayers[index]
		table.insert(rows, ("%d.  %s  ·  %d단계"):format(index, row.name, row.stage))
	end
	if #rows == 1 then
		table.insert(rows, "기록이 없어요.")
	end
	rankBoard.Value = table.concat(rows, "\n")
end

local function publishRank(player, entry, score)
	if not rankStore or score <= (entry.rankSynced or 0) then
		return
	end
	local ok = pcall(function()
		rankStore:UpdateAsync(tostring(player.UserId), function(old)
			return math.max(old or 0, score)
		end)
	end)
	if ok then
		entry.rankSynced = score
	end
end

local function message(player, text)
	player:SetAttribute("Status", text)
end

local function syncIndustry(player, profile)
	if not Config.industry then
		return
	end
	local state = Works.snapshot(profile, Config)
	state.coins = Money.format(profile.coins)
	state.saleValue = Rebirth.sales(profile, profile.value)
	state.level = profile.level
	player:SetAttribute("MineWorks", HttpService:JSONEncode(state))
	plots:updateStock(player, state.floors[1])
	local objective, detail = Guide.next(Config, profile, state)
	player:SetAttribute("MineObjective", objective)
	player:SetAttribute("MineObjectiveDetail", detail)
end

local function updateHud(player, profile)
	player:SetAttribute("CoinsText", Money.format(profile.coins))
	player:SetAttribute("Bag", profile.bag)
	player:SetAttribute("DigRecord", profile.deepestMeters)
	player:SetAttribute("Rebirths", profile.rebirths)
	player:SetAttribute("Capacity", Rules.capacity(profile))
	player:SetAttribute("Level", profile.level)
	player:SetAttribute("Tuning", profile.tuning)
	player:SetAttribute("Tokens", profile.tokens)
	player:SetAttribute("AuraCost", Rules.AURA_PRICE)
	if Config.training then
		local speed = Rules.walkSpeed(profile)
		local character = player.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		if humanoid then humanoid.WalkSpeed = speed end
		for key, exercise in Rules.exercises do
			local level = profile[exercise.levelKey]
			local xp = profile[exercise.xpKey]
			local stat = Rules.trainingLevel(xp, exercise.goal)
			local benefit = key == "Treadmill" and ("이속 %.1f"):format(speed) or ("가방 +%d칸"):format((stat-1)*2)
			player:SetAttribute(key == "Treadmill" and "FitnessLine" or "HaulingLine", ("%s Lv.%d · %s · %d/%d XP"):format(
				exercise.stat, stat, benefit, xp, exercise.goal * stat ^ 2
			))
			local price = Rules.equipmentPrice(profile, key)
			plots:updateEquipment(player, key, level, Rules.equipmentXp(level), price and Money.format(price))
		end
		player:SetAttribute("StrengthLine", ("곡괭이 타격 %d · 비취 개당 %d코인"):format(
			Rules.miningPower(profile), Rules.appraisedValue(profile, Config.items[1].value)
		))
	end

	local price = Rules.upgradePrice(profile.level, Config)
	local costText
	if price then
		costText = ("업그레이드 %d 코인"):format(price)
	elseif profile.tuning < profile.expedition - 1 then
		costText = ("튜닝 %s 코인"):format(Money.format(Rules.tuningPrice(profile.tuning)))
	else
		costText = "탐험 완료 시 튜닝"
	end
	player:SetAttribute("UpgradeLine", costText)

	local order = Rules.order(Config, profile)
	player:SetAttribute("OrderLine", ("의뢰  %s  %d/%d  ·  %d 토큰"):format(order.itemName, profile.orderCount, order.goal, order.reward))
	local expeditionText = "장비 Lv.5에서 무한 탐험 해금"
	if profile.level >= Rules.EXPEDITION_LEVEL then
		local expedition = Rules.expedition(Config, profile)
		expeditionText = ("탐험 %d  %s · %s  %d/%d"):format(profile.expedition, expedition.name, expedition.modifier.name, profile.expeditionCount, expedition.goal)
	end
	player:SetAttribute("ExpeditionLine", expeditionText)
	syncIndustry(player, profile)
	plots:update(player, profile.works.floors[1].drill)
end

local function clockText(seconds)
	local minutes = math.floor(seconds / 60)
	if minutes >= 60 then
		return ("%d:%02d:%02d"):format(math.floor(minutes / 60), minutes % 60, seconds % 60)
	end
	return ("%02d:%02d"):format(minutes, seconds % 60)
end

local function updatePlaytime(player, entry, now, render)
	if not Config.playtime or not entry.profile then
		return
	end
	local profile = entry.profile
	local elapsed = math.max(0, math.floor(now - entry.joinedAt))
	local milestone = Config.playtime[entry.nextPlaytime]
	local awarded = "0"
	local lastMilestone
	while milestone and elapsed >= milestone.minutes * 60 do
		local grant = Rules.playtimeReward(Config, profile, milestone)
		local newBalance = Money.add(profile.coins, grant)
		awarded = Money.add(awarded, Money.subtract(newBalance, profile.coins))
		profile.coins = newBalance
		entry.nextPlaytime += 1
		lastMilestone = milestone
		milestone = Config.playtime[entry.nextPlaytime]
	end

	if not render then
		return
	end
	if lastMilestone then
		player:SetAttribute("CoinsText", Money.format(profile.coins))
		player:SetAttribute("PlaytimeReward", ("접속 보상 지급  ·  +%s 코인"):format(Money.format(awarded)))
	end
	if milestone then
		local nextReward = Rules.playtimeReward(Config, profile, milestone)
		player:SetAttribute("PlaytimeLine", ("접속 %s / %s  ·  +%s 코인"):format(
			clockText(elapsed), clockText(milestone.minutes * 60), Money.format(nextReward)
		))
	else
		player:SetAttribute("PlaytimeLine", ("접속 %s  ·  이번 접속 보상 완료"):format(clockText(elapsed)))
	end
end

local function addAura(character)
	local oldAura = character:FindFirstChild("SupporterAura")
	if oldAura then
		return
	end
	local aura = Instance.new("Highlight")
	aura.Name = "SupporterAura"
	aura.FillColor = Color3.fromRGB(255, 190, 67)
	aura.FillTransparency = 0.84
	aura.OutlineColor = Color3.fromRGB(255, 231, 158)
	aura.OutlineTransparency = 0
	aura.DepthMode = Enum.HighlightDepthMode.Occluded
	aura.Parent = character
end

local function setSupporter(player)
	player:SetAttribute("OwnsSupporter", true)
	if player.Character then
		addAura(player.Character)
	end
end

local function refreshPassOwnership(player, entry)
	if passId <= 0 or entry.passChecking or entry.passChecked then
		return
	end
	entry.passChecking = true
	local ok, owned = pcall(function()
		return MarketplaceService:UserOwnsGamePassAsync(player.UserId, passId)
	end)
	entry.passChecking = false
	if entries[player] == entry and not entry.closing and ok then
		entry.passChecked = true
		if owned then
			setSupporter(player)
		end
	end
end

local function addPlayer(player)
	if entries[player] then
		return
	end
	if not plots:assign(player) then
		player:Kick("이 서버의 작업장이 모두 찼어요. 빈 서버에 접속해 주세요.")
		return
	end
	local entry = {
		joinedAt = Config.playtime and workspace:GetServerTimeNow(),
		nextPlaytime = 1,
		loading = saveStore ~= nil,
		token = HttpService:GenerateGUID(false),
		key = "player_" .. player.UserId,
		lastAction = 0,
	}
	entries[player] = entry
	message(player, "불러오는 중…")
	if saveStore then
		for attempt = 1, 4 do
			if player.Parent ~= Players or entry.closing then
				break
			end
			local ok, record = pcall(function()
				return saveStore:UpdateAsync(entry.key, function(old)
					local active = type(old) == "table" and old or {}
					local lock = active.lock
					local leaseExpired = type(lock) ~= "table" or type(lock.untilTime) ~= "number" or lock.untilTime <= os.time()
					if not leaseExpired and lock.token ~= entry.token then
						return nil
					end
					local profile = Rules.newProfile(active)
					profile.lock = {token = entry.token, untilTime = os.time() + 180}
					return profile
				end)
			end)
			if ok and record then
				entry.profile = Rules.newProfile(record)
				break
			end
			if attempt < 4 then
				task.wait(2)
			end
		end
	else
		entry.profile = Rules.newProfile()
	end
	entry.loading = false
	if player.Parent ~= Players or entry.closing then
		return
	end
	if not entry.profile then
		player:Kick("저장 데이터를 불러오지 못했어요. 잠시 뒤 다시 접속해 주세요.")
		return
	end
	local offline
	if Config.industry then
		offline = Works.advance(entry.profile, Config, os.time(), true)
		player:SetAttribute("MineFloor", 1)
		player:SetAttribute("DigMeters", 0)
		player:SetAttribute("SurveyKey", "")
	end
	updateHud(player, entry.profile)
	if Config.playtime then
		updatePlaytime(player, entry, workspace:GetServerTimeNow(), true)
	end
	if offline and offline.raw + offline.parts + offline.coins > 0 then
		message(player, ("오프라인 생산 · 광석 %d개 · 부품 %d개 · +%s 코인"):format(
			offline.raw, offline.parts, Money.format(Money.read(offline.coins))
		))
	else
		message(player, Config.instruction)
	end
	local function enterPlot(character)
		task.spawn(function()
			local root = character:FindFirstChild("HumanoidRootPart") or character:WaitForChild("HumanoidRootPart", 8)
			local deadline = os.clock() + 8
			while not character.Parent and player.Character == character and os.clock() < deadline do
				task.wait()
			end
			local site = plots:site(player)
			if not root or not character.Parent or not site or entries[player] ~= entry or entry.closing or player.Character ~= character then
				return
			end
			character:PivotTo(site.Arrival.CFrame + Vector3.new(0, 3, 0))
			local humanoid = character:FindFirstChildOfClass("Humanoid")
			if humanoid then humanoid.WalkSpeed = Rules.walkSpeed(entry.profile) end
			entry.workout = nil
			player:SetAttribute("MineFloor", 1)
			player:SetAttribute("DigMeters", 0)
			player:SetAttribute("SurveyKey", "")
			entry.scanKey = nil
			if player:GetAttribute("OwnsSupporter") then
				addAura(character)
			end
		end)
	end
	player.CharacterAdded:Connect(enterPlot)
	if player.Character then
		enterPlot(player.Character)
	end
	if entry.profile.earnedAura then
		setSupporter(player)
	else
		refreshPassOwnership(player, entry)
	end
end

local function save(player, entry, release)
	if not saveStore or not entry.profile then
		return
	end
	entry.saving = true
	if Config.industry then
		Works.advance(entry.profile, Config, os.time(), false)
	end
	local snapshot = Rules.newProfile(entry.profile)
	for attempt = 1, release and 3 or 1 do
		local ok, result = pcall(function()
			return saveStore:UpdateAsync(entry.key, function(old)
				if type(old) ~= "table" or type(old.lock) ~= "table" or old.lock.token ~= entry.token then
					return nil
				end
				local nextRecord = table.clone(snapshot)
				if not release then
					nextRecord.lock = {token = entry.token, untilTime = os.time() + 180}
				end
				return nextRecord
			end)
		end)
		if ok then
			if result then
				publishRank(player, entry, snapshot.expedition - 1)
			elseif not release and player.Parent == Players then
				player:Kick("저장 세션이 만료됐어요. 다시 접속해 주세요.")
			end
			break
		end
		warn("Save failed for", player.UserId, result)
		if release and attempt < 3 then
			task.wait(1)
		end
	end
	entry.saving = false
end

local function removePlayer(player)
	local entry = entries[player]
	if not entry or entry.closing then
		return
	end
	if Config.playtime then
		updatePlaytime(player, entry, workspace:GetServerTimeNow(), false)
	end
	entry.closing = true
	plots:release(player)
	while entry.loading or entry.saving do
		task.wait()
	end
	save(player, entry, true)
	entries[player] = nil
end

local function activeCharacter(player)
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if root and humanoid and humanoid.Health > 0 then
		return character, root, humanoid
	end
end

local function beginWorkout(prompt, player)
	local entry = entries[player]
	local character, root, humanoid = activeCharacter(player)
	local key = prompt:GetAttribute("Exercise")
	local exercise = Rules.exercises[key]
	if not entry or not entry.profile or entry.closing or not root or not exercise
		or entry.profile[exercise.levelKey] == 0 or not plots:owns(player, prompt.Parent:GetAttribute("PlotSlot"))
		or (root.Position - prompt.Parent.Position).Magnitude > prompt.MaxActivationDistance + 1 then
		return
	end
	local now = workspace:GetServerTimeNow()
	if now < (entry.nextWorkout or 0) then return end
	entry.workout = {prompt = prompt, character = character, started = now}
	local height = math.max(3, humanoid.HipHeight + root.Size.Y * .5)
	character:PivotTo(prompt.Parent.CFrame + Vector3.new(0, height, 0))
end

local function cancelWorkout(prompt, player)
	local entry = entries[player]
	local workout = entry and entry.workout
	if workout and workout.prompt == prompt and workspace:GetServerTimeNow() - workout.started < prompt.HoldDuration - .1 then
		entry.workout = nil
	end
end

local function clearSurvey(player, entry)
	entry.scanKey = nil
	player:SetAttribute("SurveyKey", "")
end

local function recall(player, entry, character)
	local spawn = workspace:WaitForChild("StartSpawn")
	character:PivotTo(spawn.CFrame + Vector3.new(0, 3, 0))
	player:SetAttribute("MineFloor", 1)
	player:SetAttribute("DigMeters", 0)
	clearSurvey(player, entry)
	workshopRemote:FireClient(player, "Close")
	message(player, "지상 작업장에 돌아왔어요.")
end

local function sendHome(player, entry, character)
	local site = plots:site(player)
	if not site then return end
	character:PivotTo(site.Arrival.CFrame + Vector3.new(0, 3, 0))
	player:SetAttribute("MineFloor", 1)
	player:SetAttribute("DigMeters", 0)
	clearSurvey(player, entry)
	workshopRemote:FireClient(player,"Close")
	message(player,"내 작업장으로 돌아왔어요.")
end

local function confirmRebirth(player, command)
	if command ~= "Confirm" then return end
	local entry = entries[player]
	if not entry or not entry.profile or entry.closing then return end
	local character, root = activeCharacter(player)
	local now = workspace:GetServerTimeNow()
	if not root or (root.Position - warden.Position).Magnitude > 13 or not entry.rebirthWindow or now > entry.rebirthWindow then
		rebirthRemote:FireClient(player,"Close")
		return
	end
	entry.rebirthWindow = nil
	updatePlaytime(player,entry,now,true)
	Works.advance(entry.profile, Config, os.time(), false)
	local didRebirth, reason = Rebirth.apply(entry.profile)
	if didRebirth then
		entry.beacon = nil
		player:SetAttribute("HasBeacon", false)
		sendHome(player,entry,character)
		rebirthRemote:FireClient(player,"Close")
		task.spawn(function()
			while entry.saving and not entry.closing do task.wait() end
			if not entry.closing then save(player,entry,false) end
		end)
	else
		rebirthRemote:FireClient(player,"Open",Rebirth.status(entry.profile))
	end
	message(player,reason)
	updateHud(player,entry.profile)
end

local function insideMine(position)
	return Dig.inside(position.X, position.Z, 4)
		or (position.Y < -130 and position.X > 25 and position.X <= 84 and math.abs(position.Z - Dig.centerZ) < 19)
end

local function clearBeacon(player, entry)
	entry.beacon = nil
	player:SetAttribute("HasBeacon", false)
end

local function rememberBeacon(player, entry, character, root)
	if entry.profile.rebirths < 1 or root.Position.Y > -7 or not Dig.inside(root.Position.X, root.Position.Z) then
		return false
	end
	local floor = Dig.floorAtDepth(2.5 - root.Position.Y)
	if not Works.canEnter(entry.profile, Config, floor) then return false end
	local filter = RaycastParams.new()
	filter.FilterDescendantsInstances = {character}
	filter.FilterType = Enum.RaycastFilterType.Exclude
	filter.RespectCanCollide = true
	local heel = workspace:Raycast(root.Position, Vector3.new(0,-7,0), filter)
	if not heel or not terrain.byPart[heel.Instance] then
		return false
	end
	entry.beacon = {ground=heel.Instance, pose=root.CFrame, floor=floor}
	player:SetAttribute("HasBeacon", true)
	return true
end

local function returnToFace(player,entry,character,root)
	local beacon=entry.beacon
	if root.Position.Y < -4 or not beacon then
		message(player,"지상에서 복귀 비콘을 사용하세요.")
		return
	end
	if not terrain.byPart[beacon.ground] then
		clearBeacon(player,entry)
		message(player,"비콘을 둔 자리가 바뀌었어요. 안정된 땅에서 다시 남겨 주세요.")
		return
	end
	local allowed, failure=Works.canEnter(entry.profile,Config,beacon.floor)
	if not allowed then
		message(player,failure)
		return
	end
	character:PivotTo(beacon.pose)
	player:SetAttribute("MineFloor",beacon.floor)
	clearSurvey(player,entry)
	message(player,"비콘을 남겨둔 광맥으로 돌아왔어요.")
end

local function readDepth(player, entry, character, root)
	if not insideMine(root.Position) then
		return false
	end
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local footOffset = math.max(2.5, humanoid.HipHeight + root.Size.Y / 2)
	local depth = math.max(0, footOffset - root.Position.Y)
	local tier = Dig.floorAtDepth(depth)
	local profile = entry.profile
	if tier > 1 then
		local allowed, failure = Works.canEnter(profile, Config, tier)
		if not allowed then
			recall(player, entry, character)
			message(player, failure)
			return true
		end
	end
	local previous = player:GetAttribute("MineFloor") or 1
	if previous ~= tier then
		clearSurvey(player, entry)
		player:SetAttribute("MineFloor", tier)
	end
	local meters = Dig.meters(depth)
	profile.runDepth = math.max(profile.runDepth, meters)
	player:SetAttribute("DigMeters", meters)
	if meters > profile.deepestMeters then
		profile.deepestMeters = meters
		player:SetAttribute("DigRecord", meters)
	end
	if tier > profile.deepestFloor then
		profile.deepestFloor = tier
		message(player, ("%dm 도달! %d층 작업장과 승강기가 열렸어요."):format((tier - 1) * 50, tier))
	end
	return true
end

local function useDig(player, command, target, point)
	local entry = entries[player]
	if not entry or not entry.profile or entry.closing then
		return
	end
	local character, root = activeCharacter(player)
	if not root then return end
	local now = workspace:GetServerTimeNow()
	if command == "Recall" or command == "Home" or command == "Beacon" then
		if now - (entry.lastRecall or 0) >= 1.5 then
			entry.lastRecall = now
			if command == "Beacon" then
				returnToFace(player,entry,character,root)
				return
			end
			local marked=rememberBeacon(player,entry,character,root)
			if command == "Home" then
				sendHome(player,entry,character)
			else
				recall(player, entry, character)
			end
			if marked then
				message(player,"광맥에 비콘을 남겼어요. G로 이 위치로 돌아갈 수 있어요.")
			end
		end
		return
	end
	if command ~= "Hit" or typeof(target) ~= "Instance" or now - (entry.lastDig or 0) < .27 then
		return
	end
	local block = terrain.byPart[target]
	if not block or (target.Position - root.Position).Magnitude > 15.3 then
		return
	end
	local eye = character:FindFirstChild("Head") or root
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = {character}
	params.IgnoreWater = true
	local aim = target.Position
	if typeof(point) == "Vector3" then
		local offset = point - aim
		local edge = Dig.cell/2 + (block.ore and Dig.oreRelief or 0) + .11
		if math.abs(offset.X) <= edge and math.abs(offset.Y) <= edge and math.abs(offset.Z) <= edge then
			aim = point
		end
	end
	local direction = aim - eye.Position
	if direction.Magnitude < .03 then return end
	local ray = workspace:Raycast(eye.Position, direction + direction.Unit * .15, params)
	if not ray or terrain:surfaceBlock(ray.Instance) ~= target then
		return
	end
	entry.lastDig = now
	local profile = entry.profile
	local allowed, failure = Works.canEnter(profile, Config, block.layer)
	if not allowed then
		message(player, failure)
		return
	end
	if block.tier == 4 and profile.level < Rules.EXPEDITION_LEVEL then
		message(player, "이 단단한 심층 결정은 곡괭이 Lv.5로 깰 수 있어요.")
		return
	end
	local amount = Rules.blockAmount(Config, profile, block)
	local where = ray.Position or aim
	local hue = target:GetAttribute("OreTint") or target.Color
	local normal = ray.Normal or Vector3.yAxis
	local outcome = terrain:hit(target, Rules.miningPower(profile), profile.bag + amount <= Rules.capacity(profile))
	if outcome == "Hit" then
		digRemote:FireClient(player,"Strike",where,hue,block.ore,normal)
	elseif outcome == "Full" then
		message(player, "가방이 가득 찼어요. T로 지상 판매대에 돌아가세요.")
	elseif outcome == "Broken" then
		local marked = block.key == entry.scanKey and now < entry.scanUntil
		local name = block.ore and Rules.station(Config, profile, block.tier).name or block.name
		message(player, Rules.harvestBlock(Config, profile, block, marked))
		if marked then clearSurvey(player, entry) end
		updateHud(player, profile)
		digRemote:FireAllClients("Break",where,hue,block.ore,normal,block.rare or marked)
		digRemote:FireClient(player,"Loot",name,amount,block.ore,hue,block.rare or marked)
	end
end

local function useWorkshop(player, command, tier)
	if type(command) ~= "string" then
		return
	end
	local entry = entries[player]
	if not entry or not entry.profile or entry.closing then
		return
	end
	local _, root = activeCharacter(player)
	if not root then
		return
	end
	local now = workspace:GetServerTimeNow()
	if now - (entry.lastWorkCommand or 0) < 0.22 then
		return
	end
	entry.lastWorkCommand = now
	local profile = entry.profile
	Works.advance(profile, Config, os.time(), false)
	if command == "Scan" then
		local floor = player:GetAttribute("MineFloor") or 1
		if not profile.works.owned.Scanner then
			message(player, "작업대에서 광맥 스캐너를 먼저 만드세요.")
		elseif now < (entry.nextScan or 0) then
			message(player, ("스캐너 재충전까지 %d초"):format(math.ceil(entry.nextScan - now)))
		else
			local target = terrain:scan(root.Position, floor)
			if not target then
				message(player, "이 층에 드러난 광맥이 없어요. 통로를 더 파고 스캔하세요.")
			else
				entry.scanKey = target.key
				entry.scanUntil = now + 55
				entry.nextScan = now + 70
				player:SetAttribute("SurveyKey", entry.scanKey)
				message(player, ("%d층 신호 포착 · 빛나는 광맥을 캐면 희귀 광물이 나와요."):format(floor))
			end
		end
	elseif (root.Position - industry.Workshop.Position).Magnitude <= 14 then
		if command == "Smelt" or command == "CraftDrill" or command == "Route" then
			if type(tier) ~= "number" or tier % 1 ~= 0 or tier < 1 or tier > 3 then
				return
			end
			if command == "Smelt" then
				message(player, Works.smelt(profile, Config, tier))
			elseif command == "CraftDrill" then
				message(player, Works.craftDrill(profile, Config, tier))
			else
				message(player, Works.route(profile, Config, tier))
			end
		elseif command == "PowerMode" then
			message(player, Works.changePower(profile))
		else
			local blueprint = Config.industry.blueprints[command]
			if not blueprint or blueprint.floor then
				return
			end
			message(player, Works.buy(profile, Config, command))
		end
	else
		message(player, "1층 제련소의 작업대에서 설비를 조작하세요.")
	end
	updateHud(player, profile)
end

local function handle(prompt, player)
	local entry = entries[player]
	if not entry or not entry.profile or entry.closing then
		return
	end
	local character, root = activeCharacter(player)
	if not root then
		return
	end
	if (root.Position - prompt.Parent.Position).Magnitude > prompt.MaxActivationDistance + 3 then
		return
	end
	local now = workspace:GetServerTimeNow()
	if now - entry.lastAction < 0.28 then
		return
	end
	entry.lastAction = now
	updatePlaytime(player, entry, now, true)
	local action = prompt:GetAttribute("Action")
	local profile = entry.profile
	if Config.industry then
		Works.advance(profile, Config, os.time(), false)
	end
	if action == "Train" or action == "BuyExercise" then
		if not plots:owns(player, prompt.Parent:GetAttribute("PlotSlot")) then
			message(player, "B로 돌아가 내 작업장의 운동기구를 사용하세요.")
			return
		end
		local key = prompt:GetAttribute("Exercise")
		local exercise = Rules.exercises[key]
		if not exercise then return end
		if action == "BuyExercise" then
			entry.workout = nil
			message(player, Rules.buyEquipment(profile, key))
		else
			local workout = entry.workout
			entry.workout = nil
			if not workout or workout.prompt ~= prompt or workout.character ~= character then return end
			local elapsed = now - workout.started
			local offset = root.Position - prompt.Parent.Position
			if elapsed < prompt.HoldDuration - .1 or elapsed > prompt.HoldDuration + 1.5
				or Vector3.new(offset.X, 0, offset.Z).Magnitude > 2 or math.abs(offset.Y - 3) > 2 then
				return
			end
			entry.nextWorkout = now + .35
			message(player, Rules.train(profile, key))
		end
	elseif action == "PlotSocket" or action == "PlotMine" then
		if not plots:owns(player,prompt.Parent:GetAttribute("PlotSlot")) then
			message(player,"다른 광부의 작업장이에요. B로 내 작업장에 갈 수 있어요.")
			return
		end
		if action == "PlotSocket" then
			message(player,Works.socket(profile,Config,1,Rules.capacity(profile)))
		else
			character:PivotTo(CFrame.new(0,3,-22))
			message(player,"공용 갱도 입구에 도착했어요.")
		end
	elseif action == "PublicMine" then
		character:PivotTo(CFrame.new(0,3,-22))
		message(player,"공용 갱도 입구에 도착했어요.")
	elseif action == "Rebirth" then
		entry.rebirthWindow = now + 45
		rebirthRemote:FireClient(player,"Open",Rebirth.status(profile))
	elseif action == "Workshop" then
		syncIndustry(player, profile)
		workshopRemote:FireClient(player)
	elseif action == "Lift" then
		local tier = prompt:GetAttribute("Tier")
		local ok, failure = Works.canEnter(profile, Config, tier)
		if not ok then
			message(player, failure)
		elseif tier > profile.deepestFloor then
			message(player, ("땅을 파서 %dm에 도달하면 이 승강기가 열려요."):format((tier - 1) * 50))
		else
			local destination = industry:FindFirstChild("Floor" .. tier).Arrival
			character:PivotTo(CFrame.new(destination.Position + Vector3.new(0, 3, 0)))
			player:SetAttribute("MineFloor", tier)
			player:SetAttribute("DigMeters", (tier - 1) * 50)
			player:SetAttribute("SurveyKey", "")
			entry.scanKey = nil
			workshopRemote:FireClient(player, "Close")
			message(player, ("%d층 · %s"):format(tier, Config.industry.floors[tier].name))
		end
	elseif action == "Socket" then
		local tier = prompt:GetAttribute("Tier")
		local ok, failure = Works.canEnter(profile, Config, tier)
		if tier > profile.deepestFloor then
			message(player, "갱도에서 이 층에 먼저 도달하세요.")
			return
		end
		message(player, ok and Works.socket(profile, Config, tier, Rules.capacity(profile)) or failure)
	elseif action == "Sell" then
		message(player, Rules.sell(profile))
	elseif action == "Upgrade" then
		message(player, Rules.upgrade(profile, Config.gear, Config))
	elseif action == "EarnAura" then
		if player:GetAttribute("OwnsSupporter") then
			message(player, "이미 골드 오라를 갖고 있어요.")
		elseif entry.purchaseOpen then
			message(player, "로벅스 구매 창을 먼저 닫아 주세요.")
		else
			refreshPassOwnership(player, entry)
			if entries[player] ~= entry or entry.closing then
				return
			end
			if player:GetAttribute("OwnsSupporter") then
				message(player, "이미 골드 오라를 갖고 있어요.")
			elseif passId > 0 and (not entry.passChecked or entry.purchaseOpen) then
				message(player, "구매 내역을 확인하고 있어요. 잠시 뒤 다시 시도해 주세요.")
			else
				local earned, result = Rules.redeemAura(profile)
				if earned then
					setSupporter(player)
				end
				message(player, result)
			end
		end
	elseif action == "Supporter" and passId > 0 then
		if player:GetAttribute("OwnsSupporter") then
			message(player, "이미 골드 오라를 갖고 있어요.")
		elseif not entry.purchaseOpen then
			entry.purchaseOpen = true
			local ok = pcall(function()
				MarketplaceService:PromptGamePassPurchase(player, passId)
			end)
			if not ok then
				entry.purchaseOpen = false
				message(player, "구매 창을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.")
			end
		end
	end
	updateHud(player, profile)
	if Config.playtime then
		updatePlaytime(player, entry, workspace:GetServerTimeNow(), true)
	end
end

local function bindPrompt(instance)
	if instance:IsA("ProximityPrompt") then
		local prompt = instance
		if prompt:GetAttribute("Action") == "Train" then
			prompt.PromptButtonHoldBegan:Connect(function(player) beginWorkout(prompt, player) end)
			prompt.PromptButtonHoldEnded:Connect(function(player) cancelWorkout(prompt, player) end)
		end
		if prompt:GetAttribute("Action") == "Supporter" then
			prompt.Parent.Transparency = passId > 0 and 0 or 1
			prompt.Enabled = passId > 0
			prompt.Parent.Sign.Enabled = passId > 0
		end
		prompt.Triggered:Connect(function(player)
			handle(prompt, player)
		end)
	end
end

for _, instance in world:GetDescendants() do
	bindPrompt(instance)
end
rebirthRemote.OnServerEvent:Connect(confirmRebirth)

MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, purchasedId, wasPurchased)
	local entry = entries[player]
	if passId <= 0 or purchasedId ~= passId or not entry or entry.closing then
		return
	end
	entry.purchaseOpen = false
	if wasPurchased and player.Parent == Players then
		entry.passChecked = true
		setSupporter(player)
		message(player, "골드 오라를 받았어요!")
	end
end)

Players.PlayerAdded:Connect(addPlayer)
Players.PlayerRemoving:Connect(removePlayer)
for _, player in Players:GetPlayers() do
	task.spawn(addPlayer, player)
end

digRemote.OnServerEvent:Connect(useDig)
task.spawn(function()
	while true do
		task.wait(.65)
		local inMine = false
		for player, entry in entries do
			if entry.profile and not entry.closing then
				local character, root = activeCharacter(player)
				if root and readDepth(player, entry, character, root) then
					inMine = true
				end
			end
		end
		if inMine or terrain.broken < 25 then
			idleMineSince = nil
		elseif not idleMineSince then
			idleMineSince = os.time()
		elseif os.time() - idleMineSince >= 120 then
			terrain:reset(random:NextInteger(1, 100000))
			idleMineSince = nil
		end
	end
end)

if workshopRemote then
	workshopRemote.OnServerEvent:Connect(useWorkshop)
	task.spawn(function()
		while true do
			task.wait(1)
			local now = workspace:GetServerTimeNow()
			local stamp = os.time()
			for player, entry in entries do
				if entry.profile and not entry.closing then
					local totals = Works.advance(entry.profile, Config, stamp, false)
					if totals and totals.coins > 0 then
						player:SetAttribute("CoinsText", Money.format(entry.profile.coins))
					end
					if entry.beacon and not terrain.byPart[entry.beacon.ground] then
						clearBeacon(player,entry)
					end
					if entry.scanKey and now >= entry.scanUntil then
						entry.scanKey = nil
						player:SetAttribute("SurveyKey", "")
					end
					syncIndustry(player, entry.profile)
				end
			end
		end
	end)
end

if rankBoard then
	task.spawn(function()
		while true do
			updateRankBoard()
			task.wait(rankStore and 60 or 3)
		end
	end)
end

if Config.playtime then
	task.spawn(function()
		while true do
			task.wait(1)
			local now = workspace:GetServerTimeNow()
			for player, entry in entries do
				if not entry.closing then
					updatePlaytime(player, entry, now, true)
				end
			end
		end
	end)
end

if saveStore then
	task.spawn(function()
		while true do
			task.wait(45)
			for player, entry in entries do
				if entry.profile and not entry.closing and not entry.saving then
					task.spawn(save, player, entry, false)
				end
			end
		end
	end)
	game:BindToClose(function()
		for player, entry in entries do
			if not entry.closing then
				task.spawn(removePlayer, player)
			end
		end
		local deadline = os.clock() + 24
		while next(entries) and os.clock() < deadline do
			task.wait()
		end
	end)
end
