local Layout = {}

Layout.capacity = 5
Layout.startZ = 97
Layout.radius = 44
Layout.plazaRadius = 56

local roofColors = {"3C7971", "A7734F", "4B728F", "98915A", "776A93"}

function Layout.slot(index)
	-- The approach road is north of the plaza, between slots 3 and 4.
	local angle = (index - 1) * math.pi * 2 / Layout.capacity
	return math.sin(angle) * Layout.radius, Layout.startZ + math.cos(angle) * Layout.radius
end

function Layout.roof(index)
	return roofColors[index]
end

return Layout
