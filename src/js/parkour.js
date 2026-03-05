import * as THREE from 'three';

export function createParkour(scene, appState, camera) {
  const platformGeo = new THREE.BoxGeometry(1.2, 0.25, 1.2);
  const staticMat = new THREE.MeshStandardMaterial({ color: 0xffb74d });
  const movingMat = new THREE.MeshStandardMaterial({ color: 0x90caf9 });

  const baseZ = -4;
  const platforms = [];

  // Start platform
  const p0 = new THREE.Mesh(platformGeo, staticMat);
  p0.position.set(0, 0.125, baseZ);
  p0.receiveShadow = true;
  p0.castShadow = true;
  p0.userData.attachable = true;
  p0.userData.exhibitId = 'parkour_start';
  scene.add(p0);
  appState.colliders.push(p0);
  platforms.push(p0);

  // Static stepping platforms
  for (let i = 1; i <= 3; i++) {
    const p = new THREE.Mesh(platformGeo, staticMat);
    p.position.set((i % 2 === 0 ? -1 : 1) * 1.5, 0.125 + i * 0.05, baseZ - i * 1.6);
    p.receiveShadow = true;
    p.castShadow = true;
    p.userData.attachable = true;
    p.userData.exhibitId = `parkour_step_${i}`;
    scene.add(p);
    appState.colliders.push(p);
    platforms.push(p);
  }

  // Moving platform (oscillates along X)
  const mp = new THREE.Mesh(platformGeo, movingMat);
  mp.position.set(0, 0.4, baseZ - 4.8);
  mp.receiveShadow = true;
  mp.castShadow = true;
  mp.userData.move = { type: 'oscillate', axis: 'x', amplitude: 1.2, speed: 1.0, base: mp.position.clone() };
  mp.userData.attachable = true;
  mp.userData.exhibitId = 'parkour_moving';
  scene.add(mp);
  appState.colliders.push(mp);
  appState.parkourPlatforms.push(mp);
  platforms.push(mp);

  // Final landing platform
  const pEnd = new THREE.Mesh(platformGeo, staticMat);
  pEnd.position.set(0, 0.125, baseZ - 6.6);
  pEnd.receiveShadow = true;
  pEnd.castShadow = true;
  pEnd.userData.attachable = true;
  pEnd.userData.exhibitId = 'parkour_end';
  scene.add(pEnd);
  appState.colliders.push(pEnd);
  platforms.push(pEnd);

  // Move player starting point near parkour start
  camera.position.set(0, 1.6, baseZ + 2.0);

  return {
    baseZ,
    platforms,
    movingPlatforms: appState.parkourPlatforms
  };
}
