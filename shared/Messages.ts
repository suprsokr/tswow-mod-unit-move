// Message IDs - Use unique IDs that don't conflict with other modules
// unit-move-spawn-view uses 200-205, so we use 210-215
export const SELECT_TARGET_REQUEST_ID = 210;
export const SELECT_TARGET_RESPONSE_ID = 211;
export const MOVE_CREATURE_REQUEST_ID = 212;
export const MOVE_CREATURE_RESPONSE_ID = 213;
export const ROTATE_CREATURE_REQUEST_ID = 214;
export const ROTATE_CREATURE_RESPONSE_ID = 215;

// Movement direction constants
export const DIRECTION_FORWARD = 0;
export const DIRECTION_BACK = 1;
export const DIRECTION_LEFT = 2;
export const DIRECTION_RIGHT = 3;
export const DIRECTION_UP = 4;
export const DIRECTION_DOWN = 5;

/**
 * Client -> Server: Request to select current target
 */
export class SelectTargetRequestMessage {
    targetGUID: string = "";

    constructor(targetGUID: string = "") {
        this.targetGUID = targetGUID;
    }

    read(read: TSPacketRead): void {
        this.targetGUID = read.ReadString();
    }

    write(): TSPacketWrite {
        let packet = CreateCustomPacket(SELECT_TARGET_REQUEST_ID, 0);
        packet.WriteString(this.targetGUID);
        return packet;
    }
}

/**
 * Server -> Client: Response with target creature info
 */
export class SelectTargetResponseMessage {
    success: uint8 = 0; // 0 = false, 1 = true
    message: string = "";
    creatureName: string = "";
    creatureEntry: uint32 = 0;
    creatureGUID: string = "";
    currentX: float = 0;
    currentY: float = 0;
    currentZ: float = 0;
    currentO: float = 0;

    constructor() {}

    read(read: TSPacketRead): void {
        this.success = read.ReadUInt8();
        this.message = read.ReadString();
        this.creatureName = read.ReadString();
        this.creatureEntry = read.ReadUInt32();
        this.creatureGUID = read.ReadString();
        this.currentX = read.ReadFloat();
        this.currentY = read.ReadFloat();
        this.currentZ = read.ReadFloat();
        this.currentO = read.ReadFloat();
    }

    write(): TSPacketWrite {
        let packet = CreateCustomPacket(SELECT_TARGET_RESPONSE_ID, 0);
        packet.WriteUInt8(this.success);
        packet.WriteString(this.message);
        packet.WriteString(this.creatureName);
        packet.WriteUInt32(this.creatureEntry);
        packet.WriteString(this.creatureGUID);
        packet.WriteFloat(this.currentX);
        packet.WriteFloat(this.currentY);
        packet.WriteFloat(this.currentZ);
        packet.WriteFloat(this.currentO);
        return packet;
    }

    isSuccess(): boolean {
        return this.success === 1;
    }
}

/**
 * Client -> Server: Request to move creature
 */
export class MoveCreatureRequestMessage {
    creatureGUID: string = "";
    direction: uint8 = 0;
    distance: float = 0;

    constructor(creatureGUID: string = "", direction: number = 0, distance: number = 0) {
        this.creatureGUID = creatureGUID;
        this.direction = direction;
        this.distance = distance;
    }

    read(read: TSPacketRead): void {
        this.creatureGUID = read.ReadString();
        this.direction = read.ReadUInt8();
        this.distance = read.ReadFloat();
    }

    write(): TSPacketWrite {
        let packet = CreateCustomPacket(MOVE_CREATURE_REQUEST_ID, 0);
        packet.WriteString(this.creatureGUID);
        packet.WriteUInt8(this.direction);
        packet.WriteFloat(this.distance);
        return packet;
    }
}

/**
 * Server -> Client: Response after moving creature
 */
export class MoveCreatureResponseMessage {
    success: uint8 = 0;
    message: string = "";
    newX: float = 0;
    newY: float = 0;
    newZ: float = 0;

    constructor() {}

    read(read: TSPacketRead): void {
        this.success = read.ReadUInt8();
        this.message = read.ReadString();
        this.newX = read.ReadFloat();
        this.newY = read.ReadFloat();
        this.newZ = read.ReadFloat();
    }

    write(): TSPacketWrite {
        let packet = CreateCustomPacket(MOVE_CREATURE_RESPONSE_ID, 0);
        packet.WriteUInt8(this.success);
        packet.WriteString(this.message);
        packet.WriteFloat(this.newX);
        packet.WriteFloat(this.newY);
        packet.WriteFloat(this.newZ);
        return packet;
    }

    isSuccess(): boolean {
        return this.success === 1;
    }
}

/**
 * Client -> Server: Request to rotate creature
 */
export class RotateCreatureRequestMessage {
    creatureGUID: string = "";
    amount: float = 0;

    constructor(creatureGUID: string = "", amount: number = 0) {
        this.creatureGUID = creatureGUID;
        this.amount = amount;
    }

    read(read: TSPacketRead): void {
        this.creatureGUID = read.ReadString();
        this.amount = read.ReadFloat();
    }

    write(): TSPacketWrite {
        let packet = CreateCustomPacket(ROTATE_CREATURE_REQUEST_ID, 0);
        packet.WriteString(this.creatureGUID);
        packet.WriteFloat(this.amount);
        return packet;
    }
}

/**
 * Server -> Client: Response after rotating creature
 */
export class RotateCreatureResponseMessage {
    success: uint8 = 0;
    message: string = "";
    newO: float = 0;

    constructor() {}

    read(read: TSPacketRead): void {
        this.success = read.ReadUInt8();
        this.message = read.ReadString();
        this.newO = read.ReadFloat();
    }

    write(): TSPacketWrite {
        let packet = CreateCustomPacket(ROTATE_CREATURE_RESPONSE_ID, 0);
        packet.WriteUInt8(this.success);
        packet.WriteString(this.message);
        packet.WriteFloat(this.newO);
        return packet;
    }

    isSuccess(): boolean {
        return this.success === 1;
    }
}

