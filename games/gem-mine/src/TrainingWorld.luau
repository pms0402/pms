local function build(ctx, plot)
	local V, C, Enum = ctx.Vector3, ctx.CFrame, ctx.Enum
	local function station(key, name, benefit, action, x, duration, accent)
		local model = ctx.new("Model", key, plot)
		local mat = ctx.part(model, "Mat", V.new(x,.1,0), V.new(5.4,.2,6.8), "777968", {
			Material = Enum.Material.Slate,
		})
		local stand = ctx.part(model, "Stand", C.lookAt(V.new(x,.34,0), V.new(x,.34,-1)), V.new(2.6,.26,3.8), "363D38", {
			Material = Enum.Material.DiamondPlate,
		})
		local terminal = ctx.part(model, "Terminal", V.new(x+1.94,.86,-2.75), V.new(.85,1.3,.75), "706850", {
			Material = Enum.Material.Metal,
		})
		local sign = ctx.sign(terminal, name, benefit, accent)
		sign.StudsOffsetWorldSpace = V.new(-1.5,3.05,.6)
		sign.MaxDistance = 22
		local train = ctx.prompt(stand, "Train", action, name)
		train.HoldDuration = duration
		train.MaxActivationDistance = 5
		train.Enabled = false
		train:SetAttribute("Exercise", key)
		local buy = ctx.prompt(terminal, "BuyExercise", key == "Treadmill" and "구입 · 60코인" or "구입 · 75코인", name)
		buy.KeyboardKeyCode = Enum.KeyCode.R
		buy.GamepadKeyCode = Enum.KeyCode.ButtonY
		buy.HoldDuration = .9
		buy.MaxActivationDistance = 5
		buy:SetAttribute("Exercise", key)
		local parts = ctx.new("Folder", "Equipment", model)
		local function piece(partName, offset, size, hex, material)
			return ctx.part(parts, partName, mat.CFrame * offset, size, hex, {
				Material = material or Enum.Material.Metal,
				Transparency = 1, CanCollide = false, CanQuery = false, CanTouch = false,
			})
		end
		piece("LevelLight", C.new(1.94,1.46,-2.75), V.new(.62,.16,.59), accent, Enum.Material.Neon)
		return piece
	end

	local treadmill = station("Treadmill", "러닝머신", "이동속도 훈련", "달리기", -11, 2.4, "85CFC4")
	for _, side in {-1, 1} do
		treadmill("BeltRail", C.new(side*1.47,.38,0), V.new(.31,.42,4.5), "667972")
		treadmill("HandlePost", C.new(side*1.36,1.65,-1.52)*C.Angles(-.15,0,0), V.new(.21,2.36,.23), "475E56")
		treadmill("Handle", C.new(side*1.36,2.69,-.85), V.new(.25,.22,1.62), "344840")
	end
	for row = -4, 4 do
		treadmill("BeltTread", C.new(0,.38,row*.41), V.new(2.52,.035,.09), "7B8A80")
	end
	treadmill("Console", C.new(0,2.72,-1.55)*C.Angles(-.3,0,0), V.new(2.95,.23,.68), "7F998C")
	local display = treadmill("WideDisplay", C.new(0,2.9,-1.53)*C.Angles(-.3,0,0), V.new(2.45,.16,.53), "83C7B8")
	display:SetAttribute("MinEquipmentLevel", 3)

	local rack = station("SquatRack", "스쿼트 랙", "가방 용량 훈련", "중량 스쿼트", 11, 1.65, "E1A779")
	for _, side in {-1, 1} do
		rack("SafetyRail", C.new(side*1.76,1.38,.12), V.new(.23,.38,3.55), "927556")
		for _, z in {-1.6,1.6} do
			rack("RackUpright", C.new(side*1.76,2.23,z), V.new(.23,4.2,.25), "78654B")
		end
		for index, minimum in {1,3,6} do
			local size = 1.03 - (index-1)*.14
			local plate = rack("WeightPlate", C.new(side*(1.49+(index-1)*.25),2.95,-.65), V.new(.22,size,size), "4A5551")
			plate.Shape = Enum.PartType.Cylinder
			plate:SetAttribute("MinEquipmentLevel", minimum)
		end
	end
	local bar = rack("Barbell", C.new(0,2.95,-.65), V.new(4.3,.11,.11), "C5C5AE")
	bar.Shape = Enum.PartType.Cylinder
	rack("Crossbar", C.new(0,4.29,-1.6), V.new(3.65,.25,.24), "927556")
end

return build
