local function build(ctx, world, storage)
	local new, part, sign, prompt = ctx.new, ctx.part, ctx.sign, ctx.prompt
	local V,C,Enum,layout = ctx.Vector3,ctx.CFrame,ctx.Enum,ctx.layout
	local commons = new("Folder","MiningCommons",world)
	local plots = new("Folder","Plots",commons)

	part(commons,"CircularPlaza",C.new(0,-1.04,layout.startZ)*C.Angles(0,0,math.pi/2),V.new(2.18,99,99),"665848",{
		Shape=Enum.PartType.Cylinder,Material=Enum.Material.Cobblestone,
	})
	part(commons,"QuarryCauseway",V.new(0,.13,56),V.new(9,.25,55),"A1886A",{Material=Enum.Material.Cobblestone})
	for _, side in {-1,1} do
		part(commons,"CausewayRail",V.new(side*4.6,.45,46),V.new(.24,.48,30),"795D43",{Material=Enum.Material.Wood})
	end
	local compass=part(commons,"CenterCompass",C.new(0,.14,layout.startZ)*C.Angles(0,0,math.pi/2),V.new(.18,13,13),"98816A",{
		Shape=Enum.PartType.Cylinder,Material=Enum.Material.Slate,CanCollide=false,CanQuery=false,
	})
	sign(compass,"광부 공용 광장","광산 입구는 공용 작업장 쪽","ECD2A3")

	local template = new("Model","GemMinePlot",storage)
	local pivot = part(template,"Pivot",V.new(0,0,0),V.new(.2,.2,.2),"000000",{CanCollide=false,CanQuery=false,Transparency=1})
	template.PrimaryPart = pivot
	part(template,"PlotStone",V.new(0,.12,0),V.new(13.2,.42,12.2),"9A8162",{Material=Enum.Material.Slate})
	part(template,"InsetMat",V.new(0,.36,2.45),V.new(7.4,.1,3.1),"766E59",{Material=Enum.Material.Fabric,CanCollide=false,CanQuery=false})
	part(template,"Arrival",V.new(0,.42,2.45),V.new(.17,.14,.17),"FFFFFF",{CanCollide=false,CanQuery=false,Transparency=1})
	for _, x in {-5.65,5.65} do
		for _, z in {-4.7,3.85} do
			part(template,"Truss",V.new(x,2.55,z),V.new(.44,4.6,.44),"775336",{Material=Enum.Material.Wood})
		end
	end
	for _, x in {-2.85,2.85} do
		part(template,"CanvasRoof",C.new(x,5,-.46)*C.Angles(0,0,math.rad(x<0 and 12 or -12)),V.new(6.22,.23,10.1),"786A4D",{
			Material=Enum.Material.Fabric,
		})
	end
	local plate=part(template,"OwnerPlate",V.new(0,4.62,-4.9),V.new(5.2,.62,.22),"9B7A54",{Material=Enum.Material.Wood})
	local banner=sign(plate,"빈 작업장","접속하면 배정됩니다","F1CCA3")
	banner.StudsOffsetWorldSpace=V.new(0,1.15,0)
	banner.MaxDistance=42
	local lamp=part(template,"HangingLamp",V.new(-4.6,3.7,-2.9),V.new(.45,.73,.45),"F6C07B",{Material=Enum.Material.Neon,CanCollide=false,CanQuery=false})
	new("PointLight","Glow",lamp,{Range=13,Brightness=.65,Color=ctx.color("F6CFA3")})
	local socket=part(template,"PlotSocket",V.new(2.9,.65,-2.8),V.new(4.15,.61,3.5),"525852",{Material=Enum.Material.DiamondPlate})
	prompt(socket,"PlotSocket","드릴 설치 / 수거","내 작업장")
	local gate=part(template,"MineGate",V.new(-3.8,1.35,.3),V.new(2.0,2.2,1.8),"705845",{Material=Enum.Material.WoodPlanks})
	part(template,"GateCap",V.new(-3.8,2.48,.3),V.new(2.2,.22,1.98),"A48861",{Material=Enum.Material.Metal,CanCollide=false})
	prompt(gate,"PlotMine","공용 갱도로","이동")
	part(template,"OreChest",V.new(5.0,.86,-2.55),V.new(1.42,1.1,1.43),"865E40",{Material=Enum.Material.WoodPlanks})
	local drill = new("Folder","DrillParts",template)
	for _, pieces in {
		{"LeftStand",1.65,1.84,.38,2.35,"67665B"},
		{"RightStand",4.15,1.84,.38,2.35,"67665B"},
		{"DrillBeam",2.9,3.07,3.04,.38,"CDA46F"},
		{"DrillBit",2.9,1.99,.87,1.41,"C4C4B9"},
	} do
		part(drill,pieces[1],V.new(pieces[2],pieces[3],-2.8),V.new(pieces[4],pieces[5],.75),pieces[6],{
			Material=Enum.Material.Metal,CanCollide=false,CanQuery=false,Transparency=1,
		})
	end

	for index=1,layout.perRing do
		local _,x,z,center=layout.slot(index)
		local site=template:Clone()
		site.Name="Plot"..index
		site:SetAttribute("PlotSlot",index)
		site:SetAttribute("OwnerUserId",0)
		site.PlotSocket:SetAttribute("PlotSlot",index)
		site.MineGate:SetAttribute("PlotSlot",index)
		local location=V.new(x,.19,z)
		local to=C.lookAt(location,V.new(0,.19,center))
		for _, piece in site:GetDescendants() do
			if piece:IsA("BasePart") then piece.CFrame=to*piece.CFrame end
		end
		site.Parent=plots
	end

	local npcs=new("Folder","TownNPCs",world)
	local function npc(id, name, role, action, hint, x, z, coat, hat)
		local model=new("Model",id,npcs)
		model:SetAttribute("NpcRole",role)
		local function body(piece,dx,y,dz,sx,sy,sz,color,material)
			return part(model,piece,V.new(x+dx,y,z+dz),V.new(sx,sy,sz),color,{
				Material=material or Enum.Material.SmoothPlastic,CanCollide=false,CanQuery=false,
			})
		end
		for _, side in {-1,1} do
			body("Boot",side*.29,.22,.09,.49,.44,.7,"3B3129")
			body("Trouser",side*.29,.85,0,.46,.95,.41,"514C44")
			body("Sleeve",side*.86,1.94,0,.37,1.03,.39,coat)
			body("Hand",side*.86,1.31,.03,.32,.29,.34,"C6936D")
		end
		local torso=body("Torso",0,1.93,0,1.24,1.16,.66,coat,Enum.Material.Fabric)
		body("Pocket",-.31,1.98,.348,.29,.3,.035,"BAA17E",Enum.Material.Fabric)
		body("Belt",0,1.44,.348,1.09,.15,.05,"544534")
		local head=body("Head",0,2.85,0,.76,.77,.67,"D8A782")
		body("HelmetBrim",0,3.25,.03,1.03,.15,.81,hat)
		body("HelmetCrown",0,3.43,-.015,.78,.26,.69,hat)
		for _, side in {-1,1} do body("Eye",side*.16,2.91,.343,.062,.085,.025,"342822") end
		local nameplate=sign(head,name,role,"EBC79C")
		nameplate.StudsOffsetWorldSpace=V.new(0,1.35,0)
		nameplate.MaxDistance=27
		prompt(torso,action,hint,name)
		return torso
	end
	npc("OreMerchant","수린","광물상","Sell","가방 판매",-10,10.4,"62735F","BDA779")
	npc("ToolSmith","라온","장비 정비공","Upgrade","곡괭이 강화",10,10.4,"687888","B89969")
	npc("ForgeKeeper","하린","제련공","Workshop","제련 작업대",-8.9,-9,"985D46","C48A5E")
	npc("DepthWarden","도윤","갱도 감독관","Rebirth","환생 조건 보기",6.3,-12.9,"78657D","AB835D")
end

return build
