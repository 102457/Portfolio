export function initHud() {
  const hud = document.getElementById('hud');
  const staminaBar = document.getElementById('staminaBar');
  const runToggle = document.getElementById('runToggle');
  const crouchIndicator = document.getElementById('crouchIndicator');
  const gamepadIndicator = document.getElementById('gamepadIndicator');

  if (runToggle) {
    runToggle.addEventListener('click', () => {
      if (window.player && window.player.toggleRunLock) window.player.toggleRunLock();
    });
  }

  window.addEventListener('runlockchange', (e) => {
    if (runToggle) runToggle.classList.toggle('active', !!e.detail.runLock);
  });

  window.addEventListener('crouchchange', (e) => {
    if (crouchIndicator) crouchIndicator.textContent = e.detail.crouched ? 'Crouched' : '';
  });

  return {
    update(status) {
      if (!staminaBar) return;
      const pct = Math.round((status.stamina / status.maxStamina) * 100);
      staminaBar.style.width = pct + '%';
      staminaBar.setAttribute('aria-valuenow', String(pct));
      if (crouchIndicator) crouchIndicator.textContent = status.crouched ? 'Crouched' : '';
      if (gamepadIndicator) gamepadIndicator.textContent = status.gamepadConnected ? 'Gamepad: Connected' : '';
    }
  };
}