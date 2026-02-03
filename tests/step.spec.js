const { test, expect } = require('@playwright/test');

test('step climb: player can step up small obstacles while moving forward', async ({ page }) => {
  await page.goto('/');
  await page.click('#enterBtn');
  await page.waitForSelector('#loader', { state: 'hidden' });

  // Force pointer lock simulation for test
  await page.evaluate(() => { window.__FORCE_LOCKED = true; });

  // Add a small step 2 units ahead
  await page.evaluate(() => {
    const boxGeo = new THREE.BoxGeometry(1, 0.35, 1);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x8844ff });
    const step = new THREE.Mesh(boxGeo, boxMat);
    step.position.set(0, 0.175, 2);
    step.castShadow = true;
    window.scene.add(step);
    window.sceneColliders = window.sceneColliders || [];
    window.sceneColliders.push(step);
    window.__TEST_STEP = step;
  });

  const start = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));

  // Press and hold 'w' to move forward for 600ms
  await page.keyboard.down('w');
  await page.waitForTimeout(600);
  await page.keyboard.up('w');

  const after = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z, stepTop: window.__TEST_STEP ? (window.__TEST_STEP.position.y + (window.__TEST_STEP.geometry.parameters.height/2)) : null }));

  // Expect camera to have moved forward and stepped up (Y should be near step top if climbed)
  const movedForward = after.z < start.z - 0.2 || Math.abs(after.x - start.x) > 0.01;
  expect(movedForward).toBeTruthy();

  if (after.stepTop !== null) {
    expect(after.y).toBeGreaterThanOrEqual(after.stepTop - 0.1);
  } else {
    expect(after.y).toBeGreaterThanOrEqual(start.y - 0.01);
  }
});