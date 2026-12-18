//const gravity = 100;
const damping = 0.7;


function physicsUpdate(dt) {

    for ( const obj of EngineCore.objects ) {
        if (obj._attributes.phys.isKinematic === true) continue;

        let gravity = obj._attributes.phys.gravity;

        obj._attributes.velocity.y += gravity * dt; // gravity
        obj._attributes.transform.pos.x += obj._attributes.velocity.x * dt; //move  to new vel
        obj._attributes.transform.pos.y += obj._attributes.velocity.y * dt; //move to new vel
        CollisionsScreenBounds(obj);
    }

    CollisionsElements( EngineCore.objects );

    for ( const obj of EngineCore.objects ) {
        obj.style.left = obj._attributes.transform.pos.x + "px";
        obj.style.top = obj._attributes.transform.pos.y + "px";
        obj.style.transform = `rotate(${obj._attributes.transform.rot}rad) scale(${obj._attributes.transform.scale.x}, ${obj._attributes.transform.scale.y})`;
    }
}

function CollisionsScreenBounds(obj) {
    const bounds = getObjectCollisionBounds(obj);
    const pos = obj._attributes.transform.pos;
    const vel = obj._attributes.velocity;

    if (bounds.left < 0) {
        pos.x -= bounds.left;
        vel.x = Math.abs(vel.x) * damping;
    } else if (bounds.right > window.innerWidth) {
        pos.x -= bounds.right - window.innerWidth;
        vel.x = -Math.abs(vel.x) * damping;
    }

    if (bounds.top < 0) {
        pos.y -= bounds.top;
        vel.y = Math.abs(vel.y) * damping;
    } else if (bounds.bottom > window.innerHeight) {
        pos.y -= bounds.bottom - window.innerHeight;
        vel.y = -Math.abs(vel.y) * damping;
    }
}

function getObjectCollisionBounds( obj ) {
    const attributes = obj._attributes;
    const transform = attributes.transform;
    const baseWidth = obj.offsetWidth || obj.naturalWidth || 0;
    const baseHeight = obj.offsetHeight || obj.naturalHeight || 0;
    const width = baseWidth * Math.abs(transform.scale.x);
    const height = baseHeight * Math.abs(transform.scale.y);
    const centerX = transform.pos.x + baseWidth / 2;
    const centerY = transform.pos.y + baseHeight / 2;
    const rotation = transform.rot;
    const halfWidth = (Math.abs(Math.cos(rotation)) * width + Math.abs(Math.sin(rotation)) * height) / 2;
    const halfHeight = (Math.abs(Math.sin(rotation)) * width + Math.abs(Math.cos(rotation)) * height) / 2;
    return {centerX, centerY, halfWidth, halfHeight, left: centerX - halfWidth, right: centerX + halfWidth, top: centerY - halfHeight, bottom: centerY + halfHeight};
}

function CollisionsElements(objects) {
    if (objects.length < 2) return;

    const cellSize = 256;
    const grid = new Map();
    const bodies = objects.map((obj, index) => {
        const bounds = getObjectCollisionBounds(obj);
        const { centerX, centerY, halfWidth, halfHeight } = bounds;
        const minCellX = Math.floor(bounds.left / cellSize);
        const maxCellX = Math.floor(bounds.right / cellSize);
        const minCellY = Math.floor(bounds.top / cellSize);
        const maxCellY = Math.floor(bounds.bottom / cellSize);
        const body = { obj, index, centerX, centerY, halfWidth, halfHeight };

        if (halfWidth === 0 || halfHeight === 0) return body;

        for (let cellX = minCellX; cellX <= maxCellX; cellX++) {
            for (let cellY = minCellY; cellY <= maxCellY; cellY++) {
                const key = `${cellX},${cellY}`;
                let cell = grid.get(key);
                if (!cell) {
                    cell = [];
                    grid.set(key, cell);
                }
                cell.push(body);
            }
        }

        return body;
    });
    const checkedPairs = new Set();
    for (const cell of grid.values()) {
        for (let i = 0; i < cell.length; i++) {
            for (let j = i + 1; j < cell.length; j++) {
                const first = cell[i];
                const second = cell[j];
                const firstIndex = Math.min(first.index, second.index);
                const secondIndex = Math.max(first.index, second.index);
                const pairKey = firstIndex * objects.length + secondIndex;
                if (checkedPairs.has(pairKey)) continue;
                checkedPairs.add(pairKey);

                const deltaX = second.centerX - first.centerX;
                const deltaY = second.centerY - first.centerY;
                const overlapX = first.halfWidth + second.halfWidth - Math.abs(deltaX);
                const overlapY = first.halfHeight + second.halfHeight - Math.abs(deltaY);
                if (overlapX <= 0 || overlapY <= 0) continue;

                const resolveX = overlapX < overlapY;
                const normalX = resolveX ? (deltaX < 0 ? -1 : 1) : 0;
                const normalY = resolveX ? 0 : (deltaY < 0 ? -1 : 1);
                const penetration = resolveX ? overlapX : overlapY;
                const firstAttributes = first.obj._attributes;
                const secondAttributes = second.obj._attributes;
                const firstInverseMass = firstAttributes.phys.isKinematic ? 0 : 1;
                const secondInverseMass = secondAttributes.phys.isKinematic ? 0 : 1;
                const inverseMassTotal = firstInverseMass + secondInverseMass;
                if (inverseMassTotal === 0) continue;

                const correctionX = normalX * penetration / inverseMassTotal;
                const correctionY = normalY * penetration / inverseMassTotal;

                firstAttributes.transform.pos.x -= correctionX * firstInverseMass;
                firstAttributes.transform.pos.y -= correctionY * firstInverseMass;
                secondAttributes.transform.pos.x += correctionX * secondInverseMass;
                secondAttributes.transform.pos.y += correctionY * secondInverseMass;
                first.centerX -= correctionX * firstInverseMass;
                first.centerY -= correctionY * firstInverseMass;
                second.centerX += correctionX * secondInverseMass;
                second.centerY += correctionY * secondInverseMass;

                const relativeVelocityX = secondAttributes.velocity.x - firstAttributes.velocity.x;
                const relativeVelocityY = secondAttributes.velocity.y - firstAttributes.velocity.y;
                const velocityAlongNormal = relativeVelocityX * normalX + relativeVelocityY * normalY;
                if (velocityAlongNormal >= 0) continue;

                const impulse = -(1 + damping) * velocityAlongNormal / inverseMassTotal;
                firstAttributes.velocity.x -= impulse * normalX * firstInverseMass;
                firstAttributes.velocity.y -= impulse * normalY * firstInverseMass;
                secondAttributes.velocity.x += impulse * normalX * secondInverseMass;
                secondAttributes.velocity.y += impulse * normalY * secondInverseMass;
            }
        }
    }
}