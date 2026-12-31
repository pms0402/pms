local Money = require(script.Parent.Money)

local Guide = {}

function Guide.next(config,profile,work)
	local parts = work.parts
	local jade = work.floors[1]
	local drill = config.industry.blueprints.Drill1
	local cart = config.industry.blueprints.Cart
	local smeltInput = config.industry.floors[1].input
	local drillReady = not jade.drill and (jade.crafted or parts[1] >= drill.parts[1] or jade.available >= smeltInput or work.job)

	if profile.level == 1 and not drillReady then
		local price = Money.read(config.industry.upgrades[1])
		if Money.compare(profile.coins,price) >= 0 then
			return "첫 강화 · 라온에게 가기", "장비 정비공 앞에서 E · 비취를 캐는 타격 수가 줄어요."
		elseif profile.bag > 0 and Money.compare(Money.add(profile.coins,work.saleValue or profile.value),price) >= 0 then
			return "가방 판매 · 첫 강화 준비 완료", "T로 지상 복귀 · 광물상 수린 앞에서 E"
		end
		return "첫 곡괭이 강화", ("광산에서 광석을 캐세요 · 코인 %s/%s"):format(work.coins,price)
	end

	if not jade.drill then
		if jade.crafted then
			return "첫 드릴 · 지금 설치 가능", "B로 내 작업장 복귀 · 드릴 받침대에서 E"
		end
		if parts[1] < drill.parts[1] then
			if work.job then
				return "첫 드릴 · 제련 중", ("제련이 끝나면 부품 보관함에 들어가요 · 약 %d초"):format(work.job)
			elseif jade.available >= smeltInput then
				return "첫 드릴 · 비취 제련", "T로 지상 복귀 · 하린의 작업대에서 비취 코어 제련"
			end
			return "첫 드릴 · 제련할 비취 모으기", ("제련용 비취 %d/%d · 초록 광맥을 깨서 모으세요."):format(jade.available,smeltInput)
		end
		return "첫 드릴 · 비취 드릴 제작", "하린의 작업대에서 비취 코어 2개로 제작하세요."
	end

	if not work.owned.Cart then
		if jade.chest == jade.cap then
			return "드릴 상자가 가득 찼어요", "B로 돌아가 수거하세요 · 카트를 달면 자동으로 비워요."
		end
		return "다음 설비 · 운반 카트", ("코어 %d/%d · 코인 %s/%d · 하린의 작업대"):format(parts[1],cart.parts[1],work.coins,cart.coins)
	end

	if profile.deepestFloor < 2 then
		return "50m 돌파 · 자수정 갱도", ("최심 %dm/50m · 땅을 계속 파서 승강기를 여세요."):format(profile.deepestMeters)
	elseif not work.owned.Lantern then
		return "100m 돌파 준비 · 심층 랜턴", ("렌즈 %d/2 · Lv.4와 랜턴으로 태양석 심층에 들어가요."):format(parts[2])
	elseif profile.runDepth < 150 then
		return "150m 도전 · 환생 조사", ("이번 회차 %dm/150m · 곡괭이 Lv.5와 감독관 도윤"):format(profile.runDepth)
	end
	return "환생과 심층 탐험", "심층 광맥을 이어 캐거나 지상에서 감독관 도윤을 만나세요."
end

return Guide
