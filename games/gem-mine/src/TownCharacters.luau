local function build(ctx, world)
	local V, C, Enum = ctx.Vector3,ctx.CFrame,ctx.Enum
	local new, part, sign, prompt = ctx.new,ctx.part,ctx.sign,ctx.prompt
	local staff = new("Folder","TownNPCs",world)

	local function npc(spec)
		local body = new("Model",spec.key,staff)
		body:SetAttribute("NpcRole",spec.role)
		local pose = C.new(spec.x,.09,spec.z) * C.Angles(0,math.rad(spec.turn),0)
		local skin, shirt = spec.skin,spec.wardrobe
		local s=spec.size
		local function solid(name,x,y,z,sx,sy,sz,hex,extra,rotation)
			local props=extra or {}
			props.CanCollide,props.CanQuery,props.CanTouch=false,false,false
			return part(body,name,pose*C.new(x*s,y*s,z*s)*(rotation or C.new()),V.new(sx*s,sy*s,sz*s),hex,props)
		end
		local function round(name,x,y,z,sx,sy,sz,hex,material)
			return solid(name,x,y,z,sx,sy,sz,hex,{Shape=Enum.PartType.Ball,Material=material})
		end
		local function metal(name,x,y,z,sx,sy,sz,hex,rotation)
			return solid(name,x,y,z,sx,sy,sz,hex,{Material=Enum.Material.Metal},rotation)
		end
		local function limb(name,from,to,width,depth,hex)
			local mid=(from+to)*.5
			local cf=pose*C.lookAt(mid*s,to*s)*C.Angles(math.pi*.5,0,0)
			return part(body,name,cf,V.new(width*s,(to-from).Magnitude*s,depth*s),hex,{
				Material=Enum.Material.Fabric,CanCollide=false,CanQuery=false,CanTouch=false,
			})
		end

		for _, side in {-1,1} do
			solid("BootSole",.37*side,.13,.16,.62,.20,.91,"302C26",{Material=Enum.Material.Rubber})
			solid("LeatherBoot",.37*side,.39,.09,.57,.52,.78,"604B35",{Material=Enum.Material.Leather})
			metal("BootToe",.37*side,.32,.39,.52,.31,.29,"716D5B")
			solid("Trouser",.37*side,1.16,-.018,.55,1.37,.56,spec.trousers,{Material=Enum.Material.Fabric})
			solid("TrouserSeam",.6*side,1.17,.269,.055,.86,.04,"A3A18A",{Material=Enum.Material.Fabric})
		end
		local torso=solid("Torso",0,2.45,0,1.47,1.34,.81,shirt,{Material=Enum.Material.Fabric})
		solid("Collar",0,3.16,.02,.82,.2,.62,spec.trim,{Material=Enum.Material.Fabric})
		solid("Belt",0,1.81,.05,1.51,.18,.84,"51422F",{Material=Enum.Material.Leather})
		metal("Buckle",0,1.82,.497,.28,.2,.054,"CEAE72")
		for _, side in {-1,1} do
			local raised=side==-1
			local shoulder=V.new(side*.87,2.98,.01)
			local elbow=V.new(side*1.03,raised and 2.3 or 2.31,.05)
			local hand=V.new(side*(raised and .97 or 1.1),raised and 2.36 or 1.79,raised and .71 or .15)
			limb("UpperSleeve",shoulder,elbow,.42,.52,shirt)
			limb("RolledSleeve",elbow,hand,.36,.41,spec.trim)
			round("WorkGlove",hand.X,hand.Y,hand.Z,.34,.34,.31,spec.gloves,Enum.Material.Leather)
			solid("HoodStrap",side*.43,2.52,.417,.13,1.11,.055,spec.trim,{Material=Enum.Material.Fabric},
				C.Angles(0,0,side*.09))
		end
		solid("ChestPocket",.28,2.36,.442,.37,.4,.11,spec.trim,{Material=Enum.Material.Fabric})
		metal("RoleBadge",-.26,2.77,.445,.29,.22,.057,spec.badge)
		local head=round("Head",0,3.79,.025,1.15,1.24,1.03,skin,Enum.Material.SmoothPlastic)
		for _, side in {-1,1} do
			round("Ear",side*.52,3.72,.025,.19,.27,.225,skin)
			round("Eye",side*.189,3.88,.506,.132,.169,.036,"302923")
			round("EyeGlint",side*.189+.018,3.918,.524,.032,.033,.014,"FFEDC9")
			solid("Brow",side*.186,4.01,.491,.17,.052,.033,"563B2A",nil,C.Angles(0,0,(-side*.1)+spec.brow))
			round("PaintedCheek",side*.355,3.712,.422,.117,.057,.018,spec.cheek)
		end
		round("Smile",0,3.655,.539,.193,.066,.028,"634438")
		if spec.goggles then
			for _, side in {-1,1} do
				local nx=side*.24
				solid("GoggleRim",nx,3.88,.482,.43,.35,.111,"6A5847",{Material=Enum.Material.Metal})
				solid("SafetyLens",nx,3.88,.546,.31,.244,.04,"BCDAAB",{Material=Enum.Material.Glass,Transparency=.47})
			end
			metal("GoggleBridge",0,3.9,.547,.13,.067,.05,"897A5D")
		end
		solid("HelmetBrim",0,4.29,.08,.133,1.548,1.46,spec.helmet,{
			Shape=Enum.PartType.Cylinder,Material=Enum.Material.SmoothPlastic,
		},C.Angles(0,0,math.pi*.5))
		round("Helmet",0,4.38,-.018,1.38,.57,1.29,spec.helmet)
		solid("HelmetStripe",0,4.524,.449,.186,.112,.103,spec.badge)
		if spec.key=="DepthWarden" or spec.key=="ToolSmith" then
			metal("HeadlampCase",0,4.369,.64,.42,.249,.188,"585B46")
			solid("HeadlampGlass",0,4.369,.748,.276,.156,.049,"F7C77F",{Material=Enum.Material.Neon})
		end

		if spec.key=="OreMerchant" then
			solid("SampleBox",-1.06,2.15,.93,.77,.39,.64,"896C47",{Material=Enum.Material.WoodPlanks})
			for index=1,3 do
				metal("OreSample",-1.43+.16*index,2.44,.922,.14,.29,.19,index==2 and "BE99D0" or "8DC2A1",
					C.Angles(.14,index*.7,.26))
			end
		elseif spec.key=="ForgeKeeper" then
			metal("TongsTop",-.96,2.43,.9,.098,.81,.1,"B1A891",C.Angles(.3,0,.62))
			metal("TongsBottom",-1.06,2.43,.9,.092,.81,.1,"C9BAA0",C.Angles(.3,0,.35))
		elseif spec.key=="DepthWarden" then
			solid("LanternHandle",-1.01,2.44,.94,.307,.34,.058,"4B4E3F")
			metal("LanternBase",-1.01,2.01,.94,.47,.133,.42,"A18B5C")
			solid("LanternGlow",-1.01,2.19,.94,.32,.36,.31,"F4C67C",{Material=Enum.Material.Neon})
			metal("LanternTop",-1.01,2.4,.94,.43,.14,.43,"6C5C48")
		else
			metal("WrenchHandle",-1.06,2.45,.91,.12,.83,.11,"A9BAAF",C.Angles(.18,0,-.52))
			metal("WrenchHead",-.85,2.88,.91,.31,.22,.15,"C2CCC0",C.Angles(.18,0,-.52))
		end

		local nameplate=sign(head,spec.name,spec.role,"F0CE9D")
		nameplate.StudsOffsetWorldSpace=V.new(0,1.54,0)
		nameplate.MaxDistance=27
		prompt(torso,spec.action,spec.hint,spec.name)
	end

	for _, spec in ipairs({
		{key="OreMerchant",name="수린",role="광물상",action="Sell",hint="가방 판매",x=-10,z=10.6,turn=-13,size=.97,
			wardrobe="5F9D84",trim="A8A480",trousers="424C42",skin="DEA57E",cheek="D59177",gloves="795F43",helmet="B89B67",badge="E4CEA3",brow=.02},
		{key="ToolSmith",name="라온",role="장비 정비공",action="Upgrade",hint="곡괭이 강화",x=10,z=10.6,turn=12,size=1.04,
			wardrobe="4D88A5",trim="A6AB86",trousers="455958",skin="DFB48D",cheek="D99A78",gloves="6E6349",helmet="CF9F50",badge="F4CD77",brow=.08},
		{key="ForgeKeeper",name="하린",role="제련공",action="Workshop",hint="제련 작업대",x=-8.9,z=-9,turn=-8,size=.98,goggles=true,
			wardrobe="AF684C",trim="D6A376",trousers="584D41",skin="C69572",cheek="BF846B",gloves="7D5143",helmet="936448",badge="D5B58D",brow=-.067},
		{key="DepthWarden",name="도윤",role="갱도 감독관",action="Rebirth",hint="환생 조건 보기",x=6.3,z=-12.9,turn=9,size=1.08,
			wardrobe="647790",trim="A8A78C",trousers="464E4F",skin="E5B990",cheek="D6A080",gloves="705743",helmet="BA8F59",badge="DCC084",brow=.05},
	}) do
		npc(spec)
	end
end

return build
