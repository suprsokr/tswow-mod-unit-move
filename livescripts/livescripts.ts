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

// Store creature references for quick lookup
// Key: GUID string, Value: TSCreature reference
const creatureCache = new Map<string, TSCreature>();

/**
 * Main entry point for livescripts
 */
export function Main(events: TSEvents) {
    // Handle target selection
    HandleSelectTarget(events);
    
    // Handle movement
    HandleMoveCreature(events);
    
    // Handle rotation
    HandleRotateCreature(events);
    
    // Cache creatures for faster lookup
    CacheCreatures(events);
}

/**
 * Cache creature references on spawn for faster lookups
 */
function CacheCreatures(events: TSEvents) {
    events.Creature.OnJustAppeared((creature) => {
        const guid = creature.GetGUID().toString();
        const lowGuid = creature.GetGUIDLow().toString();
        creatureCache.set(guid, creature);
        creatureCache.set(lowGuid, creature);
    });

    events.Creature.OnDespawn((creature) => {
        const guid = creature.GetGUID().toString();
        const lowGuid = creature.GetGUIDLow().toString();
        creatureCache.delete(guid);
        creatureCache.delete(lowGuid);
    });
}

/**
 * Find creature by GUID string (server format)
 * Searches through all creatures in the player's map if not in cache
 */
function FindCreatureByGUID(guid: string, player: TSPlayer): TSCreature | null {
    // Try cache first
    let cached = creatureCache.get(guid);
    if (cached && cached.IsInWorld()) {
        return cached;
    }
    
    // Remove stale cache entry
    creatureCache.delete(guid);
    
    // Fallback: Search through all creatures in player's map
    const map = player.GetMap();
    const creatures = map.GetCreatures();
    
    for (let i = 0; i < creatures.length; i++) {
        const creature = creatures[i];
        const creatureGuid = creature.GetGUID().toString();
        
        if (creatureGuid === guid) {
            // Add to cache for next time
            creatureCache.set(guid, creature);
            return creature;
        }
    }
    
    return null;
}

/**
 * Handle select target requests from client
 */
function HandleSelectTarget(events: TSEvents) {
    events.CustomPacket.OnReceive(SELECT_TARGET_REQUEST_ID, (opcode, packet, player) => {
        // GM check (rank > 0)
        if (player.GetGMRank() <= 0) {
            const response = new SelectTargetResponseMessage();
            response.success = 0;
            response.message = "Unit Mover requires GM privileges";
            response.write().SendToPlayer(player);
            return;
        }

        const request = new SelectTargetRequestMessage();
        request.read(packet);

        const targetGUID = request.targetGUID;

        // Validate GUID format
        if (!targetGUID || targetGUID.length === 0) {
            const response = new SelectTargetResponseMessage();
            response.success = 0;
            response.message = "No target selected";
            response.write().SendToPlayer(player);
            return;
        }

        // BETTER APPROACH: Get player's current target directly
        // This avoids GUID format issues entirely
        const target = player.GetSelection();
        
        if (!target) {
            const response = new SelectTargetResponseMessage();
            response.success = 0;
            response.message = "No target selected (server check)";
            response.write().SendToPlayer(player);
            return;
        }
        
        // Check if target is a creature
        const creature = target.ToCreature();
        if (!creature) {
            const response = new SelectTargetResponseMessage();
            response.success = 0;
            response.message = "Target is not a creature";
            response.write().SendToPlayer(player);
            return;
        }

        // Get server-side GUID for future operations
        const serverGUID = creature.GetGUID().toString();

        // Add to cache for future operations (move/rotate)
        creatureCache.set(serverGUID, creature);

        // Get creature info
        const response = new SelectTargetResponseMessage();
        response.success = 1;
        response.message = "Target selected successfully";
        response.creatureName = creature.GetName();
        response.creatureEntry = creature.GetEntry();
        response.creatureGUID = serverGUID; // Use server GUID for future operations
        response.currentX = creature.GetX();
        response.currentY = creature.GetY();
        response.currentZ = creature.GetZ();
        response.currentO = creature.GetO();
        
        response.write().SendToPlayer(player);
    });
}

/**
 * Handle move creature requests from client
 */
function HandleMoveCreature(events: TSEvents) {
    events.CustomPacket.OnReceive(MOVE_CREATURE_REQUEST_ID, (opcode, packet, player) => {
        // GM check (rank > 0)
        if (player.GetGMRank() <= 0) {
            const response = new MoveCreatureResponseMessage();
            response.success = 0;
            response.message = "Unit Mover requires GM privileges";
            response.write().SendToPlayer(player);
            return;
        }

        const request = new MoveCreatureRequestMessage();
        request.read(packet);

        // Find the creature
        const creature = FindCreatureByGUID(request.creatureGUID, player);
        
        if (!creature) {
            const response = new MoveCreatureResponseMessage();
            response.success = 0;
            response.message = "Creature not found";
            response.write().SendToPlayer(player);
            return;
        }

        // Get current position and orientation
        const currentX = creature.GetX();
        const currentY = creature.GetY();
        const currentZ = creature.GetZ();
        const currentO = creature.GetO();
        
        // Calculate new position based on direction and distance
        let newX = currentX;
        let newY = currentY;
        let newZ = currentZ;
        
        const distance = request.distance;
        const map = creature.GetMap();
        
        if (request.direction === DIRECTION_FORWARD) {
            // Forward: Move in facing direction
            newX = currentX + distance * Math.cos(currentO);
            newY = currentY + distance * Math.sin(currentO);
            // Get ground height at new position
            newZ = map.GetHeight(newX, newY, creature.GetPhaseMask());
        } else if (request.direction === DIRECTION_BACK) {
            // Back: Move opposite of facing direction
            newX = currentX - distance * Math.cos(currentO);
            newY = currentY - distance * Math.sin(currentO);
            // Get ground height at new position
            newZ = map.GetHeight(newX, newY, creature.GetPhaseMask());
        } else if (request.direction === DIRECTION_LEFT) {
            // Left: Move perpendicular to facing direction (90 degrees left)
            const leftAngle = currentO - (Math.PI / 2);
            newX = currentX + distance * Math.cos(leftAngle);
            newY = currentY + distance * Math.sin(leftAngle);
            // Get ground height at new position
            newZ = map.GetHeight(newX, newY, creature.GetPhaseMask());
        } else if (request.direction === DIRECTION_RIGHT) {
            // Right: Move perpendicular to facing direction (90 degrees right)
            const rightAngle = currentO + (Math.PI / 2);
            newX = currentX + distance * Math.cos(rightAngle);
            newY = currentY + distance * Math.sin(rightAngle);
            // Get ground height at new position
            newZ = map.GetHeight(newX, newY, creature.GetPhaseMask());
        } else if (request.direction === DIRECTION_UP) {
            // Up: Increase Z coordinate (manual vertical movement)
            newZ = currentZ + distance;
        } else if (request.direction === DIRECTION_DOWN) {
            // Down: Decrease Z coordinate (manual vertical movement)
            newZ = currentZ - distance;
        }
        
        // Move the creature
        creature.NearTeleport(newX, newY, newZ, currentO);
        
        // Send response
        const response = new MoveCreatureResponseMessage();
        response.success = 1;
        response.message = "Creature moved successfully";
        response.newX = newX;
        response.newY = newY;
        response.newZ = newZ;
        response.write().SendToPlayer(player);
    });
}

/**
 * Handle rotate creature requests from client
 */
function HandleRotateCreature(events: TSEvents) {
    events.CustomPacket.OnReceive(ROTATE_CREATURE_REQUEST_ID, (opcode, packet, player) => {
        // GM check (rank > 0)
        if (player.GetGMRank() <= 0) {
            const response = new RotateCreatureResponseMessage();
            response.success = 0;
            response.message = "Unit Mover requires GM privileges";
            response.write().SendToPlayer(player);
            return;
        }

        const request = new RotateCreatureRequestMessage();
        request.read(packet);

        // Find the creature
        const creature = FindCreatureByGUID(request.creatureGUID, player);
        
        if (!creature) {
            const response = new RotateCreatureResponseMessage();
            response.success = 0;
            response.message = "Creature not found";
            response.write().SendToPlayer(player);
            return;
        }

        // Get current position and orientation
        const currentX = creature.GetX();
        const currentY = creature.GetY();
        const currentO = creature.GetO();
        
        // Get proper ground height at current position
        const map = creature.GetMap();
        const groundZ = map.GetHeight(currentX, currentY, creature.GetPhaseMask());
        
        // Calculate new orientation
        let newO = currentO + request.amount;
        
        // Normalize to 0-2π range
        const TWO_PI = 2 * Math.PI;
        while (newO < 0) {
            newO = newO + TWO_PI;
        }
        while (newO >= TWO_PI) {
            newO = newO - TWO_PI;
        }
        
        // Rotate the creature in place (keep same X, Y, but use ground Z)
        creature.NearTeleport(currentX, currentY, groundZ, newO);
        
        // Send response
        const response = new RotateCreatureResponseMessage();
        response.success = 1;
        response.message = "Creature rotated successfully";
        response.newO = newO;
        response.write().SendToPlayer(player);
    });
}
