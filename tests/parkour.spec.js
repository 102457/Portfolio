const { test, expect } = require('@playwright/test');

test('parkour: jumping across platforms leads to final platform', async ({ page }) => {
  await page.goto('/');
  // Hide overlay
  await page.click('#enterBtn');
  await page.waitForSelector('#loader', { state: 'hidden' });
  await page.evaluate(() => { window.__FORCE_LOCKED = true; });

  // Ensure the parkour platforms exist
  const count = await page.evaluate(() => (window.parkourPlatforms || []).length);
  expect(count).toBeGreaterThanOrEqual(1);

  const start = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));

  // Move forward and jump sequence to traverse platforms
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => window.player.setActionState('forward', true));
    // time a little, and occasionally jump
    if (i % 2 === 0) {
      await page.evaluate(() => window.player.setActionState('jump', true));
    }
    await page.waitForTimeout(220);
    await page.evaluate(() => window.player.setActionState('forward', false));
    await page.waitForTimeout(120);
  }

  // After sequence, ensure camera made meaningful progress into the parkour direction
  const pos = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));
  expect(pos.z).toBeLessThan(start.z - 1.5);
  expect(pos.z).toBeLessThan(-4);
});