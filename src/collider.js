import * as THREE from 'three';

// Simple AABB horizontal collision resolver between a point (player) with radius and a mesh's bounding box.
// Returns a Vector3 push-out vector to apply to player's position (or null/zero vector if none).
export function resolveAABBCollision(playerPos, radius, mesh, playerHeight = 1.6) {
  const box = new THREE.Box3().setFromObject(mesh);
  if (!box) return new THREE.Vector3(0, 0, 0);

  // Vertical overlap test: only consider collisions if player's vertical span overlaps the box
  const playerBottom = playerPos.y - playerHeight; // foot position
  const playerTop = playerPos.y; // head position (camera y)

  // quick reject if entirely above or below
  if (playerTop < box.min.y - 0.05) return new THREE.Vector3(0, 0, 0);
  if (playerBottom > box.max.y + 0.05) return new THREE.Vector3(0, 0, 0);

  // Horizontal overlap tests on X and Z (expanded by radius)
  const minX = box.min.x - radius;
  const maxX = box.max.x + radius;
  const minZ = box.min.z - radius;
  const maxZ = box.max.z + radius;

  if (playerPos.x < minX || playerPos.x > maxX || playerPos.z < minZ || playerPos.z > maxZ) {
    return new THREE.Vector3(0, 0, 0);
  }

  // Compute penetration depths on each side
  const penLeft = playerPos.x - (box.min.x - radius);
  const penRight = (box.max.x + radius) - playerPos.x;
  const penFront = playerPos.z - (box.min.z - radius);
  const penBack = (box.max.z + radius) - playerPos.z;

  // Choose smallest penetration to push out (prefer horizontal minimal movement)
  const options = [ {axis: 'x', val: -penLeft}, {axis: 'x', val: penRight}, {axis: 'z', val: -penFront}, {axis: 'z', val: penBack} ];
  let min = options[0];
  options.forEach(o => { if (Math.abs(o.val) < Math.abs(min.val)) min = o; });

  const push = new THREE.Vector3(0, 0, 0);
  if (min.axis === 'x') push.x = min.val;
  else push.z = min.val;
  return push;
}

// Return the computed world AABB for a mesh
export function getMeshAABB(mesh) {
  return new THREE.Box3().setFromObject(mesh);
}
