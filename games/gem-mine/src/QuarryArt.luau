local function build(ctx, world)
	local context = ctx
	local V,C,Enum = context.Vector3, context.CFrame, context.Enum
	local new, part = context.new, context.part
	local landscape=new("Folder","QuarryLandscape",world)
	local function stone(name,x,y,z,sx,sy,sz,yaw,pitch,bell,solid)
		return part(landscape,name,C.new(x,y,z)*C.Angles(math.rad(pitch or 0),math.rad(yaw or 0),math.rad((pitch or 0)*.55)),
			V.new(sx,sy,sz),bell,{
				Material=Enum.Material.Slate,CanCollide=solid==true,CanQuery=solid==true,CanTouch=false,
			})
	end
	local function facet(name,x,y,z,sx,sy,sz,yaw,color)
		new("WedgePart",name,landscape,{
			CFrame=C.new(x,y,z)*C.Angles(0,math.rad(yaw),0),
			Size=V.new(sx,sy,sz),Color=context.color(color),Anchored=true,
			Material=Enum.Material.Slate,CanCollide=true,CanQuery=true,CanTouch=false,
		})
	end
	local function pine(x,z,y,scale,bark,foliage)
		part(landscape,"PineTrunk",C.new(x,y+2.2*scale,z)*C.Angles(0,0,math.pi/2),V.new(4.4*scale,.52*scale,.52*scale),bark,{
			Shape=Enum.PartType.Cylinder,Material=Enum.Material.Wood,CanCollide=false,CanQuery=false,CanTouch=false,
		})
		for level=1,3 do
			local radius=(3.15-(level-1)*.7)*scale
			local height=(2.8-(level-1)*.28)*scale
			local yy=y+(2+(level-1)*1.76)*scale
			for direction=0,3 do
				local yaw=direction*math.pi/2+.24
				local piece=new("WedgePart","PineBough",landscape,{
					CFrame=C.new(x,yy,z)*C.Angles(0,yaw,0)*C.new(0,0,-radius*.35),Size=V.new(radius*1.46,height,radius*1.45),
					Color=context.color(foliage[level]),Material=Enum.Material.Grass,Anchored=true,
					CanCollide=false,CanQuery=false,CanTouch=false,
				})
				piece.CastShadow=true
			end
		end
	end

	-- Continuous banks wrap the work yard without covering the open shaft.
	for _, side in {-1,1} do
		local x=side*67
		part(landscape,"WoodedBank",V.new(x,-4,10),V.new(58,7.4,174),"60735B",{
			Material=Enum.Material.Grass,
		})
		part(landscape,"EarthBelowBank",V.new(x,-10.8,12),V.new(61,10.2,177),"7F7965",{Material=Enum.Material.Rock})
		for index=1,10 do
			local z=32-index*12
			local tall=(index*7%11)+8
			local cx=side*(42+(index%3)*2.9)
			stone("CliffShoulder",cx,tall*.38-2,z,12.5,tall,13.8,side*(15-index*8),side*(index%3-1)*7,
				index%3==0 and "788584" or "657674",true)
			stone("CliffStratum",cx+side*7,tall*.54,z-3,13,tall*.57,15,side*(index*9),8,"929888",true)
			facet("BrokenCliffCrown",cx+side*6.7,tall*.84,z-3,12.7,tall*.53,14,side*(index*9),"778976")
			facet("SkarnTalus",side*(36+index%3*2),.8,z+3,4.7,2.5+index%3,7.3,side*(70+index*14),"6D7D76")
			facet("TalusBreak",side*(37.3+index%3*2),1.8,z+1.8,3.3,3.4,5.2,side*(118-index*5),"87938A")
			pine(side*(51+(index%3)*4.1),z+3,tall*.43,1+index%4*.16,"735742",{"3F6250","4D7459","5E8060"})
		end
	end
	part(landscape,"SouthMeadow",V.new(0,-2.5,44),V.new(121,4.9,27),"6D7B56",{Material=Enum.Material.Grass})
	part(landscape,"NorthBench",V.new(0,-2.4,-102),V.new(120,5,27),"6B7666",{Material=Enum.Material.Rock})
	for i=1,12 do
		local x=(i-6.5)*9.5
		local high=8+(i*7)%16
		stone("NorthernRidge",x,high*.38,-101-i%3*5,16,high,14,19*i,5,"667871",true)
		facet("RidgeCap",x+4,high*.73,-111-i%2*3,15,high*.63,13,-15*i,"8C9687")
		facet("QuarryFace",x+(i%3-1)*2.7,high*.17,-94-i%2*3,10.5,high*.48,8.7,137.5*i,"7D8B85")
		if i%3~=0 then
			pine(x,-99+((i%2)*5),high*.5,.87+i%4*.11,"785D45",{"456755","547D60","6E926B"})
		end
	end
	for index=1,30 do
		local side=index%2==0 and 1 or -1
		local x=side*(23+(index*13%12))
		local z=(index*17%49)-23
		local size=.45+(index%5)*.34
		stone("TrailStone",x,size*.16,z,size,.55*size,.86*size,index*29,16,
			index%3==0 and "A69579" or "788276",false)
	end
	for _, source in {{-29,25},{30,24},{-30,-15},{30,-14},{-23,37},{26,34}} do
		local x,z=source[1],source[2]
		local top=part(landscape,"MeadowPatch",C.new(x,.075,z)*C.Angles(0,0,math.pi/2),V.new(.19,5.5,7),"78865B",{
			Shape=Enum.PartType.Cylinder,Material=Enum.Material.Grass,
			CanCollide=false,CanQuery=false,CanTouch=false,
		})
		top.CastShadow=false
		pine(x+.25,z+.3,.12,.69,"7C6149",{"446752","54785A","618C66"})
	end
end

return build
