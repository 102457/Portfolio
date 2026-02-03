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

  // Move forward and jump sequence to traverse platforms
  for (let i = 0; i < 6; i++) {
    await page.keyboard.down('w');
    // time a little, and occasionally jump
    if (i % 2 === 0) await page.keyboard.press('Space');
    await page.waitForTimeout(220);
    await page.keyboard.up('w');
    await page.waitForTimeout(120);
  }

  // After sequence, ensure camera is past the parkour area z < some threshold
  const pos = await page.evaluate(() => ({ x: window.appCamera.position.x, y: window.appCamera.position.y, z: window.appCamera.position.z }));
  expect(pos.z).toBeLessThan(-9);
});