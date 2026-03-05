import * as THREE from 'three';

export function createMuseum(scene, appState) {
  const centerZ = -4;
  const halfSize = 20;
  const wallThickness = 0.5;
  const wallHeight = 3;

  // Visible museum floor
  const floorGeo = new THREE.PlaneGeometry(200, 200);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Visible museum walls
  const wallVisualMat = new THREE.MeshStandardMaterial({ color: 0xdedee8, roughness: 0.85, metalness: 0.0 });

  const wallNorthVisual = new THREE.Mesh(new THREE.BoxGeometry(halfSize * 2, wallHeight, wallThickness), wallVisualMat);
  wallNorthVisual.position.set(0, wallHeight * 0.5, centerZ - halfSize);
  wallNorthVisual.castShadow = true;
  wallNorthVisual.receiveShadow = true;
  scene.add(wallNorthVisual);

  const wallSouthVisual = new THREE.Mesh(new THREE.BoxGeometry(halfSize * 2, wallHeight, wallThickness), wallVisualMat);
  wallSouthVisual.position.set(0, wallHeight * 0.5, centerZ + halfSize);
  wallSouthVisual.castShadow = true;
  wallSouthVisual.receiveShadow = true;
  scene.add(wallSouthVisual);

  const wallWestVisual = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, halfSize * 2), wallVisualMat);
  wallWestVisual.position.set(-halfSize, wallHeight * 0.5, centerZ);
  wallWestVisual.castShadow = true;
  wallWestVisual.receiveShadow = true;
  scene.add(wallWestVisual);

  const wallEastVisual = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, halfSize * 2), wallVisualMat);
  wallEastVisual.position.set(halfSize, wallHeight * 0.5, centerZ);
  wallEastVisual.castShadow = true;
  wallEastVisual.receiveShadow = true;
  scene.add(wallEastVisual);

  // Hidden collider meshes (separate from visuals to avoid z-fighting)
  const floorCollider = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.1, 40),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  floorCollider.position.set(0, -0.05, centerZ);
  floorCollider.userData.attachable = false;
  floorCollider.userData.colliderOnly = true;
  floorCollider.visible = false;
  scene.add(floorCollider);
  appState.colliders.push(floorCollider);

  const wallNorthCollider = new THREE.Mesh(
    new THREE.BoxGeometry(halfSize * 2, wallHeight, wallThickness),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wallNorthCollider.position.set(0, wallHeight * 0.5, centerZ - halfSize);
  wallNorthCollider.userData.attachable = false;
  wallNorthCollider.userData.colliderOnly = true;
  wallNorthCollider.visible = false;
  scene.add(wallNorthCollider);
  appState.colliders.push(wallNorthCollider);

  const wallSouthCollider = new THREE.Mesh(
    new THREE.BoxGeometry(halfSize * 2, wallHeight, wallThickness),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wallSouthCollider.position.set(0, wallHeight * 0.5, centerZ + halfSize);
  wallSouthCollider.userData.attachable = false;
  wallSouthCollider.userData.colliderOnly = true;
  wallSouthCollider.visible = false;
  scene.add(wallSouthCollider);
  appState.colliders.push(wallSouthCollider);

  const wallWestCollider = new THREE.Mesh(
    new THREE.BoxGeometry(wallThickness, wallHeight, halfSize * 2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wallWestCollider.position.set(-halfSize, wallHeight * 0.5, centerZ);
  wallWestCollider.userData.attachable = false;
  wallWestCollider.userData.colliderOnly = true;
  wallWestCollider.visible = false;
  scene.add(wallWestCollider);
  appState.colliders.push(wallWestCollider);

  const wallEastCollider = new THREE.Mesh(
    new THREE.BoxGeometry(wallThickness, wallHeight, halfSize * 2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wallEastCollider.position.set(halfSize, wallHeight * 0.5, centerZ);
  wallEastCollider.userData.attachable = false;
  wallEastCollider.userData.colliderOnly = true;
  wallEastCollider.visible = false;
  scene.add(wallEastCollider);
  appState.colliders.push(wallEastCollider);

  return {
    floor,
    walls: [wallNorthVisual, wallSouthVisual, wallWestVisual, wallEastVisual],
    colliders: [floorCollider, wallNorthCollider, wallSouthCollider, wallWestCollider, wallEastCollider]
  };
}
