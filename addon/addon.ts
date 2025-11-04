import { 
    SelectTargetRequestMessage,
    SelectTargetResponseMessage,
    MoveCreatureRequestMessage,
    MoveCreatureResponseMessage,
    RotateCreatureRequestMessage,
    RotateCreatureResponseMessage,
    SELECT_TARGET_REQUEST_ID,
    SELECT_TARGET_RESPONSE_ID,
    MOVE_CREATURE_REQUEST_ID,
    MOVE_CREATURE_RESPONSE_ID,
    ROTATE_CREATURE_REQUEST_ID,
    ROTATE_CREATURE_RESPONSE_ID,
    DIRECTION_FORWARD,
    DIRECTION_BACK,
    DIRECTION_LEFT,
    DIRECTION_RIGHT,
    DIRECTION_UP,
    DIRECTION_DOWN
} from "../shared/Messages";

// UI State
let mainFrame: WoWAPI.Frame | null = null;
let titleText: WoWAPI.FontString | null = null;
let targetButton: WoWAPI.Button | null = null;
let selectedLabel: WoWAPI.FontString | null = null;
let positionLabel: WoWAPI.FontString | null = null;
let orientationLabel: WoWAPI.FontString | null = null;

// Distance controls
let distanceSlider: WoWAPI.Slider | null = null;
let distanceLabel: WoWAPI.FontString | null = null;
let distanceValue: WoWAPI.FontString | null = null;

// Movement buttons
let forwardBtn: WoWAPI.Button | null = null;
let backBtn: WoWAPI.Button | null = null;
let leftBtn: WoWAPI.Button | null = null;
let rightBtn: WoWAPI.Button | null = null;
let upBtn: WoWAPI.Button | null = null;
let downBtn: WoWAPI.Button | null = null;

// Rotation controls
let rotationSlider: WoWAPI.Slider | null = null;
let rotationLabel: WoWAPI.FontString | null = null;
let rotationValue: WoWAPI.FontString | null = null;
let rotateLeftBtn: WoWAPI.Button | null = null;
let rotateRightBtn: WoWAPI.Button | null = null;

// Status display
let statusText: WoWAPI.FontString | null = null;

// Current state
let selectedCreature: {
    guid: string;
    name: string;
    entry: number;
    x: number;
    y: number;
    z: number;
    o: number;
} | null = null;

let currentDistance: number = 1.0;
let currentRotation: number = 0.1;

/**
 * Initialize the addon
 */
function Initialize() {
    CreateMainFrame();
    RegisterSlashCommands();
    RegisterMessageHandlers();
}

/**
 * Create the main UI frame
 */
function CreateMainFrame() {
    // Main frame
    mainFrame = CreateFrame("Frame", "UnitMoverFrame", UIParent);
    mainFrame.SetSize(420, 600);
    mainFrame.SetPoint("CENTER", 0, 0);
    mainFrame.SetMovable(true);
    mainFrame.EnableMouse(true);
    mainFrame.RegisterForDrag("LeftButton");
    mainFrame.Hide();

    // Set backdrop (styled like unit-move-spawn-view)
    mainFrame.SetBackdrop({
        bgFile: "Interface\\DialogFrame\\UI-DialogBox-Background",
        edgeFile: "Interface\\DialogFrame\\UI-DialogBox-Border",
        tile: true,
        tileSize: 32,
        edgeSize: 32,
        insets: { left: 11, right: 12, top: 12, bottom: 11 }
    });
    mainFrame.SetBackdropColor(0, 0, 0, 0.9);

    // Make frame draggable
    mainFrame.SetScript("OnDragStart", () => mainFrame!.StartMoving());
    mainFrame.SetScript("OnDragStop", () => mainFrame!.StopMovingOrSizing());

    // Title text
    titleText = mainFrame.CreateFontString(undefined, "OVERLAY", "GameFontHighlightLarge");
    titleText.SetPoint("TOP", 0, -15);
    titleText.SetText("Unit Mover");

    // Close button
    const closeBtn = CreateFrame("Button", undefined, mainFrame, "UIPanelCloseButton");
    closeBtn.SetPoint("TOPRIGHT", -5, -5);
    closeBtn.SetScript("OnClick", () => mainFrame!.Hide());

    let yOffset = -45;

    // Target Selection Section
    CreateTargetSection(yOffset);
    yOffset = yOffset - 110;

    // Movement Controls Section (includes distance slider + buttons)
    CreateMovementSection(yOffset);
    yOffset = yOffset - 190;

    // Rotation Controls Section
    CreateRotationSection(yOffset);
    yOffset = yOffset - 120;

    // Status Display
    CreateStatusSection(yOffset);

    // ESC key handling is done via the standard close button
}

/**
 * Create target selection section
 */
function CreateTargetSection(yOffset: number) {
    // Get Target button
    targetButton = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    targetButton.SetSize(120, 30);
    targetButton.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset);
    targetButton.SetText("Get Target");
    targetButton.SetScript("OnClick", () => OnGetTargetClicked());

    const buttonText = targetButton.GetFontString();
    if (buttonText) {
        buttonText.SetFont("Fonts\\FRIZQT__.TTF", 12, "");
    }

    // Selected creature label
    selectedLabel = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontNormal");
    selectedLabel.SetPoint("TOP", targetButton, "BOTTOM", 0, -5);
    selectedLabel.SetText("No creature selected");
    selectedLabel.SetTextColor(0.7, 0.7, 0.7, 1);

    // Position label
    positionLabel = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontNormalSmall");
    positionLabel.SetPoint("TOP", selectedLabel, "BOTTOM", 0, -3);
    positionLabel.SetText("");

    // Orientation label
    orientationLabel = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontNormalSmall");
    orientationLabel.SetPoint("TOP", positionLabel, "BOTTOM", 0, -3);
    orientationLabel.SetText("");
}

/**
 * Create movement controls section (includes distance slider + buttons)
 */
function CreateMovementSection(yOffset: number) {
    // Section separator line
    const separator2 = mainFrame!.CreateTexture(undefined, "ARTWORK");
    separator2.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset + 10);
    separator2.SetSize(360, 1);
    separator2.SetTexture(0.5, 0.5, 0.5, 0.5);

    // Section label
    const moveLabel = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontNormalLarge");
    moveLabel.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset);
    moveLabel.SetText("Movement Controls");
    moveLabel.SetTextColor(1, 0.82, 0, 1); // Gold color

    yOffset = yOffset - 20;

    // Movement distance sublabel
    distanceLabel = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontNormal");
    distanceLabel.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset);
    distanceLabel.SetText("Movement Distance");

    yOffset = yOffset - 20;

    // Distance slider
    distanceSlider = CreateFrame("Slider", "UnitMoverDistanceSlider", mainFrame!, "OptionsSliderTemplate");
    distanceSlider.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset);
    distanceSlider.SetSize(280, 20);
    distanceSlider.SetMinMaxValues(0.1, 10.0);
    distanceSlider.SetValue(1.0);
    distanceSlider.SetValueStep(0.1);

    // Slider labels
    const sliderLow = (distanceSlider as any).Low;
    const sliderHigh = (distanceSlider as any).High;
    if (sliderLow) sliderLow.SetText("0.1");
    if (sliderHigh) sliderHigh.SetText("10.0");

    // Value display
    distanceValue = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontHighlight");
    distanceValue.SetPoint("TOP", distanceSlider, "BOTTOM", 0, 0);
    distanceValue.SetText("1.0 yards");

    distanceSlider.SetScript("OnValueChanged", (self, value) => {
        currentDistance = value;
        const rounded = Math.floor(value * 10 + 0.5) / 10;
        distanceValue!.SetText(`${rounded} yards`);
    });

    yOffset = yOffset - 40;

    const buttonWidth = 80;
    const buttonHeight = 30;
    const spacing = 5;

    // Forward button (top center)
    forwardBtn = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    forwardBtn.SetSize(buttonWidth, buttonHeight);
    forwardBtn.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset);
    forwardBtn.SetText("Forward");
    forwardBtn.SetScript("OnClick", () => MoveCreature(DIRECTION_FORWARD));
    SetButtonEnabled(forwardBtn, false);

    // Second row: Left, Back, Right
    const row2Y = yOffset - buttonHeight - spacing;

    leftBtn = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    leftBtn.SetSize(buttonWidth, buttonHeight);
    leftBtn.SetPoint("TOP", mainFrame!, "TOP", -(buttonWidth + spacing), row2Y);
    leftBtn.SetText("Left");
    leftBtn.SetScript("OnClick", () => MoveCreature(DIRECTION_LEFT));
    SetButtonEnabled(leftBtn, false);

    backBtn = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    backBtn.SetSize(buttonWidth, buttonHeight);
    backBtn.SetPoint("TOP", mainFrame!, "TOP", 0, row2Y);
    backBtn.SetText("Back");
    backBtn.SetScript("OnClick", () => MoveCreature(DIRECTION_BACK));
    SetButtonEnabled(backBtn, false);

    rightBtn = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    rightBtn.SetSize(buttonWidth, buttonHeight);
    rightBtn.SetPoint("TOP", mainFrame!, "TOP", (buttonWidth + spacing), row2Y);
    rightBtn.SetText("Right");
    rightBtn.SetScript("OnClick", () => MoveCreature(DIRECTION_RIGHT));
    SetButtonEnabled(rightBtn, false);

    // Third row: Up, Down
    const row3Y = row2Y - buttonHeight - spacing;

    upBtn = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    upBtn.SetSize(buttonWidth, buttonHeight);
    upBtn.SetPoint("TOP", mainFrame!, "TOP", -(buttonWidth / 2 + spacing / 2), row3Y);
    upBtn.SetText("Up");
    upBtn.SetScript("OnClick", () => MoveCreature(DIRECTION_UP));
    SetButtonEnabled(upBtn, false);

    downBtn = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    downBtn.SetSize(buttonWidth, buttonHeight);
    downBtn.SetPoint("TOP", mainFrame!, "TOP", (buttonWidth / 2 + spacing / 2), row3Y);
    downBtn.SetText("Down");
    downBtn.SetScript("OnClick", () => MoveCreature(DIRECTION_DOWN));
    SetButtonEnabled(downBtn, false);
}

/**
 * Create rotation controls section
 */
function CreateRotationSection(yOffset: number) {
    // Section separator line
    const separator3 = mainFrame!.CreateTexture(undefined, "ARTWORK");
    separator3.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset + 10);
    separator3.SetSize(360, 1);
    separator3.SetTexture(0.5, 0.5, 0.5, 0.5);

    // Section label
    rotationLabel = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontNormalLarge");
    rotationLabel.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset);
    rotationLabel.SetText("Rotation Controls");
    rotationLabel.SetTextColor(1, 0.82, 0, 1); // Gold color

    yOffset = yOffset - 20;

    // Rotation amount sublabel
    const rotAmountLabel = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontNormal");
    rotAmountLabel.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset);
    rotAmountLabel.SetText("Rotation Amount");

    yOffset = yOffset - 20;

    // Rotation slider (max 120 degrees = 2.094 radians)
    const MAX_ROTATION_RADIANS = 2.094; // 120 degrees
    
    rotationSlider = CreateFrame("Slider", "UnitMoverRotationSlider", mainFrame!, "OptionsSliderTemplate");
    rotationSlider.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset);
    rotationSlider.SetSize(280, 20);
    rotationSlider.SetMinMaxValues(0.01, MAX_ROTATION_RADIANS);
    rotationSlider.SetValue(0.1);
    rotationSlider.SetValueStep(0.01);

    // Slider labels
    const sliderLow = (rotationSlider as any).Low;
    const sliderHigh = (rotationSlider as any).High;
    if (sliderLow) sliderLow.SetText("1°");
    if (sliderHigh) sliderHigh.SetText("120°");

    // Value display
    rotationValue = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontHighlight");
    rotationValue.SetPoint("TOP", rotationSlider, "BOTTOM", 0, 0);
    
    const initialDegrees = 0.1 * (180 / Math.PI);
    const initialRounded = Math.floor(initialDegrees * 10 + 0.5) / 10;
    rotationValue.SetText(`${0.1} rad (${initialRounded} deg)`);

    rotationSlider.SetScript("OnValueChanged", (self, value) => {
        currentRotation = value;
        const degrees = value * (180 / Math.PI);
        const roundedDeg = Math.floor(degrees * 10 + 0.5) / 10;
        const roundedRad = Math.floor(value * 100 + 0.5) / 100;
        rotationValue!.SetText(`${roundedRad} rad (${roundedDeg} deg)`);
    });

    // Rotation buttons
    yOffset = yOffset - 40;
    const buttonY = yOffset;

    rotateLeftBtn = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    rotateLeftBtn.SetSize(120, 30);
    rotateLeftBtn.SetPoint("TOP", mainFrame!, "TOP", -65, buttonY);
    rotateLeftBtn.SetText("Rotate Left");
    rotateLeftBtn.SetScript("OnClick", () => RotateCreature(-currentRotation));
    SetButtonEnabled(rotateLeftBtn, false);

    rotateRightBtn = CreateFrame("Button", undefined, mainFrame!, "UIPanelButtonTemplate");
    rotateRightBtn.SetSize(120, 30);
    rotateRightBtn.SetPoint("TOP", mainFrame!, "TOP", 65, buttonY);
    rotateRightBtn.SetText("Rotate Right");
    rotateRightBtn.SetScript("OnClick", () => RotateCreature(currentRotation));
    SetButtonEnabled(rotateRightBtn, false);
}

/**
 * Create status display section
 */
function CreateStatusSection(yOffset: number) {
    // Section separator line
    const separator4 = mainFrame!.CreateTexture(undefined, "ARTWORK");
    separator4.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset + 5);
    separator4.SetSize(360, 1);
    separator4.SetTexture(0.5, 0.5, 0.5, 0.5);

    statusText = mainFrame!.CreateFontString(undefined, "OVERLAY", "GameFontNormal");
    statusText.SetPoint("TOP", mainFrame!, "TOP", 0, yOffset - 10);
    statusText.SetText("Status: Ready");
    statusText.SetTextColor(0.5, 0.8, 0.5, 1);
}

/**
 * Register slash commands
 */
function RegisterSlashCommands() {
    (globalThis as any).SLASH_UNITMOVER1 = "/unitmove";
    (globalThis as any).SLASH_UNITMOVER2 = "/um";
    
    (globalThis as any).SlashCmdList["UNITMOVER"] = () => {
        if (mainFrame!.IsShown()) {
            mainFrame!.Hide();
        } else {
            mainFrame!.Show();
        }
    };
}

/**
 * Register message handlers
 */
function RegisterMessageHandlers() {
    // Handle select target response
    OnCustomPacket(SELECT_TARGET_RESPONSE_ID, (pkt) => {
        const response = new SelectTargetResponseMessage();
        response.read(pkt);
        
        if (response.isSuccess()) {
            selectedCreature = {
                guid: response.creatureGUID,
                name: response.creatureName,
                entry: response.creatureEntry,
                x: response.currentX,
                y: response.currentY,
                z: response.currentZ,
                o: response.currentO
            };
            
            UpdateUIForSelectedCreature();
            SetStatus(response.message, true);
        } else {
            selectedCreature = null;
            UpdateUIForSelectedCreature();
            SetStatus(response.message, false);
        }
    });

    // Handle move creature response
    OnCustomPacket(MOVE_CREATURE_RESPONSE_ID, (pkt) => {
        const response = new MoveCreatureResponseMessage();
        response.read(pkt);
        
        if (response.isSuccess() && selectedCreature) {
            selectedCreature.x = response.newX;
            selectedCreature.y = response.newY;
            selectedCreature.z = response.newZ;
            UpdatePositionDisplay();
            SetStatus(response.message, true);
        } else {
            SetStatus(response.message, false);
        }
    });

    // Handle rotate creature response
    OnCustomPacket(ROTATE_CREATURE_RESPONSE_ID, (pkt) => {
        const response = new RotateCreatureResponseMessage();
        response.read(pkt);
        
        if (response.isSuccess() && selectedCreature) {
            selectedCreature.o = response.newO;
            UpdateOrientationDisplay();
            SetStatus(response.message, true);
        } else {
            SetStatus(response.message, false);
        }
    });
}

/**
 * Handle Get Target button click
 */
function OnGetTargetClicked() {
    const targetGUID = UnitGUID("target");
    
    if (!targetGUID || targetGUID === "") {
        SetStatus("No target selected", false);
        return;
    }

    // Check if target is a player
    if (UnitIsPlayer("target")) {
        SetStatus("Target is a player, not a creature", false);
        return;
    }

    // Send request to server
    const request = new SelectTargetRequestMessage(targetGUID);
    request.write().Send();
    
    SetStatus("Requesting target info...", true);
}

/**
 * Move creature in specified direction
 */
function MoveCreature(direction: number) {
    if (!selectedCreature) {
        SetStatus("No creature selected", false);
        return;
    }

    const request = new MoveCreatureRequestMessage(selectedCreature.guid, direction, currentDistance);
    request.write().Send();
    
    const directionNames = ["forward", "back", "left", "right", "up", "down"];
    const dirName = directionNames[direction];
    const distRounded = Math.floor(currentDistance * 10 + 0.5) / 10;
    SetStatus(`Moving ${dirName} ${distRounded} yards...`, true);
}

/**
 * Rotate creature by specified amount
 */
function RotateCreature(amount: number) {
    if (!selectedCreature) {
        SetStatus("No creature selected", false);
        return;
    }

    const request = new RotateCreatureRequestMessage(selectedCreature.guid, amount);
    request.write().Send();
    
    const degrees = amount * (180 / Math.PI);
    const roundedDeg = Math.floor(degrees * 10 + 0.5) / 10;
    const direction = amount > 0 ? "right" : "left";
    SetStatus(`Rotating ${direction} ${Math.abs(roundedDeg)} degrees...`, true);
}

/**
 * Update UI when a creature is selected or deselected
 */
function UpdateUIForSelectedCreature() {
    const hasCreature = selectedCreature !== null;
    
    // Update labels
    if (hasCreature) {
        selectedLabel!.SetText(`Selected: ${selectedCreature!.name} (Entry: ${selectedCreature!.entry})`);
        selectedLabel!.SetTextColor(0.5, 1, 0.5, 1);
        UpdatePositionDisplay();
        UpdateOrientationDisplay();
    } else {
        selectedLabel!.SetText("No creature selected");
        selectedLabel!.SetTextColor(0.7, 0.7, 0.7, 1);
        positionLabel!.SetText("");
        orientationLabel!.SetText("");
    }
    
    // Enable/disable buttons
    SetButtonEnabled(forwardBtn!, hasCreature);
    SetButtonEnabled(backBtn!, hasCreature);
    SetButtonEnabled(leftBtn!, hasCreature);
    SetButtonEnabled(rightBtn!, hasCreature);
    SetButtonEnabled(upBtn!, hasCreature);
    SetButtonEnabled(downBtn!, hasCreature);
    SetButtonEnabled(rotateLeftBtn!, hasCreature);
    SetButtonEnabled(rotateRightBtn!, hasCreature);
}

/**
 * Update position display
 */
function UpdatePositionDisplay() {
    if (!selectedCreature) return;
    
    const x = Math.floor(selectedCreature.x * 10 + 0.5) / 10;
    const y = Math.floor(selectedCreature.y * 10 + 0.5) / 10;
    const z = Math.floor(selectedCreature.z * 10 + 0.5) / 10;
    
    positionLabel!.SetText(`Position: ${x}, ${y}, ${z}`);
}

/**
 * Update orientation display
 */
function UpdateOrientationDisplay() {
    if (!selectedCreature) return;
    
    const radians = Math.floor(selectedCreature.o * 100 + 0.5) / 100;
    const degrees = selectedCreature.o * (180 / Math.PI);
    const degRounded = Math.floor(degrees * 10 + 0.5) / 10;
    
    orientationLabel!.SetText(`Orientation: ${radians} rad (${degRounded} deg)`);
}

/**
 * Set status message
 */
function SetStatus(message: string, success: boolean) {
    if (!statusText) return;
    
    statusText.SetText(`Status: ${message}`);
    if (success) {
        statusText.SetTextColor(0.5, 0.8, 0.5, 1);
    } else {
        statusText.SetTextColor(1, 0.3, 0.3, 1);
    }
}

/**
 * Enable or disable a button
 */
function SetButtonEnabled(button: WoWAPI.Button, enabled: boolean) {
    if (enabled) {
        button.Enable();
    } else {
        button.Disable();
    }
}

// Initialize on load
Initialize();
