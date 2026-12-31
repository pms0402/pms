local Money = {}

local MAX_DIGITS = 4096
local CEILING = string.rep("9", MAX_DIGITS)
local UNITS = {"만", "억", "조", "경", "해", "자", "양", "구", "간", "정", "재", "극", "항하사", "아승기", "나유타", "불가사의", "무량대수"}

function Money.read(value)
	if type(value) == "number" then
		if value ~= value or value == math.huge or value < 0 then
			return "0"
		end
		value = ("%.0f"):format(math.floor(value))
	end
	if type(value) ~= "string" or not value:match("^%d+$") then
		return "0"
	end
	local digits = value:gsub("^0+", "")
	if #digits > MAX_DIGITS then
		return CEILING
	end
	return digits == "" and "0" or digits
end

function Money.compare(left, right)
	if #left ~= #right then
		return #left < #right and -1 or 1
	elseif left == right then
		return 0
	end
	return left < right and -1 or 1
end

function Money.add(left, right)
	local out, carry = {}, 0
	local length = math.max(#left, #right)
	for offset = 0, length - 1 do
		local x = offset < #left and string.byte(left, #left - offset) - 48 or 0
		local y = offset < #right and string.byte(right, #right - offset) - 48 or 0
		local sum = x + y + carry
		out[offset + 1] = string.char(48 + sum % 10)
		carry = math.floor(sum / 10)
	end
	if carry > 0 then
		out[length + 1] = "1"
	end
	return Money.read(table.concat(out):reverse())
end

function Money.subtract(left, right)
	assert(Money.compare(left, right) >= 0, "Subtraction would make a negative balance")
	local out, borrow = {}, 0
	for offset = 0, #left - 1 do
		local x = string.byte(left, #left - offset) - 48
		local y = offset < #right and string.byte(right, #right - offset) - 48 or 0
		local difference = x - y - borrow
		borrow = difference < 0 and 1 or 0
		out[offset + 1] = string.char(48 + difference % 10)
	end
	return Money.read(table.concat(out):reverse())
end

function Money.shift(value, zeros)
	local digits = Money.read(value)
	if digits == "0" then
		return digits
	end
	if #digits + zeros > MAX_DIGITS then
		return CEILING
	end
	return digits .. string.rep("0", zeros)
end

function Money.percent(digits, percent)
	if digits == "0" or percent == 100 then
		return digits
	end
	local result, carry = {}, 0
	for index = #digits, 1, -1 do
		local product = (string.byte(digits, index) - 48) * percent + carry
		result[#result + 1] = string.char(48 + product % 10)
		carry = math.floor(product / 10)
	end
	if carry > 0 then
		result[#result + 1] = tostring(carry):reverse()
	end
	local full = table.concat(result):reverse()
	-- Drop the fractional two digits before applying the wallet ceiling.
	return #full <= 2 and "0" or Money.read(full:sub(1, #full - 2))
end

local function decimal(digits, wholeLength)
	local whole = digits:sub(1, wholeLength)
	local fraction = digits:sub(wholeLength + 1, wholeLength + 2):gsub("0+$", "")
	return fraction == "" and whole or whole .. "." .. fraction
end

function Money.format(digits)
	if #digits <= 4 then
		return digits
	end
	local group = math.floor((#digits - 1) / 4)
	local unit = UNITS[group]
	if unit then
		return decimal(digits, #digits - group * 4) .. unit
	end
	return decimal(digits, 1) .. "e+" .. (#digits - 1)
end

return Money
