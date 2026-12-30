local Money = require(script.Parent.Money)
local Rebirth = {}

Rebirth.Max = 10000
Rebirth.Depth = 150
Rebirth.Gear = 5

function Rebirth.benefits(count)
	return {power = count, salePercent = 100 + count * 35, ore = count}
end

function Rebirth.sales(profile, base)
	local count = profile.rebirths or 0
	if count == 0 then
		return base
	end
	return Money.percent(base, Rebirth.benefits(count).salePercent)
end

function Rebirth.cost(count)
	return Money.shift(12000 + (count % 4) * 6000, math.floor(count / 4))
end

function Rebirth.check(profile)
	if profile.rebirths >= Rebirth.Max then
		return false, "현재 가능한 최고 환생 단계예요."
	end
	if profile.level < Rebirth.Gear then
		return false, "곡괭이 Lv.5가 필요해요."
	end
	if profile.runDepth < Rebirth.Depth then
		return false, ("이번 광산에서 직접 %dm에 도달하세요. 현재 %dm예요."):format(Rebirth.Depth, profile.runDepth)
	end
	local cost = Rebirth.cost(profile.rebirths)
	if Money.compare(profile.coins, cost) < 0 then
		return false, ("코인 %s개가 더 필요해요."):format(Money.format(Money.subtract(cost, profile.coins)))
	end
	return true, "환생할 수 있어요."
end

function Rebirth.apply(profile)
	local allowed, reason = Rebirth.check(profile)
	if not allowed then
		return false, reason
	end
	profile.rebirths += 1
	profile.coins = "0"
	profile.level = 1
	profile.runDepth = 0
	profile.bag = 0
	profile.value = "0"
	profile.orderTier = 1
	profile.orderCount = 0
	if profile.works then
		table.clear(profile.works.lots)
	end
	return true, ("환생 %d회 완료 · 새 능력치가 적용됐어요."):format(profile.rebirths)
end

function Rebirth.status(profile)
	local allowed, reason = Rebirth.check(profile)
	return {
		count = profile.rebirths,
		depth = profile.runDepth,
		cost = Money.format(Rebirth.cost(profile.rebirths)),
		allowed = allowed, reason = reason,
		current = Rebirth.benefits(profile.rebirths),
		next = Rebirth.benefits(math.min(Rebirth.Max, profile.rebirths + 1)),
	}
end

return Rebirth
