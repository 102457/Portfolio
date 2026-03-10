export function initHud() {
  const staminaBar = document.getElementById('staminaBar');
  const runToggle = document.getElementById('runToggle');
  const crouchIndicator = document.getElementById('crouchIndicator');
  const gamepadIndicator = document.getElementById('gamepadIndicator');
  const crosshair = document.getElementById('crosshair');
  const interactHint = document.getElementById('interactHint');
  const proximityPopup = document.getElementById('proximityPopup');

  function setCrouchText(crouched) {
    if (crouchIndicator) crouchIndicator.textContent = crouched ? 'Crouched' : '';
  }

  function setGamepadText(connected) {
    if (gamepadIndicator) gamepadIndicator.textContent = connected ? 'Gamepad: Connected' : '';
  }

  if (runToggle) {
    runToggle.addEventListener('click', () => {
      if (window.player && window.player.toggleRunLock) window.player.toggleRunLock();
    });
  }

  window.addEventListener('runlockchange', (e) => {
    if (runToggle) runToggle.classList.toggle('active', !!e.detail.runLock);
  });

  window.addEventListener('crouchchange', (e) => {
    setCrouchText(!!e.detail.crouched);
  });

  return {
    update(status) {
      if (!staminaBar) return;
      const pct = Math.round((status.stamina / status.maxStamina) * 100);
      staminaBar.style.width = pct + '%';
      staminaBar.setAttribute('aria-valuenow', String(pct));
      setCrouchText(!!status.crouched);
      setGamepadText(!!status.gamepadConnected);

      // Interaction crosshair and hint
      const target = status.currentTarget;
      if (crosshair) crosshair.classList.toggle('active', !!target);
      if (interactHint) {
        if (target) {
          interactHint.textContent = 'Press E \u2014 ' + (target.label || target.id);
          interactHint.classList.remove('hidden');
        } else {
          interactHint.classList.add('hidden');
        }
      }
    },
    showProximity(label) {
      if (proximityPopup) {
        proximityPopup.textContent = label;
        proximityPopup.classList.remove('hidden');
      }
    },
    hideProximity() {
      if (proximityPopup) proximityPopup.classList.add('hidden');
    }
  };
}