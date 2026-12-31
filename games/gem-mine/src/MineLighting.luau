local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local player = Players.LocalPlayer
local colors = {
	Color3.fromRGB(255, 213, 154),
	Color3.fromRGB(224, 217, 255),
	Color3.fromRGB(255, 177, 109),
}
local grades = {
	Color3.fromRGB(255, 243, 220),
	Color3.fromRGB(234, 228, 255),
	Color3.fromRGB(255, 229, 196),
}

local emitter = Instance.new("Part")
emitter.Name = "LocalMineLamp"
emitter.Size = Vector3.new(.1,.1,.1)
emitter.Anchored = true
emitter.Transparency = 1
emitter.CanCollide, emitter.CanQuery, emitter.CanTouch = false, false, false
emitter.Parent = workspace

local beam = Instance.new("SpotLight")
beam.Name = "HeadlampBeam"
beam.Face = Enum.NormalId.Front
beam.Angle = 76
beam.Range = 30
beam.Brightness = 0
beam.Parent = emitter
local spill = Instance.new("PointLight")
spill.Name = "HeadlampSpill"
spill.Range = 9
spill.Brightness = 0
spill.Parent = emitter
local tone = Instance.new("ColorCorrectionEffect")
tone.Name = "LocalMineGrade"
tone.Enabled = false

RunService:BindToRenderStep("GemMineHeadlamp",Enum.RenderPriority.Camera.Value+1,function(dt)
	local camera = workspace.CurrentCamera
	local head = player.Character and player.Character:FindFirstChild("Head")
	local underground = camera and head and head.Position.Y < -6 and (player:GetAttribute("DigMeters") or 0) > 1
	if not underground and beam.Brightness <= .02 then
		beam.Enabled, spill.Enabled, tone.Enabled = false, false, false
		return
	end
	local tier = math.clamp(player:GetAttribute("MineFloor") or 1, 1, #colors)
	local alpha = 1-math.exp(-dt*7)
	local strength = underground and 1 or 0
	beam.Enabled, spill.Enabled, tone.Enabled = true, true, camera ~= nil
	if camera then
		if tone.Parent ~= camera then tone.Parent = camera end
		if head then
			local origin = head.Position + Vector3.new(0,.27,0)
			local view = camera.CFrame
			local along = (origin-view.Position):Dot(view.LookVector)
			local point = view.Position + view.LookVector*(math.max(0,along)+26)
			emitter.CFrame = CFrame.lookAt(origin,point)
		end
	end
	beam.Color = beam.Color:Lerp(colors[tier],alpha)
	spill.Color = beam.Color
	beam.Brightness += (2.05*strength-beam.Brightness)*alpha
	spill.Brightness = beam.Brightness*.22
	tone.TintColor = tone.TintColor:Lerp(Color3.new(1,1,1):Lerp(grades[tier],strength),alpha)
	tone.Contrast += (.095*strength-tone.Contrast)*alpha
end)
