local Money = require(script.Parent.Money)
local Rebirth = require(script.Parent.Rebirth)
local Works = script.Parent.MineWorks and require(script.Parent.MineWorks)
local Rules = {}

local upgradePrices = {40, 105, 240, 480}
local pickaxePower = {1, 3, 6, 10, 15}
local MAX_BALANCE = 1000000000000
local MAX_COUNTER = 9007199254740990
local MAX_EQUIPMENT = 1000
local equipmentPriceSteps = {150, 240, 350, 500, 700}

Rules.AURA_PRICE = 160
Rules.EXPEDITION_LEVEL = #upgradePrices + 1
Rules.exercises = {
	Treadmill = {name = "러닝머신", stat = "달리기", levelKey = "treadmillLevel", xpKey = "fitnessXp", goal = 28, price = 60},
	SquatRack = {name = "스쿼트 랙", stat = "운반", levelKey = "rackLevel", xpKey = "haulingXp", goal = 32, price = 75},
}

local function whole(value, minimum, maximum)
	if type(value) ~= "number" or value ~= value then
		return minimum
	end
	return math.floor(math.clamp(value, minimum, maximum))
end

local function unlockedTier(level)
	if level >= 4 then
		return 3
	elseif level >= 2 then
		return 2
	end
	return 1
end

function Rules.upgradePrice(level, config)
	if config and config.industry then
		return config.industry.upgrades[level]
	end
	return upgradePrices[level]
end

function Rules.trainingLevel(xp, base)
	return 1 + math.floor(math.sqrt(xp / base))
end

function Rules.equipmentXp(level)
	return 6 + level ^ 2
end

function Rules.equipmentPrice(profile, key)
	local exercise = Rules.exercises[key]
	local level = profile[exercise.levelKey]
	if level == 0 then
		return Money.read(exercise.price)
	elseif level < MAX_EQUIPMENT then
		local step = (level - 1) % #equipmentPriceSteps + 1
		local price = equipmentPriceSteps[step] * exercise.price / 60
		return Money.shift(price, math.floor((level - 1) / #equipmentPriceSteps))
	end
end

function Rules.buyEquipment(profile, key)
	local exercise = Rules.exercises[key]
	local price = Rules.equipmentPrice(profile, key)
	if not price then
		return exercise.name .. "의 최고 단계예요."
	end
	if Money.compare(profile.coins, price) < 0 then
		return ("%s까지 %s코인 더 필요해요."):format(exercise.name, Money.format(Money.subtract(price, profile.coins)))
	end
	profile.coins = Money.subtract(profile.coins, price)
	profile[exercise.levelKey] += 1
	local level = profile[exercise.levelKey]
	return ("%s Lv.%d · 운동 1회당 %d XP"):format(exercise.name, level, Rules.equipmentXp(level))
end

function Rules.train(profile, key)
	local exercise = Rules.exercises[key]
	local level = profile[exercise.levelKey]
	if level == 0 then
		return "R을 길게 눌러 운동기구부터 구입하세요."
	end
	local xp = Rules.equipmentXp(level)
	local oldLevel = Rules.trainingLevel(profile[exercise.xpKey], exercise.goal)
	profile[exercise.xpKey] = math.min(MAX_BALANCE, profile[exercise.xpKey] + xp)
	local newLevel = Rules.trainingLevel(profile[exercise.xpKey], exercise.goal)
	if newLevel > oldLevel then
		if key == "Treadmill" then
			return ("달리기 Lv.%d · 이동속도 %.1f"):format(newLevel, Rules.walkSpeed(profile))
		end
		return ("운반 Lv.%d · 가방 %d칸"):format(newLevel, Rules.capacity(profile))
	end
	return ("%s +%d XP · 다음 레벨까지 %d XP"):format(
		exercise.stat, xp, exercise.goal * newLevel ^ 2 - profile[exercise.xpKey]
	)
end

function Rules.walkSpeed(profile)
	local levels = Rules.trainingLevel(profile.fitnessXp, Rules.exercises.Treadmill.goal) - 1
	return 16 + 12 * levels / (levels + 12)
end

function Rules.capacity(profile)
	local hauling = Rules.trainingLevel(profile.haulingXp or 0, Rules.exercises.SquatRack.goal)
	return 9 + (profile.level - 1) * 5 + (hauling - 1) * 2
end

function Rules.miningPower(profile)
	return pickaxePower[profile.level] + Rules.trainingLevel(profile.strengthXp or 0, 24) - 1 + (profile.rebirths or 0)
end

function Rules.appraisedValue(profile, base)
	local appraisal = Rules.trainingLevel(profile.appraisalXp or 0, 6)
	return base + (appraisal - 1) * math.max(1, math.floor(base * 0.045))
end

function Rules.newProfile(saved)
	saved = type(saved) == "table" and saved or {}
	local profile = {
		coins = Money.read(saved.coins),
		level = whole(saved.level, 1, Rules.EXPEDITION_LEVEL),
		tokens = whole(saved.tokens, 0, MAX_BALANCE),
		earnedAura = saved.earnedAura == true,
		orderIndex = whole(saved.orderIndex, 1, MAX_COUNTER),
		orderTier = 1,
		orderCount = whole(saved.orderCount, 0, 50),
		deepestFloor = whole(saved.deepestFloor, 1, 3),
		deepestMeters = whole(saved.deepestMeters, 0, 150),
		rebirths = whole(saved.rebirths, 0, Rebirth.Max),
		expedition = whole(saved.expedition, 1, MAX_COUNTER),
		expeditionCount = whole(saved.expeditionCount, 0, 50),
		tuning = 0,
		strengthXp = whole(saved.strengthXp, 0, MAX_BALANCE),
		haulingXp = whole(saved.haulingXp, 0, MAX_BALANCE),
		fitnessXp = whole(saved.fitnessXp, 0, MAX_BALANCE),
		treadmillLevel = whole(saved.treadmillLevel, 0, MAX_EQUIPMENT),
		rackLevel = whole(saved.rackLevel, 0, MAX_EQUIPMENT),
		appraisalXp = whole(saved.appraisalXp, 0, MAX_BALANCE),
	}
	local oldDepth = profile.rebirths == 0 and profile.deepestMeters or 0
	profile.runDepth = whole(saved.runDepth == nil and oldDepth or saved.runDepth, 0, 150)
	profile.orderTier = whole(saved.orderTier, 1, unlockedTier(profile.level))
	profile.bag = whole(saved.bag, 0, Rules.capacity(profile))
	profile.value = profile.bag > 0 and Money.read(saved.value) or "0"
	profile.tuning = whole(saved.tuning, 0, profile.expedition - 1)
	if Works then
		profile.works = Works.load(saved.works, profile.bag, profile.value)
	end
	return profile
end

function Rules.order(config, profile)
	local goal = config.orderGoal + (profile.orderIndex - 2) % 3
	if profile.orderIndex == 1 then
		goal = config.firstOrderGoal or config.orderGoal - 2
	end
	return {
		tier = profile.orderTier,
		itemName = config.items[profile.orderTier].name,
		goal = goal,
		reward = config.tokenReward,
	}
end

local function modifierIndex(stage, variantCount)
	local shift = math.floor((stage - 1) / variantCount)
	return ((stage - 1) % variantCount + shift) % 3 + 1
end

function Rules.expedition(config, profile)
	local stage = profile.expedition
	local variants = config.expeditionItems
	local modifier = config.modifiers[modifierIndex(stage, #variants)]
	local value = config.items[3].value
	local goal = config.expeditionGoal + (stage - 1) % 3
	return {
		name = variants[(stage - 1) % #variants + 1],
		modifier = modifier,
		goal = goal,
		level = Rules.EXPEDITION_LEVEL,
		value = math.floor(value * modifier.valueScale * (1 + 0.23 * math.log(1 + profile.tuning))),
		power = math.floor((stage - 1) / 4),
		strength = modifier.strength and modifier.strength + (config.training and math.floor(math.sqrt(stage - 1) * 1.5) or 0),
		reward = config.tokenReward,
		bonus = math.floor(22 + 4 * math.log(stage + 1)),
	}
end

function Rules.playtimeReward(config, profile, milestone)
	local base = Rules.upgradePrice(profile.level, config)
	local power = 0
	if not base then
		local ore = Rules.expedition(config, profile)
		base = ore.value * 18
		power = ore.power
	end
	local amount = math.max(1, math.floor(base * milestone.percent / 100))
	return Money.shift(amount, power)
end

function Rules.station(config, profile, tier)
	if tier == 4 then
		return Rules.expedition(config, profile)
	end
	return config.items[tier]
end

function Rules.haulSize(config, tier, item)
	if item.modifier then
		return item.modifier.amount
	end
	return config.mode == "Factory" and tier + 2 or 1
end

function Rules.checkTarget(profile, tier, config, item)
	item = item or Rules.station(config, profile, tier)
	if profile.level < item.level then
		return ("장비 레벨 %d부터 이용할 수 있어요."):format(item.level)
	end
	local needed = Rules.haulSize(config, tier, item)
	if Rules.capacity(profile) - profile.bag < needed then
		return ("가방에 %d칸이 필요해요. 판매대로 가세요."):format(needed)
	end
	return nil
end

local function collect(config, profile, tier, item, amount, rare)
	amount = math.min(amount, Rules.capacity(profile) - profile.bag)
	local unitValue = config.training and Rules.appraisedValue(profile, item.value) or item.value
	local earned = Money.shift(amount * unitValue * (rare and 3 or 1), item.power or 0)
	profile.bag += amount
	profile.value = Money.add(profile.value, earned)
	if config.industry and Works then
		local unit = Money.shift(unitValue * (rare and 3 or 1), item.power or 0)
		Works.track(profile, tier, amount, unit, rare)
	end
	if config.training then
		if rare then
			profile.appraisalXp = math.min(MAX_BALANCE, profile.appraisalXp + tier)
		end
	end
	local message = ("%s%s ×%d  •  판매가 +%s 코인"):format(rare and "희귀 " or "", item.name, amount, Money.format(earned))

	if tier == 4 then
		profile.expeditionCount += 1
		if profile.expeditionCount >= item.goal then
			local completed = profile.expedition
			profile.expeditionCount = 0
			profile.expedition = math.min(MAX_COUNTER, completed + 1)
			profile.tokens = math.min(MAX_BALANCE, profile.tokens + item.reward)
			local bonus = Money.shift(item.bonus, item.power)
			profile.coins = Money.add(profile.coins, bonus)
			return ("탐험 %d 완료! +%d 토큰 · +%s 코인"):format(completed, item.reward, Money.format(bonus))
		end
	elseif tier == profile.orderTier then
		local order = Rules.order(config, profile)
		profile.orderCount += 1
		if profile.orderCount >= order.goal then
			profile.orderCount = 0
			profile.orderIndex = math.min(MAX_COUNTER, profile.orderIndex + 1)
			profile.orderTier = (profile.orderIndex - 1) % unlockedTier(profile.level) + 1
			profile.tokens = math.min(MAX_BALANCE, profile.tokens + order.reward)
			return ("작업 의뢰 완료! +%d 토큰 · 다음 %s"):format(order.reward, config.items[profile.orderTier].name)
		end
	end
	return message
end

function Rules.blockAmount(config, profile, block)
	if not block.ore then
		return 1
	end
	local original = Rules.haulSize(config, block.tier, Rules.station(config, profile, block.tier))
	local free = math.max(original, Rules.capacity(profile) - profile.bag)
	return math.min(free, original + (profile.rebirths or 0))
end

function Rules.harvestBlock(config, profile, block, scanned)
	if block.ore then
		local ore = Rules.station(config, profile, block.tier)
		return collect(config, profile, block.tier, ore, Rules.blockAmount(config, profile, block), block.rare or scanned)
	end
	local payout = Money.read(block.layer * 2 - 1)
	profile.bag += 1
	profile.value = Money.add(profile.value, payout)
	return ("%s +1 · 판매가 %s 코인"):format(block.name, Money.format(payout))
end

function Rules.sell(profile)
	if profile.bag == 0 then
		return "가방에 팔 물건이 없어요."
	end
	local earned = Rebirth.sales(profile, profile.value)
	profile.bag = 0
	profile.value = "0"
	if profile.works then
		table.clear(profile.works.lots)
	end
	profile.coins = Money.add(profile.coins, earned)
	return ("판매 완료  •  +%s 코인"):format(Money.format(earned))
end

function Rules.tuningPrice(rank)
	return Money.shift(110 + rank % 4 * 80, math.floor(rank / 4))
end

function Rules.upgrade(profile, name, config)
	local price = Rules.upgradePrice(profile.level, config)
	if price then
		local cost = Money.read(price)
		if Money.compare(profile.coins, cost) < 0 then
			return ("업그레이드에 코인 %s개가 더 필요해요."):format(Money.format(Money.subtract(cost, profile.coins)))
		end
		profile.coins = Money.subtract(profile.coins, cost)
		profile.level += 1
		if profile.level == Rules.EXPEDITION_LEVEL then
			return ("%s 레벨 %d! 무한 탐험이 열렸어요."):format(name, profile.level)
		end
		return ("%s 레벨 %d! 가방 크기도 늘었어요."):format(name, profile.level)
	end

	if profile.tuning >= profile.expedition - 1 then
		return "탐험 단계를 완료하면 다음 장비 튜닝이 열려요."
	end
	local cost = Rules.tuningPrice(profile.tuning)
	if Money.compare(profile.coins, cost) < 0 then
		return ("튜닝에 코인 %s개가 더 필요해요."):format(Money.format(Money.subtract(cost, profile.coins)))
	end
	profile.coins = Money.subtract(profile.coins, cost)
	profile.tuning += 1
	return ("튜닝 +%d! 탐험 판매가가 올랐어요."):format(profile.tuning)
end

function Rules.redeemAura(profile)
	if profile.earnedAura then
		return false, "이미 골드 오라를 갖고 있어요."
	end
	if profile.tokens < Rules.AURA_PRICE then
		return false, ("골드 오라까지 작업 토큰 %d개 남았어요."):format(Rules.AURA_PRICE - profile.tokens)
	end
	profile.tokens -= Rules.AURA_PRICE
	profile.earnedAura = true
	return true, "작업 토큰으로 골드 오라를 받았어요!"
end

function Rules.interact(config, profile, progress, tier, now, roll, rarityRoll)
	local item = Rules.station(config, profile, tier)
	local issue = Rules.checkTarget(profile, tier, config, item)
	if issue then
		return issue
	end
	local modifier = item.modifier
	local amount = Rules.haulSize(config, tier, item)
	if config.mode == "Mine" then
		local power = config.training and Rules.miningPower(profile) or profile.level
		local remaining = math.max(0, (progress.damage[tier] or item.strength) - power)
		progress.damage[tier] = remaining > 0 and remaining or nil
		if remaining > 0 then
			return ("%s 강도  %d / %d"):format(item.name, remaining, item.strength)
		end
		return collect(config, profile, tier, item, amount, rarityRoll < 0.14)
	end

	local pending = progress.pending
	if pending and pending.expires and now > pending.expires then
		progress.pending = nil
		pending = nil
	end
	if pending and pending.tier ~= tier then
		return ("먼저 %s에서 진행 중인 작업을 마치세요."):format(Rules.station(config, profile, pending.tier).name)
	end

	if config.mode == "Factory" then
		if not pending then
			local duration = modifier and modifier.duration or math.max(3.1, 5.5 + tier * 0.75 - (profile.level - 1) * 0.75)
			progress.pending = {tier = tier, ready = now + duration}
			return ("%s 생산 시작  •  %.1f초"):format(item.name, duration)
		end
		if now < pending.ready then
			return ("생산 중  •  %.1f초 남음"):format(pending.ready - now)
		end
		progress.pending = nil
		return collect(config, profile, tier, item, amount, rarityRoll < 0.12)
	end

	if not pending then
		local delay = 1.7 + roll * 1.3 - (profile.level - 1) * 0.14
		local ready = now + delay
		local window = modifier and modifier.window or 2.25
		progress.pending = {tier = tier, ready = ready, expires = ready + window}
		return "낚싯줄을 던졌어요. 입질이 오면 다시 누르세요."
	end
	if now < pending.ready then
		return "아직 조용해요. 입질을 기다리세요."
	end
	progress.pending = nil
	return collect(config, profile, tier, item, amount, rarityRoll < 0.2)
end

return Rules
