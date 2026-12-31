local function build(ctx, industry, workshop)
	local new, part, sign = ctx.new, ctx.part, ctx.sign
	local V, C, Enum = ctx.Vector3, ctx.CFrame, ctx.Enum
	local line = new("Model","OreLine",industry)
	local points = new("Folder","Waypoints",line)
	local signals = new("Folder","Indicators",line)
	local iron, charcoal, brass = "36505A", "283337", "BD8051"
	local colors = {Sale="76BD97", Forge="F0A35E", Reserve="B795E9"}

	local function metal(parent, name, pose, size, hex, material, shape)
		return part(parent,name,pose,size,hex,{
			Material=material or Enum.Material.Metal,Shape=shape or Enum.PartType.Block,
			CanCollide=false,CanTouch=false,CanQuery=false,
		})
	end
	local function waypoint(name, position)
		local marker = metal(points,name,position,V.new(.1,.1,.1),iron)
		marker.Transparency = 1
		return position
	end

	local intake = waypoint("Intake",V.new(-26,1.58,-16.3))
	local ramp = waypoint("RampEnd",V.new(-23.39,.96,-12.6))
	local junction = waypoint("Junction",V.new(-20,.96,-7.75))
	local destinations = {
		{key="Sale",at=V.new(-15.9,.96,4.33),name="자동 판매",detail="운반한 광석을 판매"},
		{key="Forge",at=V.new(-14.24,.96,-13.05)},
		{key="Reserve",at=V.new(-26,.96,-1.05),name="희귀 보관함",detail="분류한 희귀 광석"},
	}

	local function housing(from, to, tint)
		local distance=(to-from).Magnitude
		local cf=C.lookAt((from+to)*.5,to)
		metal(line,"BeltBed",cf*C.new(0,-.49,0),V.new(1.94,.27,distance),charcoal,Enum.Material.DiamondPlate)
		for _, side in {-1,1} do
			metal(line,"SideRail",cf*C.new(side*.96,-.24,0),V.new(.25,.38,distance),iron)
			metal(line,"RouteStripe",cf*C.new(side*.96,-.043,0),V.new(.18,.047,distance),tint)
		end
		local pitch=.63
		local count=math.max(1,math.floor(distance/pitch))
		for index=1,count do
			local z=(index-(count+1)*.5)*pitch
			metal(line,"Roller",cf*C.new(0,-.31,z),V.new(1.72,.19,.19),
				index%4==0 and "9FA7A1" or "627576",Enum.Material.Metal,Enum.PartType.Cylinder)
		end
		metal(line,"SteelFoot",cf*C.new(0,-.6,0),V.new(2.16,.19,.62),iron)
	end

	housing(intake,ramp,brass)
	local incoming=(junction-ramp).Unit
	housing(ramp,junction-incoming*1.39,brass)
	for _, branch in ipairs(destinations) do
		local finish=waypoint(branch.key,branch.at)
		local outgoing=(finish-junction).Unit
		housing(junction+outgoing*1.39,finish,colors[branch.key])
		if branch.name then
			local tray=metal(line,branch.key.."Tray",finish-V.new(0,.52,0),V.new(2.9,.4,2.65),iron,Enum.Material.DiamondPlate)
			for _, side in {-1,1} do
				metal(line,"TrayWall",finish+V.new(side*1.42,-.17,0),V.new(.17,.56,2.65),colors[branch.key])
			end
			local plate=sign(tray,branch.name,branch.detail,colors[branch.key])
			plate.StudsOffsetWorldSpace=V.new(0,2.25,0)
			plate.MaxDistance=26
		end
		local arrow=C.lookAt(junction:Lerp(finish,.22),finish)
		metal(signals,branch.key,arrow*C.new(0,-.04,0),V.new(.57,.13,.83),colors[branch.key],Enum.Material.Neon)
	end

	metal(line,"JunctionDeck",junction-V.new(0,.45,0),V.new(3.16,.27,3.16),iron,Enum.Material.DiamondPlate)
	local turntable=C.new(junction-V.new(0,.3,0))*C.Angles(0,0,math.pi*.5)
	metal(line,"GuideWheel",turntable,V.new(.16,2.55,2.55),charcoal,Enum.Material.Metal,Enum.PartType.Cylinder)
	local guide=C.new(junction-V.new(0,.213,0))
	metal(line,"GateArm",guide,V.new(1.76,.029,.19),brass)
	metal(line,"GatePin",turntable*C.new(.085,0,0),V.new(.035,.47,.47),"D5AE75",Enum.Material.Metal,Enum.PartType.Cylinder)

	local hopper=metal(line,"HopperBase",intake-V.new(0,.73,0),V.new(3.4,.74,3.65),iron,Enum.Material.DiamondPlate)
	for _, x in {-1.48,1.48} do
		metal(line,"HopperStanchion",C.new(intake+V.new(x,-.14,-.54)),V.new(.22,1.48,2.44),brass)
		metal(line,"HopperChute",C.new(intake+V.new(x*.72,.24,-.37))*C.Angles(0,0,x*.26),V.new(.3,1.35,2.49),iron)
	end
	metal(line,"HopperBack",intake+V.new(0,.29,-1.66),V.new(2.77,1.21,.23),iron)
	local hopperSign=sign(hopper,"운반 투입구","광석 분류기로 연결","E9C291")
	hopperSign.StudsOffsetWorldSpace=V.new(0,3.22,0)
	hopperSign.MaxDistance=23

	local furnace = new("Model","Furnace",industry)
	local origin = workshop.CFrame - V.new(0,workshop.CFrame.Position.Y,0)
	local function shell(name,x,y,z,width,height,length,hex,material,shape)
		return metal(furnace,name,origin*C.new(x,y,z),V.new(width,height,length),hex,material,shape)
	end
	for _, x in {-3.06,3.06} do
		shell("Reinforcement",x,1.66,0,.57,3.22,4.97,iron)
		shell("CornerFoot",x,.25,1.98,1,.5,1.28,charcoal)
		shell("CopperBand",x,2.6,2.56,.52,.19,.15,brass)
	end
	shell("FurnaceTop",0,3.42,0,7.25,.56,4.96,iron)
	shell("FireboxHousing",0,1.35,2.42,3.66,1.94,.48,charcoal)
	local ember=shell("Crucible",0,1.39,2.681,2.72,1.17,.09,"AB5A35")
	new("PointLight","Heat",ember,{Range=12,Brightness=.23,Color=ctx.color("FF984D")})
	for index=-2,2 do
		shell("FireboxRib",index*.53,1.37,2.78,.095,1.25,.13,iron)
	end
	shell("StatusRail",0,2.66,2.54,4.62,.46,.28,iron)
	local track = shell("ProgressPane",0,2.67,2.697,4.31,.19,.04,charcoal)
	local surface = new("SurfaceGui","ProgressPanel",track,{
		SizingMode=Enum.SurfaceGuiSizingMode.FixedSize,Face=Enum.NormalId.Back,
		CanvasSize=ctx.Vector2.new(432,22),LightInfluence=0,MaxDistance=38,
	})
	new("Frame","Fill",surface,{Size=ctx.UDim2.fromScale(0,1),BorderSizePixel=0,BackgroundColor3=ctx.color(colors.Forge)})
	for _, x in {-1.88,1.88} do
		shell("StackFlange",x,3.79,-1.14,1.32,.22,1.28,brass)
		shell("Stack",x,4.72,-1.14,.87,1.85,.84,iron)
		shell("StackCap",x,5.6,-1.14,1.22,.26,1.15,charcoal)
	end
end

return build
