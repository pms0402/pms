local Money = require(script.Parent.Money)
local Rebirth = require(script.Parent.Rebirth)
local Works = {}
local MAX_COUNT = 1000000
local LOT_LIMIT = 128

local function count(value, maximum)
	if type(value) ~= "number" or value ~= value then
		return 0
	end
	return math.floor(math.clamp(value, 0, maximum or MAX_COUNT))
end

local function record(value)
	return type(value) == "table" and value or {}
end

local function times(value, amount)
	if amount == 0 then
		return "0"
	end
	if #value <= 8 then
		return Money.read(tonumber(value) * amount)
	end
	local total = "0"
	while amount > 0 do
		if amount % 2 == 1 then
			total = Money.add(total, value)
		end
		amount = math.floor(amount / 2)
		if amount > 0 then
			value = Money.add(value, value)
		end
	end
	return total
end

function Works.load(saved, bag, bagValue)
	saved = record(saved)
	local owned = {}
	for _, item in {"Cart", "Sorter", "Scanner", "Lantern", "Bin", "AutoForge", "Power", "Hoist"} do
		owned[item] = record(saved.owned)[item] == true
	end
	local state = {
		clock = count(saved.clock, 5000000000),
		owned = owned,
		floors = {},
		parts = {},
		lots = {},
		power = owned.Power and count(saved.power, 2) or 0,
	}
	for index = 1, 3 do
		local floor = record(record(saved.floors)[index])
		state.floors[index] = {
			drill = floor.drill == true,
			crafted = floor.drill ~= true and floor.crafted == true,
			regular = count(floor.regular),
			rare = count(floor.rare),
			feed = count(floor.feed),
			reserve = count(floor.reserve),
			progress = count(floor.progress, 500),
			haulProgress = count(floor.haulProgress, 60),
			serial = count(floor.serial, 11),
			movedRegular = count(floor.movedRegular, 9007199254740000),
			movedRare = count(floor.movedRare, 9007199254740000),
			route = owned.Sorter and floor.route == "Forge" and "Forge" or "Sell",
		}
		state.parts[index] = count(record(saved.parts)[index])
	end
	local job = record(saved.job)
	if job.tier and count(job.tier, 3) > 0 and count(job.left, 5000) > 0 then
		state.job = {tier = count(job.tier, 3), left = count(job.left, 5000), fraction = count(job.fraction, 3)}
	end
	local bagLeft, valueLeft = bag, bagValue
	for _, raw in ipairs(record(saved.lots)) do
		local lot = record(raw)
		local quantity, tier = count(lot.count, bagLeft), count(lot.tier, 4)
		local unit = Money.read(lot.unit)
		if quantity > 0 and tier > 0 then
			local value = times(unit, quantity)
			if Money.compare(valueLeft, value) >= 0 then
				table.insert(state.lots, {count = quantity, tier = tier, unit = unit, rare = lot.rare == true})
				bagLeft -= quantity
				valueLeft = Money.subtract(valueLeft, value)
			end
		end
		if bagLeft == 0 or #state.lots >= LOT_LIMIT then
			break
		end
	end
	return state
end

function Works.track(profile, tier, quantity, unit, rare)
	local lots = profile.works.lots
	local last = lots[#lots]
	if last and last.tier == tier and last.unit == unit and last.rare == rare then
		last.count += quantity
	elseif #lots < LOT_LIMIT then
		table.insert(lots, {tier = tier, count = quantity, unit = unit, rare = rare})
	end
end

function Works.canEnter(profile, config, tier)
	local floor = config.industry.floors[tier]
	if profile.level < floor.level then
		return false, ("곡괭이 Lv.%d에서 %d층이 열려요."):format(floor.level, tier)
	end
	if tier == 3 and not profile.works.owned.Lantern then
		return false, "3층 입구가 어두워요. 작업대에서 랜턴을 만들면 내려갈 수 있어요."
	end
	return true
end

function Works.chestCapacity(profile, config, tier)
	return config.industry.floors[tier].storage * (profile.works.owned.Bin and 3 or 1)
end

local function quantity(profile, tier)
	local floor = profile.works.floors[tier]
	local have = floor.feed + floor.reserve
	for _, lot in ipairs(profile.works.lots) do
		if lot.tier == tier then
			have += lot.count
		end
	end
	return have
end

local function consumeLots(profile, tier, remaining, rare)
	local lots = profile.works.lots
	local index = 1
	while index <= #lots and remaining > 0 do
		local lot = lots[index]
		if lot.tier == tier and lot.rare == rare then
			local take = math.min(remaining, lot.count)
			lot.count -= take
			profile.bag -= take
			profile.value = Money.subtract(profile.value, times(lot.unit, take))
			remaining -= take
			if lot.count == 0 then
				table.remove(lots, index)
				continue
			end
		end
		index += 1
	end
	return remaining
end

function Works.smelt(profile, config, tier)
	local state = profile.works
	local allowed, failure = Works.canEnter(profile, config, tier)
	if not allowed then
		return failure
	end
	local recipe = config.industry.floors[tier]
	if state.job then
		return ("제련 중 · %d초 남았어요."):format(state.job.left)
	end
	if state.parts[tier] > MAX_COUNT - recipe.output then
		return "부품 보관함이 가득 찼어요."
	end
	local available = quantity(profile, tier)
	if available < recipe.input then
		return ("%s %d/%d · %d개 더 필요해요."):format(config.items[tier].name, available, recipe.input, recipe.input - available)
	end

	local floor = state.floors[tier]
	local take = math.min(floor.feed, recipe.input)
	floor.feed -= take
	local remaining = consumeLots(profile, tier, recipe.input - take, false)
	take = math.min(floor.reserve, remaining)
	floor.reserve -= take
	consumeLots(profile, tier, remaining - take, true)
	state.job = {tier = tier, left = recipe.seconds}
	return ("%s 제련 시작 · %d초 후 %d개"):format(recipe.part, recipe.seconds, recipe.output)
end

local function owned(state, code)
	local tier = tonumber(code:match("^Drill(%d)$"))
	if tier then
		return state.floors[tier] and state.floors[tier].drill
	end
	return state.owned[code]
end
Works.owns = owned

local function spendMaterials(profile, config, parts, coinCost)
	local inventory = profile.works.parts
	for tier, required in ipairs(parts) do
		if inventory[tier] < required then
			return ("%s %d/%d · %d개 더 필요해요."):format(
				config.industry.floors[tier].part, inventory[tier], required, required - inventory[tier]
			)
		end
	end
	if coinCost and Money.compare(profile.coins, coinCost) < 0 then
		return ("코인 %s개가 더 필요해요."):format(Money.format(Money.subtract(coinCost, profile.coins)))
	end
	for tier, required in ipairs(parts) do
		inventory[tier] -= required
	end
	if coinCost then
		profile.coins = Money.subtract(profile.coins, coinCost)
	end
end

function Works.buy(profile, config, code)
	local blueprint = config.industry.blueprints[code]
	if not blueprint then
		return "작업대에서 설비를 골라 주세요."
	end
	if blueprint.floor then
		return "작업대의 드릴 제작 버튼을 사용하세요."
	end
	local state = profile.works
	if owned(state, code) then
		return "이미 설치한 설비예요."
	end
	if blueprint.requires and not owned(state, blueprint.requires) then
		return config.industry.blueprints[blueprint.requires].name .. "부터 설치하세요."
	end
	if blueprint.level and profile.level < blueprint.level then
		return ("곡괭이 Lv.%d부터 만들 수 있어요."):format(blueprint.level)
	end
	local failure = spendMaterials(profile, config, blueprint.parts, Money.read(blueprint.coins))
	if failure then return failure end
	state.owned[code] = true
	return blueprint.name .. " 설치! " .. blueprint.effect
end

function Works.craftDrill(profile, config, tier)
	local floor = profile.works.floors[tier]
	local blueprint = config.industry.blueprints["Drill" .. tier]
	if floor.drill then return "이미 설치한 드릴이에요." end
	if floor.crafted then return "이미 제작했어요. 드릴 받침대에서 설치하세요." end
	local allowed, failure = Works.canEnter(profile, config, tier)
	if not allowed then return failure end
	failure = spendMaterials(profile, config, blueprint.parts)
	if failure then return failure end
	floor.crafted = true
	local destination = tier == 1 and "내 작업장의 받침대" or ("%d층 받침대"):format(tier)
	return ("%s 제작 완료! %s에서 설치하세요."):format(blueprint.name, destination)
end

function Works.socket(profile, config, tier, capacity)
	local floor = profile.works.floors[tier]
	if not floor.drill then
		if not floor.crafted then
			return "하린의 작업대에서 제련 부품으로 드릴부터 제작하세요."
		end
		local allowed, failure = Works.canEnter(profile, config, tier)
		if not allowed then return failure end
		floor.crafted = false
		floor.drill = true
		local blueprint = config.industry.blueprints["Drill" .. tier]
		return blueprint.name .. " 설치! " .. blueprint.effect
	end
	local limit = capacity - profile.bag
	local regular = math.min(limit, floor.regular)
	local rare = math.min(limit - regular, floor.rare)
	if regular + rare == 0 then
		return limit <= 0 and "가방이 가득 찼어요." or "드릴이 캐는 중이에요. 상자는 비어 있어요."
	end
	for _, batch in {{regular, false}, {rare, true}} do
		local amount, special = batch[1], batch[2]
		if amount > 0 then
			local unit = Money.read(config.items[tier].value * (special and 3 or 1))
			profile.bag += amount
			profile.value = Money.add(profile.value, times(unit, amount))
			Works.track(profile, tier, amount, unit, special)
		end
	end
	floor.regular -= regular
	floor.rare -= rare
	return ("%s %d개를 수거했어요."):format(config.items[tier].name, regular + rare)
end

function Works.route(profile, config, tier)
	local state = profile.works
	if not state.owned.Sorter then
		return "분류기를 설치하면 광석이 갈 곳을 정할 수 있어요."
	end
	local floor = state.floors[tier]
	if not floor.drill then
		return ("%d층 설치 블록에 드릴부터 설치하세요."):format(tier)
	end
	floor.route = floor.route == "Sell" and "Forge" or "Sell"
	return ("%s → %s · 희귀 광석 → 보관함"):format(config.items[tier].name, floor.route == "Sell" and "판매대" or "제련소")
end

function Works.changePower(profile)
	local state = profile.works
	if not state.owned.Power then
		return "전력 배분 장치를 설치하면 기계 우선순위를 바꿀 수 있어요."
	end
	state.power = (state.power + 1) % 3
	return ({"균형 · 전력 균등 배분", "채굴 우선 · 드릴 빨라짐", "제련 우선 · 제련로 빨라짐"})[state.power + 1]
end

local function step(profile, config, seconds, offline, budget, totals)
	local state = profile.works
	local drillSpeed = state.power == 1 and 3 or state.power == 2 and 1 or 2
	local forgeSpeed = state.power == 2 and 3 or state.power == 1 and 1 or 2
	local powerUnits = offline and 1 or 2
	local interval = state.owned.Hoist and 3 or 14
	local loadSize = state.owned.Hoist and 4 or 1
	for tier, floor in ipairs(state.floors) do
		local recipe = config.industry.floors[tier]
		if floor.drill then
			local room = math.max(0, Works.chestCapacity(profile, config, tier) - floor.regular - floor.rare)
			local worked = floor.progress + seconds * drillSpeed * powerUnits
			local cycle = recipe.interval * 4
			local produced = math.min(math.floor(worked / cycle), room, budget[tier])
			floor.progress = produced == room and 0 or worked % cycle
			local rare = math.floor((floor.serial + produced) / 12)
			floor.serial = (floor.serial + produced) % 12
			floor.regular += produced - rare
			floor.rare += rare
			budget[tier] -= produced
			totals.raw += produced
		end
		if state.owned.Cart then
			local haul = floor.haulProgress + seconds
			local allowed = math.floor(haul / interval) * loadSize
			floor.haulProgress = haul % interval
			local rare = math.min(allowed, floor.rare)
			local regular = math.min(allowed - rare, floor.regular)
			if state.owned.Sorter then
				rare = math.min(rare, MAX_COUNT - floor.reserve)
				floor.reserve += rare
				if floor.route == "Forge" then
					regular = math.min(regular, MAX_COUNT - floor.feed)
					floor.feed += regular
				else
					totals.coins += regular * config.items[tier].value
				end
			else
				totals.coins += (regular + rare * 3) * config.items[tier].value
			end
			floor.regular -= regular
			floor.rare -= rare
			floor.movedRegular += regular
			floor.movedRare += rare
		end
	end

	local work = seconds * powerUnits * forgeSpeed
	while work > 0 do
		if not state.job and state.owned.AutoForge then
			for tier, floor in ipairs(state.floors) do
				local recipe = config.industry.floors[tier]
				if floor.feed >= recipe.input and state.parts[tier] <= MAX_COUNT - recipe.output then
					floor.feed -= recipe.input
					state.job = {tier = tier, left = recipe.seconds}
					break
				end
			end
		end
		local job = state.job
		if not job then
			break
		end
		local used = math.min(work, job.left * 4 - (job.fraction or 0))
		local progressed = used + (job.fraction or 0)
		job.left -= math.floor(progressed / 4)
		job.fraction = progressed % 4
		work -= used
		if job.left == 0 then
			local output = config.industry.floors[job.tier].output
			state.parts[job.tier] = math.min(MAX_COUNT, state.parts[job.tier] + output)
			totals.parts += output
			state.job = nil
		end
	end
end

function Works.advance(profile, config, now, offline)
	local state = profile.works
	local elapsed = state.clock > 0 and math.clamp(now - state.clock, 0, 8 * 3600) or 0
	if now < state.clock then
		return
	end
	state.clock = now
	if elapsed == 0 then
		return
	end
	local totals = {raw = 0, parts = 0, coins = 0}
	local budget = {}
	for tier = 1, 3 do
		budget[tier] = offline and Works.chestCapacity(profile, config, tier) or math.huge
	end
	while elapsed > 0 do
		local seconds = math.min(elapsed, 30)
		step(profile, config, seconds, offline, budget, totals)
		elapsed -= seconds
	end
	if totals.coins > 0 then
		local sale = Rebirth.sales(profile, Money.read(totals.coins))
		profile.coins = Money.add(profile.coins, sale)
		totals.coins = tonumber(sale)
	end
	return totals
end

function Works.snapshot(profile, config)
	local state = profile.works
	local data = {owned = state.owned, parts = state.parts, power = state.power, floors = {}}
	if state.job then
		data.job = state.job.left
		data.jobTier = state.job.tier
	end
	for tier, floor in ipairs(state.floors) do
		data.floors[tier] = {
			drill = floor.drill, crafted = floor.crafted, chest = floor.regular + floor.rare, cap = Works.chestCapacity(profile, config, tier),
			reserve = floor.reserve, feed = floor.feed, route = floor.route, available = quantity(profile, tier),
			movedRegular = floor.movedRegular, movedRare = floor.movedRare,
		}
	end
	return data
end

return Works
