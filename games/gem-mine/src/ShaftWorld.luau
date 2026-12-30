local function build(ctx, world)
	local new, part, sign = ctx.new, ctx.part, ctx.sign
	local V, C, Enum, dig = ctx.Vector3, ctx.CFrame, ctx.Enum, ctx.dig
	local shaft = new("Folder", "Excavation", world)
	local width = dig.width * dig.cell
	local edge = width / 2
	local span = dig.layerStuds
	local center = dig.centerZ
	local function rock(name, x, y, z, sx, sy, sz, color, material)
		return part(shaft,name,V.new(x,y,z),V.new(sx,sy,sz),color,{Material=material or Enum.Material.Slate})
	end
	for tier, palette in {{"664F3B","544A43"},{"495963","3E4649"},{"634B42","4C3D39"}} do
		local top = -(tier - 1) * span
		local middle = top - span/2
		rock("WestBedrock", -edge-1, middle, center,2,span,width+4,palette[1],Enum.Material.Rock)
		for _, direction in {-1,1} do
			rock("StrataWall", 0, middle, center+direction*(edge+1),width+4,span,2,palette[2],Enum.Material.Rock)
			-- Two east wall sections leave a wide docking opening at the level boundary.
			rock("EastBank", edge+1,middle,center+direction*18.3,2,span,20.6,palette[1],Enum.Material.Rock)
		end
		local gap = tier == 3 and 0 or 13
		rock("EastMiddle",edge+1,top-(span-gap)/2,center,2,span-gap,16,palette[2],Enum.Material.Rock)
		if gap > 0 then
			rock("AdjoiningLanding",edge+2.1,top-span-1,center,4.4,2,16,palette[2])
			local marker = rock("DepthMarker",edge+2.2,top-span+1.2,center-7.3,1.1,2.2,.5,"DAB275",Enum.Material.Wood)
			sign(marker,("%dm · %d층"):format(tier*50,tier+1),"갱도 시설은 오른쪽으로","FFD09D")
		end
	end
	rock("BottomBedrock",0,-span*3-2,center,width+4,4,width+4,"372D2B",Enum.Material.Basalt)
	-- A rim at ground level establishes the pit silhouette without covering the mineable surface.
	for _, x in {-edge-1,edge+1} do
		rock("PitRim",x,.36,center,2,.72,width+2,"706453",Enum.Material.Rock)
	end
	for _, x in {-12.2,12.2} do
		rock("HeadframeUpright",x,5,center+edge+2,1.45,10,1.75,"755239",Enum.Material.Wood)
		local lamp = rock("HangingLantern",x,7.2,center+edge+.98,.68,1.11,.68,"FFC477",Enum.Material.Neon)
		new("PointLight","WarmEntranceLight",lamp,{Range=27,Brightness=1.25,Color=ctx.color("FFD2A0")})
	end
	local entrance = rock("HeadframeHeader",0,10,center+edge+2,26,1.45,1.75,"694835",Enum.Material.Wood)
	sign(entrance,"보석 광산 입구","블록을 조준하고 클릭해서 땅을 파세요","F0C997")
	-- Decorative ledge lamps light newly opened stone faces.
	for tier = 1, 3 do
		for segment = 1, 5 do
			local y = -(tier-1)*span - segment*30 + 8
			for _, x in {-26.75,26.75} do
				local lamp = rock("WallLantern",x,y,center + (segment % 2 == 0 and -14 or 14),.24,.72,.45,tier==1 and "FFCB92" or tier==2 and "CEE3E8" or "E4AE82",Enum.Material.Neon)
				lamp.CanCollide, lamp.CanQuery = false,false
				new("PointLight","GalleryLight",lamp,{Range=36,Brightness=.84})
			end
		end
	end
	local blocks = new("Folder","Blocks",shaft)
	for x = 1, dig.width do
		for z = 1, dig.width do
			local b = dig.describe(x,1,z,7)
			local xx, yy, zz = dig.center(x,1,z)
			part(blocks,"GroundBlock",V.new(xx,yy,zz),V.new(dig.cell,dig.cell,dig.cell),b.color,{
				Material=b.ore and Enum.Material.Rock or Enum.Material.Ground,
			})
		end
	end
end

return build
