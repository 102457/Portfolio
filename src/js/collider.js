import * as THREE from 'three';

// Simple AABB horizontal collision resolver between a point (player) with radius and a mesh's bounding box.
// Returns a Vector3 push-out vector to apply to player's position (or null/zero vector if none).
export function resolveAABBCollision(playerPos, radius, mesh, playerHeight = 1.6) {
  const box = new THREE.Box3().setFromObject(mesh);
  if (!box) return new THREE.Vector3(0, 0, 0);

  // Vertical overlap test: only collide if the player's vertical span overlaps the box.
  // playerPos.y is the camera/head position; feet are at playerPos.y - playerHeight.
  const playerBottom = playerPos.y - playerHeight; // foot y
  const playerTop = playerPos.y;                   // head y

  // Quick reject: player is fully below the box bottom
  if (playerTop < box.min.y + 0.01) return new THREE.Vector3(0, 0, 0);
  // Quick reject: player feet are at or above the box top → standing on top, no sideways push
  if (playerBottom >= box.max.y - 0.01) return new THREE.Vector3(0, 0, 0);

  // Closest point on AABB to player center in XZ plane
  const closestX = Math.max(box.min.x, Math.min(playerPos.x, box.max.x));
  const closestZ = Math.max(box.min.z, Math.min(playerPos.z, box.max.z));

  const dx = playerPos.x - closestX;
  const dz = playerPos.z - closestZ;
  const distSq = dx * dx + dz * dz;

  // No overlap in XZ plane
  if (distSq > radius * radius) return new THREE.Vector3(0, 0, 0);

  const push = new THREE.Vector3(0, 0, 0);

  if (distSq === 0) {
    // Player center directly over AABB projection: pick smallest axis penetration
    const leftPen = playerPos.x - (box.min.x - radius);
    const rightPen = (box.max.x + radius) - playerPos.x;
    const frontPen = playerPos.z - (box.min.z - radius);
    const backPen = (box.max.z + radius) - playerPos.z;

    const options = [ {axis: 'x', val: -leftPen}, {axis: 'x', val: rightPen}, {axis: 'z', val: -frontPen}, {axis: 'z', val: backPen} ];
    let mn = options[0];
    options.forEach(o => { if (Math.abs(o.val) < Math.abs(mn.val)) mn = o; });
    if (mn.axis === 'x') push.x = mn.val; else push.z = mn.val;
    return push;
  }

  const dist = Math.sqrt(Math.max(0, distSq));
  const penetration = radius - dist;
  const nx = dx / dist;
  const nz = dz / dist;
  push.x = nx * penetration;
  push.z = nz * penetration;
  return push;
}

// Return the computed world AABB for a mesh
export function getMeshAABB(mesh) {
  return new THREE.Box3().setFromObject(mesh);
}
