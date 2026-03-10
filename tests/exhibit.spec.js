const { test, expect } = require('@playwright/test');

test.describe('exhibit modal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.click('#enterBtn');
    await page.waitForSelector('#loader', { state: 'hidden' });
    await page.evaluate(() => { window.__FORCE_LOCKED = true; });
  });

  test('modal opens when interacting with a wall exhibit', async ({ page }) => {
    // Position camera facing the "About Me" exhibit on the east wall
    // East wall is at x=20, exhibit at offset 0 means z=0, facing -x
    await page.evaluate(() => {
      const cam = window.appCamera;
      cam.position.set(18, 1.6, 0);
      cam.lookAt(20, 1.6, 0);
    });
    await page.waitForTimeout(300);

    // Verify interact hint appears for the exhibit
    const hintText = await page.evaluate(() => {
      const hint = document.getElementById('interactHint');
      return hint ? hint.textContent : '';
    });
    expect(hintText).toContain('About Me');

    // Press E to interact
    await page.evaluate(() => {
      return new Promise((resolve) => {
        window.addEventListener('exhibitmodalopen', () => resolve(true), { once: true });
        window.player.setActionState('interact', true);
        requestAnimationFrame(() => window.player.setActionState('interact', false));
        setTimeout(() => resolve(false), 2000);
      });
    });
    await page.waitForTimeout(200);

    // Modal should now be visible
    const modalVisible = await page.evaluate(() => {
      const modal = document.getElementById('exhibitModal');
      return modal && !modal.classList.contains('hidden');
    });
    expect(modalVisible).toBe(true);

    // Verify modal content
    const title = await page.evaluate(() => document.getElementById('exhibitModalTitle').textContent);
    expect(title).toBe('About Me');
  });

  test('modal has focus trap and closes on Escape', async ({ page }) => {
    // Open modal via direct API call
    await page.evaluate(() => {
      const { open } = window.__exhibitModalAPI || {};
      // Fallback: dispatch interact event on a known exhibit
      window.dispatchEvent(new CustomEvent('interactaction', { detail: { target: { id: 'about_welcome' } } }));
    });
    await page.waitForTimeout(200);

    // Open modal using the interactable approach
    await page.evaluate(() => {
      const cam = window.appCamera;
      cam.position.set(18, 1.6, 0);
      cam.lookAt(20, 1.6, 0);
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      window.player.setActionState('interact', true);
      requestAnimationFrame(() => window.player.setActionState('interact', false));
    });
    await page.waitForTimeout(300);

    // Verify modal is open
    const isOpen = await page.evaluate(() => {
      const modal = document.getElementById('exhibitModal');
      return modal && !modal.classList.contains('hidden');
    });
    expect(isOpen).toBe(true);

    // Focus should be on close button
    const focusedId = await page.evaluate(() => document.activeElement?.id);
    expect(focusedId).toBe('exhibitModalClose');

    // Press Escape to close
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    const isClosed = await page.evaluate(() => {
      const modal = document.getElementById('exhibitModal');
      return modal && modal.classList.contains('hidden');
    });
    expect(isClosed).toBe(true);
  });

  test('modal displays link for project exhibits', async ({ page }) => {
    // Position near the Portfolio Museum project exhibit on south wall
    // South wall at z=16, exhibit at wallOffset=-3 means x=-3
    await page.evaluate(() => {
      const cam = window.appCamera;
      cam.position.set(-3, 1.6, 14);
      cam.lookAt(-3, 1.6, 16);
    });
    await page.waitForTimeout(300);

    // Interact
    await page.evaluate(() => {
      window.player.setActionState('interact', true);
      requestAnimationFrame(() => window.player.setActionState('interact', false));
    });
    await page.waitForTimeout(800);

    // Check link button is shown with correct href data attribute
    const linkHref = await page.evaluate(() => {
      const btn = document.querySelector('#exhibitModalLink .exhibit-link-btn');
      return btn ? btn.getAttribute('data-href') : null;
    });
    expect(linkHref).toContain('github.com');

    // Check link URL text is displayed
    const urlText = await page.evaluate(() => {
      const url = document.querySelector('#exhibitModalLink .exhibit-link-url');
      return url ? url.textContent : '';
    });
    expect(urlText).toContain('github.com');
  });
});
