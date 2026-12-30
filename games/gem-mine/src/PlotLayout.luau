local Layout = {}

Layout.capacity = 5
Layout.startZ = 97
Layout.radius = 44
Layout.plazaRadius = 56

local roofColors = {"567569", "8C7058", "607879", "978765", "776A7C"}

function Layout.slot(index)
	-- The approach road is north of the plaza, between slots 3 and 4.
	local angle = (index - 1) * math.pi * 2 / Layout.capacity
	return math.sin(angle) * Layout.radius, Layout.startZ + math.cos(angle) * Layout.radius
end

function Layout.roof(index)
	return roofColors[index]
end

return Layout
