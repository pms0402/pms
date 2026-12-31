local Dig = {}

Dig.cell = 6
Dig.oreRelief = 1.6
Dig.width = 9
Dig.rowCount = 90
Dig.rowsPerLayer = 30
Dig.layerStuds = Dig.rowsPerLayer * Dig.cell
Dig.metersPerStud = 50 / Dig.layerStuds
Dig.centerZ = -60

local TONES = {
	{"694B36", "765639", "816045", "5C4333", "8F6C50"},
	{"3E5260", "495767", "505E6B", "445464", "556878"},
	{"504346", "57494A", "5F4B48", "4A3F48", "635250"},
}
local ORE_HEX = {"3C7163", "605481", "865D45", "73567E"}
local ORE_NAMES = {"비취 광맥", "자수정 광맥", "태양석 광맥", "심층 결정"}
local STONE_NAMES = {"갈색 흙", "청회암", "고열 암석"}
local ROCK_DURABILITY = {4, 14, 28}
local ORE_DURABILITY = {4, 10, 18}
local RARE_DURABILITY = {5, 10, 18}

local function hash(x, row, z, seed)
	return (x * 92821 + z * 68917 + row * 26107 + x * z * 1877 + x * row * 571 + z * row * 1231 + seed * 12973) % 104729
end

function Dig.key(x, row, z)
	return ("%d:%d:%d"):format(x, row, z)
end

function Dig.valid(x, row, z)
	return x >= 1 and x <= Dig.width and z >= 1 and z <= Dig.width and row >= 1 and row <= Dig.rowCount
end

function Dig.floorAtDepth(studs)
	return math.clamp(math.floor(studs / Dig.layerStuds) + 1, 1, 3)
end

function Dig.meters(studs)
	return math.clamp(math.floor(studs * Dig.metersPerStud + 0.5), 0, 150)
end

function Dig.center(x, row, z)
	local middle = (Dig.width + 1) / 2
	return (x - middle) * Dig.cell, -(row - 0.5) * Dig.cell, Dig.centerZ + (z - middle) * Dig.cell
end

function Dig.inside(x, z, padding)
	local edge = Dig.width * Dig.cell / 2 + (padding or 0)
	return math.abs(x) <= edge and math.abs(z - Dig.centerZ) <= edge
end

function Dig.describe(x, row, z, seed)
	local layer = Dig.floorAtDepth((row - 1) * Dig.cell)
	local within = (row - 1) % Dig.rowsPerLayer
	local roll = hash(x, row, z, seed)
	local pocket = hash(math.floor((x-1)/2), math.floor((row-1)/3), math.floor((z-1)/2), seed) % 100
	local chance = pocket < 33 and 61 or 18
	local ore = roll % 100 < (row < 7 and chance+8 or chance)
	-- A few readable veins greet a new miner at the lip of the pit.
	if row <= 2 and z == Dig.width and (x == 3 or x == 5 or x == 7) then
		ore = true
	end
	local tier = ore and row > 81 and roll % 3 == 0 and 4 or layer
	local rare = ore and row > 2 and math.floor(roll / 100) % 16 == 0
	local hardness = ROCK_DURABILITY[layer] + math.floor(within / 8) * layer
	hardness += (ore and ORE_DURABILITY[layer] or 0) + (rare and RARE_DURABILITY[layer] or 0)
	if tier == 4 then hardness += 18 end
	local color = ore and ORE_HEX[tier] or TONES[layer][roll % #TONES[layer] + 1]
	return {
		layer = layer, tier = tier, ore = ore, rare = rare, hardness = hardness, color = color,
		name = ore and (rare and "희귀 " or "") .. ORE_NAMES[tier] or STONE_NAMES[layer],
	}
end

return Dig
