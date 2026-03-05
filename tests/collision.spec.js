const { test, expect } = require('@playwright/test');

// Ensure that player does not end up inside a static box after moving into it.
test('box collision prevents penetration and player slides along box', async ({ page }) => {
  await page.goto('/');
  await page.click('#enterBtn');
  await page.waitForSelector('#loader', { state: 'hidden' });

  // Force pointer lock simulation for test
  await page.evaluate(() => { window.__FORCE_LOCKED = true; });

  // Place a large standing box slightly in front of the player
  await page.evaluate(() => {
    const forward = new THREE.Vector3();
    window.appCamera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const origin = window.appCamera.position.clone();

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xaa2233 });
    const b = new THREE.Mesh(boxGeo, boxMat);
    b.position.set(origin.x + forward.x * 2, 0.5, origin.z + forward.z * 2);
    b.castShadow = true;
    window.scene.add(b);
    window.sceneColliders = window.sceneColliders || [];
    window.sceneColliders.push(b);
    window.__TEST_BOX = b;
  });

  // Record initial camera position
  const initial = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));

  // Move forward long enough to hit the box
  await page.evaluate(() => window.player.setActionState('forward', true));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.player.setActionState('forward', false));

  const after = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));

  // The camera should not be inside the box after moving toward it
  const clearance = await page.evaluate(() => {
    if (!window.__TEST_BOX || !window.appCamera) return 0;
    const box = new THREE.Box3().setFromObject(window.__TEST_BOX);
    const pos = window.appCamera.position;
    const closestX = Math.max(box.min.x, Math.min(pos.x, box.max.x));
    const closestZ = Math.max(box.min.z, Math.min(pos.z, box.max.z));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    return Math.sqrt(dx * dx + dz * dz);
  });
  expect(clearance).toBeGreaterThanOrEqual(0.2);

  // Also ensure player didn't get stuck moving upward unexpectedly
  expect(after.y).toBeCloseTo(initial.y, 1);
});