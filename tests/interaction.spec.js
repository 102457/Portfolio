const { test, expect } = require('@playwright/test');

test.describe('interaction system', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.click('#enterBtn');
    await page.waitForSelector('#loader', { state: 'hidden' });
    await page.evaluate(() => { window.__FORCE_LOCKED = true; });
  });

  test('interact hint appears when facing the demo cube', async ({ page }) => {
    // Position camera close to demo cube and face it
    await page.evaluate(() => {
      const cam = window.appCamera;
      // Demo cube is at (0, 0.5, 0). Stand 2m away looking toward it.
      cam.position.set(0, 1.6, 2);
      cam.lookAt(0, 0.5, 0);
    });

    // Trigger a few frames so the raycaster detects the cube
    await page.waitForTimeout(200);

    const hintVisible = await page.evaluate(() => {
      const hint = document.getElementById('interactHint');
      return hint && !hint.classList.contains('hidden');
    });
    expect(hintVisible).toBe(true);

    const hintText = await page.evaluate(() => document.getElementById('interactHint').textContent);
    expect(hintText).toContain('Rotating Demo Cube');
  });

  test('crosshair activates when targeting interactable', async ({ page }) => {
    await page.evaluate(() => {
      window.appCamera.position.set(0, 1.6, 2);
      window.appCamera.lookAt(0, 0.5, 0);
    });
    await page.waitForTimeout(200);

    const hasActive = await page.evaluate(() => {
      return document.getElementById('crosshair').classList.contains('active');
    });
    expect(hasActive).toBe(true);
  });

  test('interact action fires event on E key press', async ({ page }) => {
    // Position facing demo cube
    await page.evaluate(() => {
      window.appCamera.position.set(0, 1.6, 2);
      window.appCamera.lookAt(0, 0.5, 0);
    });
    await page.waitForTimeout(200);

    // Listen for the interact event
    const interacted = await page.evaluate(() => {
      return new Promise((resolve) => {
        window.addEventListener('interactaction', (e) => {
          resolve({ id: e.detail.target.id, label: e.detail.target.label });
        }, { once: true });
        // Simulate pressing E
        window.player.setActionState('interact', true);
        // Wait a frame for rising-edge detection
        requestAnimationFrame(() => {
          window.player.setActionState('interact', false);
        });
        // Timeout fallback
        setTimeout(() => resolve(null), 1000);
      });
    });

    expect(interacted).not.toBeNull();
    expect(interacted.id).toBe('demo_cube');
  });

  test('interact hint hides when looking away', async ({ page }) => {
    // Face demo cube first
    await page.evaluate(() => {
      window.appCamera.position.set(0, 1.6, 2);
      window.appCamera.lookAt(0, 0.5, 0);
    });
    await page.waitForTimeout(200);

    // Now look away (opposite direction)
    await page.evaluate(() => {
      window.appCamera.lookAt(0, 1.6, 100);
    });
    await page.waitForTimeout(200);

    const hintHidden = await page.evaluate(() => {
      const hint = document.getElementById('interactHint');
      return hint && hint.classList.contains('hidden');
    });
    expect(hintHidden).toBe(true);
  });

  test('proximity popup appears when near interactable', async ({ page }) => {
    // Move within proximity radius of demo cube (at 0, 0.5, 0)
    await page.evaluate(() => {
      window.appCamera.position.set(0, 1.6, 4);
      window.appCamera.lookAt(0, 1.6, 100); // look away so it's proximity, not interact
    });
    await page.waitForTimeout(300);

    const popupVisible = await page.evaluate(() => {
      const popup = document.getElementById('proximityPopup');
      return popup && !popup.classList.contains('hidden');
    });
    expect(popupVisible).toBe(true);
  });
});
