const { test, expect } = require('@playwright/test');

test('crouch does not bounce and stays stable while held', async ({ page }) => {
  await page.goto('/');
  await page.click('#enterBtn');
  await page.waitForSelector('#loader', { state: 'hidden' });

  // Force pointer lock simulation for test
  await page.evaluate(() => { window.__FORCE_LOCKED = true; });

  // Ensure starting Y
  const start = await page.evaluate(() => window.appCamera.position.y);

  // Hold ctrl (crouch) down for 400ms
  await page.evaluate(() => window.player.setActionState('crouchHold', true));
  await page.waitForTimeout(400);

  const crouched = await page.evaluate(() => window.appCamera.position.y);
  // crouched position should be lower than start
  expect(crouched).toBeLessThan(start - 0.1);

  // Verify stability: sample a few times and ensure not oscillating more than a small epsilon
  const samples = [];
  for (let i = 0; i < 5; i++) {
    samples.push(await page.evaluate(() => window.appCamera.position.y));
    await page.waitForTimeout(80);
  }
  const max = Math.max(...samples);
  const min = Math.min(...samples);
  expect(max - min).toBeLessThan(0.06); // small jitter allowed

  // Release ctrl and allow to return to standing
  await page.evaluate(() => window.player.setActionState('crouchHold', false));
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => window.appCamera.position.y);
  expect(after).toBeGreaterThan(crouched + 0.1);
});