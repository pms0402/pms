local function build(ctx, world)
	local new, part, sign, prompt = ctx.new, ctx.part, ctx.sign, ctx.prompt
	local V, C, Enum, layout = ctx.Vector3, ctx.CFrame, ctx.Enum, ctx.layout
	local commons = new("Folder", "MiningCommons", world)
	local plots = new("Folder", "Plots", commons)
	local ring = new("Folder", "RingArt", commons)
	local center = layout.startZ

	local function cylinder(parent,name,x,y,z,diameter,height,hex,material,collision)
		return part(parent,name,C.new(x,y,z)*C.Angles(0,0,math.pi/2),V.new(height,diameter,diameter),hex,{
			Shape=Enum.PartType.Cylinder,Material=material,CanCollide=collision,CanQuery=collision,CanTouch=false,
		})
	end
	local function trim(parent,name,cf,size,hex,material,collision)
		return part(parent,name,cf,size,hex,{
			Material=material or Enum.Material.Metal,CanCollide=collision==true,CanQuery=collision==true,CanTouch=false,
		})
	end

	cylinder(commons,"PlazaFoundation",0,-4.4,center,(layout.plazaRadius-.4)*2,7,"4D5550",Enum.Material.Slate,true)
	cylinder(commons,"CircularPlaza",0,-.93,center,layout.plazaRadius*2,2.03,"65785F",Enum.Material.Grass,true)
	cylinder(ring,"SunkenCourt",0,.122,center,55,.09,"677E78",Enum.Material.Cobblestone,false)
	cylinder(ring,"DaisEdge",0,.196,center,19.32,.13,"B98C59",Enum.Material.Metal,false)
	cylinder(ring,"GovernorDais",0,.249,center,18,.19,"4A6364",Enum.Material.Slate,false)

	local ledge=layout.plazaRadius-2
	for index=1,24 do
		local angle=(index-.5)*math.pi*2/24
		local x,z=math.sin(angle)*ledge,center+math.cos(angle)*ledge
		if z > center or math.abs(x) > 12 then
			local cf=C.lookAt(V.new(x,.42,z),V.new(0,.42,center))
			trim(ring,"OuterCurb",cf,V.new(11.7,.56,1.3),"758477",Enum.Material.Slate,true)
		end
	end
	for index=1,layout.capacity do
		local x,z=layout.slot(index)
		local radial=V.new(x,0,z-center).Unit
		local foot=V.new(0,.22,center)+radial*27.65
		local facing=C.lookAt(foot,V.new(0,.22,center))
		trim(ring,"SpokePaving",facing,V.new(4.85,.08,23.3),"9B9A85",Enum.Material.Cobblestone,false)
		for _, side in {-1,1} do
			trim(ring,"SpokeBorder",facing*C.new(side*2.57,-.037,0),V.new(.32,.2,23.3),"4D665C",Enum.Material.Slate,false)
		end
		local light=part(ring,"TrailMarker",facing*C.new(2.65,.24,5.8),V.new(.22,.39,.62),"E8BE79",{
			Material=Enum.Material.Neon,CanCollide=false,CanQuery=false,CanTouch=false,
		})
		light.CastShadow=false
	end
	-- The north gap stays open to the quarry road.
	for _, gap in {1,2,4,5} do
		local angle=(gap-.5)*2*math.pi/layout.capacity
		local x,z=math.sin(angle)*34,center+math.cos(angle)*34
		local patch=C.lookAt(V.new(x,.18,z),V.new(0,.18,center))
		trim(ring,"PlanterBed",patch,V.new(8.6,.32,4.65),"53665D",Enum.Material.Slate,false)
		trim(ring,"PlanterSoil",patch*C.new(0,.2,0),V.new(7.9,.17,3.94),"455649",Enum.Material.Ground,false)
		for _, dx in {-2.6,-1.25,1.2,2.6} do
			local size=1.82-math.abs(dx)*.19
			part(ring,"Shrub",patch*C.new(dx,.56,.19),V.new(size,.86,size*.86),"657E59",{
				Shape=Enum.PartType.Ball,Material=Enum.Material.Grass,CanCollide=false,CanQuery=false,
			})
		end
		ctx.crystal.cluster(ctx,ring,"PlazaJade",patch*C.new(0,.28,.15),1,1.62,false)
	end

	trim(commons,"QuarryCauseway",C.new(0,.17,53),V.new(8.9,.26,49),"A79E82",Enum.Material.Cobblestone,true)
	for _, side in {-1,1} do
		trim(commons,"QuarryCausewayTrim",C.new(side*4.35,.33,53),V.new(.24,.16,49),"B48D50",Enum.Material.Metal,false)
	end

	for _, x in {-3.8,3.8} do
		trim(ring,"LiftPylonFoot",C.new(x,.46,center-1.2),V.new(1.6,.82,1.85),"6E7469",Enum.Material.Slate,true)
		trim(ring,"LiftPylon",C.new(x,3.95,center-1.2),V.new(.91,7,1.18),"28454B",Enum.Material.Metal,true)
		trim(ring,"LiftRivetStrip",C.new(x,3.9,center-.63),V.new(.23,6.35,.11),"AAB5A4",Enum.Material.Metal,false)
		for _, height in {1.55,6.4} do
			trim(ring,"LiftBrace",C.new(x,height,center-1.2),V.new(1.16,.24,1.29),"C29D62",Enum.Material.Metal,false)
		end
	end
	trim(ring,"LiftGantry",C.new(0,7.25,center-1.2),V.new(9.55,.83,1.46),"4C5E59",Enum.Material.Metal,true)
	trim(ring,"LiftCap",C.new(0,7.76,center-1.2),V.new(9.85,.23,1.68),"BA995F",Enum.Material.Metal,false)
	for _, x in {-2.45,2.45} do
		local pulley=part(ring,"CableWheel",C.new(x,6.35,center-.48)*C.Angles(0,math.pi*.5,0),V.new(.37,1.25,1.25),"899B8D",{
			Shape=Enum.PartType.Cylinder,Material=Enum.Material.Metal,CanCollide=false,CanQuery=false,
		})
		new("PointLight","MechanismLight",pulley,{Range=12,Brightness=.46,Color=ctx.color("FFD3A0")})
		trim(ring,"LiftHangingCable",C.new(x,3.9,center-.19),V.new(.12,4.9,.12),"1F3539",Enum.Material.Metal,false)
	end
	local lift=part(ring,"CommonsLift",V.new(0,1.58,center+1.65),V.new(3.25,2.45,1.08),"576B60",{
		Material=Enum.Material.Metal,
	})
	trim(ring,"LiftControlFace",C.new(0,2,center+2.22),V.new(1.45,.67,.1),"97E4BF",Enum.Material.Neon,false)
	trim(ring,"LiftLanding",C.new(0,.35,center-.37),V.new(6.45,.23,3.3),"85877B",Enum.Material.DiamondPlate,true)
	local guide=sign(lift,"공용 갱도","광산 입구로 바로 이동","EDC786")
	guide.StudsOffsetWorldSpace=V.new(0,3.8,0)
	prompt(lift,"PublicMine","갱도 입구로","공용 승강기")

	local template=new("Model","GemMinePlot")
	local pivot=part(template,"Pivot",V.new(0,0,0),V.new(.2,.2,.2),"000000",{CanCollide=false,CanQuery=false,Transparency=1})
	template.PrimaryPart=pivot
	trim(template,"PlotMasonry",C.new(0,.04,0),V.new(13.8,.32,12.45),"98977F",Enum.Material.Slate,true)
	trim(template,"PlotFloor",C.new(0,.27,0),V.new(13.15,.24,11.9),"9D8260",Enum.Material.WoodPlanks,true)
	trim(template,"FrontStep",C.new(0,.16,-6.25),V.new(5.4,.24,1.2),"B3A481",Enum.Material.Slate,true)
	for _, side in {-1,1} do
		for _, z in {-4.65,4.45} do
			trim(template,"WorkshopFoot",C.new(side*5.72,.48,z),V.new(.91,.43,.91),"9C9A82",Enum.Material.Slate,true)
			trim(template,"WorkshopTimber",C.new(side*5.72,2.4,z),V.new(.51,4.15,.51),"775C43",Enum.Material.Wood,true)
		end
		trim(template,"LongCrossbeam",C.new(side*5.68,4.35,-.03),V.new(.55,.43,9.85),"654D39",Enum.Material.Wood,true)
		trim(template,"DiagonalBrace",C.new(side*5.66,3.89,-3.82)*C.Angles(math.rad(-35),0,0),
			V.new(.29,.34,2.03),"8B6D4B",Enum.Material.Wood,false)
		trim(template,"SideToolRail",C.new(side*5.87,1.89,2.25),V.new(.19,1.18,4.18),"AA8C63",Enum.Material.WoodPlanks,true)
		trim(template,"RoofPanel",C.new(side*2.97,5.36,-.06)*C.Angles(0,0,math.rad(-side*13)),
			V.new(6.43,.18,10.25),"627C70",Enum.Material.Fabric,true)
		trim(template,"RoofEdge",C.new(side*6.05,4.67,-.07),V.new(.37,.31,10.7),"3F5750",Enum.Material.Metal,false)
		for strip=1,3 do
			local backZ=-4.08+(strip-1)*4.05
			trim(template,"RoofBatten",C.new(side*2.97,5.46,backZ)*C.Angles(0,0,math.rad(-side*13)),
				V.new(6.49,.11,.18),"AA9B77",Enum.Material.Wood,false)
		end
	end
	trim(template,"RoofRidge",C.new(0,6,-.06),V.new(.24,.23,10.6),"B1A188",Enum.Material.Metal,false)
	trim(template,"RearApron",C.new(0,1.16,4.79),V.new(10.9,1.46,.23),"8B7456",Enum.Material.WoodPlanks,true)
	trim(template,"StorageBench",C.new(-3.96,1.06,2.57),V.new(2.46,1.3,2.5),"826B50",Enum.Material.WoodPlanks,true)
	trim(template,"StorageBenchTop",C.new(-3.96,1.75,2.57),V.new(2.65,.19,2.64),"AE946C",Enum.Material.Wood,true)
	trim(template,"WorkbenchMat",C.new(0,.404,2.45),V.new(5.3,.04,2.6),"647B6F",Enum.Material.Fabric,false)
	part(template,"Arrival",V.new(0,.55,2.45),V.new(.17,.14,.17),"FFFFFF",{CanCollide=false,CanQuery=false,Transparency=1})

	local plate=trim(template,"OwnerPlate",C.new(0,4.27,-4.87),V.new(5.22,.68,.22),"AF9871",Enum.Material.Wood,false)
	local banner=sign(plate,"빈 작업장","접속하면 배정됩니다","F1D4A2")
	banner.StudsOffsetWorldSpace=V.new(0,1,0)
	banner.MaxDistance=39
	for _, x in {-4.4,4.4} do
		trim(template,"LampStrut",C.new(x,4.08,-2.4),V.new(.15,.8,.15),"46483E",Enum.Material.Metal,false)
		local lamp=part(template,"HangingLamp",V.new(x,3.64,-2.4),V.new(.42,.59,.42),"F4BC78",{
			Material=Enum.Material.Neon,CanCollide=false,CanQuery=false,CanTouch=false,
		})
		new("PointLight","WorkLight",lamp,{Range=12,Brightness=.62,Color=ctx.color("F4C795")})
	end

	local socket=trim(template,"PlotSocket",C.new(2.55,.65,-1.12),V.new(4.2,.45,3.9),"53655C",Enum.Material.DiamondPlate,true)
	trim(template,"SocketBaseRing",C.new(2.55,.89,-1.12),V.new(2.25,.063,2.29),"C6A675",Enum.Material.Metal,false)
	prompt(socket,"PlotSocket","드릴 설치 / 수거","내 작업장")
	local gate=trim(template,"MineGate",C.new(-3.8,1.2,-1.1),V.new(1.61,1.73,1.56),"607B70",Enum.Material.Metal,true)
	trim(template,"GatePlate",C.new(-3.8,2.12,-1.1),V.new(1.88,.18,1.69),"A89365",Enum.Material.Metal,false)
	trim(template,"GateBeacon",C.new(-3.8,2.27,-1.1),V.new(.37,.2,.33),"CAE5A6",Enum.Material.Neon,false)
	prompt(gate,"PlotMine","공용 갱도로","이동")
	trim(template,"OreChest",C.new(4.75,.92,2.35),V.new(1.52,1.03,1.45),"49676C",Enum.Material.Metal,true)
	for _, x in {4.28,5.24} do
		trim(template,"ChestIron",C.new(x,1.45,2.35),V.new(.13,.05,1.48),"B88959",Enum.Material.Metal,false)
	end
	local meter=trim(template,"StockMeter",C.new(4.75,1.34,1.58),V.new(1.53,.36,.16),"243A3E",Enum.Material.Metal,false)
	local display=new("SurfaceGui","Stock",meter,{
		Face=Enum.NormalId.Front,SizingMode=Enum.SurfaceGuiSizingMode.FixedSize,
		CanvasSize=ctx.Vector2.new(165,42),LightInfluence=0,MaxDistance=22,
	})
	new("Frame","Fill",display,{
		Size=ctx.UDim2.fromScale(0,1),BackgroundColor3=ctx.color("3A8166"),BorderSizePixel=0,
	})
	new("TextLabel","Count",display,{
		Size=ctx.UDim2.fromScale(1,1),BackgroundTransparency=1,Text="드릴 상자",TextSize=24,
		TextColor3=ctx.color("F2F6EE"),ZIndex=2,
		FontFace=ctx.Font.new("rbxasset://fonts/families/BuilderSans.json",Enum.FontWeight.Bold,Enum.FontStyle.Normal),
	})
	local drill=new("Folder","DrillParts",template)
	local function machine(name, pose, size, hex, shape)
		return part(drill,name,pose,size,hex,{
			Shape=shape or Enum.PartType.Block,Material=Enum.Material.Metal,Transparency=1,
			CanCollide=false,CanQuery=false,CanTouch=false,
		})
	end
	for _, x in {1.19,3.91} do
		machine("CastFoot",C.new(x,1.06,-1.12),V.new(.9,.34,1.65),"344B50")
		machine("DrillFrame",C.new(x,2,-1.12),V.new(.47,2.05,1.22),"496A70")
		machine("CopperShoe",C.new(x,2.9,-1.12),V.new(.65,.32,1.42),"B78459")
	end
	machine("DrillBeam",C.new(2.55,3.17,-1.12),V.new(3.4,.46,1.44),"3C5B64")
	machine("MotorHousing",C.new(2.55,3.52,-1.12),V.new(1.45,.38,1.23),"BA875A")
	machine("Coupler",C.new(2.55,2.78,-1.12)*C.Angles(0,0,math.pi*.5),V.new(.52,1.12,1.12),"3F7C6B",Enum.PartType.Cylinder)
	machine("DrillBit",C.new(2.55,2,-1.12),V.new(.78,1.29,.81),"C1C9BB")
	local head=V.new(3.2,1.65,-.34)
	local bin=V.new(4.68,1.51,1.83)
	local chute=C.lookAt((head+bin)*.5,bin)
	local length=(bin-head).Magnitude
	machine("OreChute",chute,V.new(.92,.16,length),"526D71")
	for _, side in {-1,1} do
		machine("ChuteRail",chute*C.new(side*.46,.19,0),V.new(.15,.32,length),"9B7356")
	end
	require("./TrainingWorld")(ctx,template)

	for index=1,layout.capacity do
		local x,z=layout.slot(index)
		local site=template:Clone()
		site.Name="Plot"..index
		site:SetAttribute("PlotSlot",index)
		site:SetAttribute("OwnerUserId",0)
		site.PlotSocket:SetAttribute("PlotSlot",index)
		site.MineGate:SetAttribute("PlotSlot",index)
		for _, key in {"Treadmill","SquatRack"} do
			site[key].Stand:SetAttribute("PlotSlot",index)
			site[key].Terminal:SetAttribute("PlotSlot",index)
		end
		local location=V.new(x,.19,z)
		local placement=C.lookAt(location,V.new(0,.19,center))
		for _, piece in ipairs(site:GetDescendants()) do
			if piece:IsA("BasePart") then
				piece.CFrame=placement*piece.CFrame
				if piece.Name=="RoofPanel" then
					piece.Color=ctx.color(layout.roof(index))
				end
			end
		end
		site.Parent=plots
	end

	require("./TownCharacters")(ctx,world)
end

return build
