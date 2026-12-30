local player = game:GetService("Players").LocalPlayer
local prompts = game:GetService("ProximityPromptService")
local run = game:GetService("RunService")

local jointsByName = {
	Root = "root", RootJoint = "root",
	LeftHip = "leftHip", ["Left Hip"] = "leftHip",
	RightHip = "rightHip", ["Right Hip"] = "rightHip",
	LeftKnee = "leftKnee", RightKnee = "rightKnee",
	LeftShoulder = "leftArm", ["Left Shoulder"] = "leftArm",
	RightShoulder = "rightArm", ["Right Shoulder"] = "rightArm",
	LeftElbow = "leftElbow", RightElbow = "rightElbow",
}

local workout
local function stop()
	if not workout then return end
	for _, motor in workout.joints do
		motor.Transform = CFrame.identity
	end
	for part, pose in workout.weights do
		part.CFrame = pose
	end
	workout = nil
end

prompts.PromptButtonHoldBegan:Connect(function(prompt, who)
	if who ~= player or prompt:GetAttribute("Action") ~= "Train"
		or prompt.Parent:GetAttribute("PlotSlot") ~= player:GetAttribute("PlotSlot") or not player.Character then
		return
	end
	stop()
	workout = {
		prompt = prompt, character = player.Character, started = os.clock(),
		running = prompt:GetAttribute("Exercise") == "Treadmill", joints = {}, weights = {},
	}
	for _, item in player.Character:GetDescendants() do
		local key = jointsByName[item.Name]
		if key and item:IsA("Motor6D") then workout.joints[key] = item end
	end
	if not workout.running then
		for _, part in prompt.Parent.Parent.Equipment:GetChildren() do
			if part.Name == "WeightPlate" or part.Name == "Barbell" then
				workout.weights[part] = part.CFrame
			end
		end
	end
end)

local function endHold(prompt, who)
	if workout and workout.prompt == prompt and (who == nil or who == player) then stop() end
end
prompts.PromptButtonHoldEnded:Connect(endHold)
prompts.PromptTriggered:Connect(endHold)
prompts.PromptHidden:Connect(endHold)
player.CharacterRemoving:Connect(stop)

run.PreSimulation:Connect(function()
	if not workout then return end
	local elapsed = os.clock() - workout.started
	if not workout.prompt.Enabled or elapsed > workout.prompt.HoldDuration + .5 then
		stop()
		return
	end
	local function pose(name, angle, drop)
		local motor = workout.joints[name]
		if motor then
			motor.Transform = CFrame.new(0, drop or 0, 0) * CFrame.Angles(angle, 0, 0)
		end
	end
	if workout.running then
		local stride = math.sin(elapsed * 12)
		pose("root", -.14, math.abs(stride)*.15)
		pose("leftHip", stride*.85)
		pose("rightHip", -stride*.85)
		pose("leftKnee", math.max(0, -stride)*.8)
		pose("rightKnee", math.max(0, stride)*.8)
		pose("leftArm", -stride*.52)
		pose("rightArm", stride*.52)
		pose("leftElbow", -.9)
		pose("rightElbow", -.9)
	else
		local depth = math.sin(math.pi * math.clamp(elapsed/workout.prompt.HoldDuration, 0, 1)) ^ 2
		pose("root", -.18*depth, -.7*depth)
		pose("leftHip", -.88*depth)
		pose("rightHip", -.88*depth)
		pose("leftKnee", 1.36*depth)
		pose("rightKnee", 1.36*depth)
		pose("leftArm", -.82 - .22*depth)
		pose("rightArm", -.82 - .22*depth)
		for part, at in workout.weights do
			part.CFrame = at - Vector3.new(0, .7*depth, 0)
		end
	end
end)
