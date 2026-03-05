const { test, expect } = require('@playwright/test');

test('step climb: player can step up small obstacles while moving forward', async ({ page }) => {
  await page.goto('/');
  await page.click('#enterBtn');
  await page.waitForSelector('#loader', { state: 'hidden' });

  // Force pointer lock simulation for test
  await page.evaluate(() => { window.__FORCE_LOCKED = true; });

  // Add a small step 2 units ahead
  await page.evaluate(() => {
    const forward = new THREE.Vector3();
    window.appCamera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const origin = window.appCamera.position.clone();

    const boxGeo = new THREE.BoxGeometry(1, 0.35, 1);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x8844ff });
    const step = new THREE.Mesh(boxGeo, boxMat);
    step.position.set(origin.x + forward.x * 2, 0.175, origin.z + forward.z * 2);
    step.castShadow = true;
    window.scene.add(step);
    window.sceneColliders = window.sceneColliders || [];
    window.sceneColliders.push(step);
    window.__TEST_STEP = step;
  });

  const start = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));

  // Press and hold 'w' to move forward for 600ms
  await page.evaluate(() => window.player.setActionState('forward', true));
  await page.waitForTimeout(600);
  await page.evaluate(() => window.player.setActionState('forward', false));

  const after = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z, stepTop: window.__TEST_STEP ? (window.__TEST_STEP.position.y + (window.__TEST_STEP.geometry.parameters.height/2)) : null }));

  // Expect camera to have moved forward relative to facing direction
  const movedForward = await page.evaluate(({ startPos, afterPos }) => {
    const start = new THREE.Vector3(startPos.x, 0, startPos.z);
    const after = new THREE.Vector3(afterPos.x, 0, afterPos.z);
    const forward = new THREE.Vector3();
    window.appCamera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    return after.clone().sub(start).dot(forward);
  }, { startPos: start, afterPos: after });
  expect(movedForward).toBeGreaterThan(0.2);

  if (after.stepTop !== null) {
    expect(after.y).toBeGreaterThanOrEqual(after.stepTop - 0.1);
  } else {
    expect(after.y).toBeGreaterThanOrEqual(start.y - 0.01);
  }
});