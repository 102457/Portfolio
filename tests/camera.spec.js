const { test, expect } = require('@playwright/test');

test('player movement moves camera forward when locked', async ({ page }) => {
  await page.goto('/');
  // Click Enter to hide overlay and start loader
  await page.click('#enterBtn');

  // Wait for loader to hide
  await page.waitForSelector('#loader', { state: 'hidden' });

  // Force pointer lock simulation for test
  await page.evaluate(() => { window.__FORCE_LOCKED = true; });

  // Record initial camera position
  const initial = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));

  // Press and hold 'w' for a few frames
  await page.evaluate(() => window.player.setActionState('forward', true));
  await page.waitForTimeout(300);
  await page.evaluate(() => window.player.setActionState('forward', false));

  const after = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));

  // Expect camera to have moved a non-zero amount
  const moved = Math.abs(after.x - initial.x) + Math.abs(after.y - initial.y) + Math.abs(after.z - initial.z);
  expect(moved).toBeGreaterThan(0.01);
});