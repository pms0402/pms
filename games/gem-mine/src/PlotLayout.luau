local Layout = {}

Layout.perRing = 12
Layout.startZ = 97
Layout.spacing = 108
Layout.radius = 40

function Layout.center(ring)
	function Layout.roof(index)
	return ({"567569", "8C7058", "607879", "978765"})[(index - 1) % 4 + 1]
end

return Layout.startZ + (ring - 1) * Layout.spacing
end

function Layout.slot(index)
	local ring = math.floor((index - 1) / Layout.perRing) + 1
	local angle = (((index - 1) % Layout.perRing) + .5) * math.pi * 2 / Layout.perRing
	local center = Layout.center(ring)
	return ring, math.sin(angle) * Layout.radius, center + math.cos(angle) * Layout.radius, center
end

function Layout.roof(index)
	return ({"567569", "8C7058", "607879", "978765"})[(index - 1) % 4 + 1]
end

return Layout
