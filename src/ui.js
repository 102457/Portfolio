import { getMapping, getKeyFor, setKeyFor, resetToDefaults } from './keybindings.js';

const overlay = document.getElementById('overlay');
const enterBtn = document.getElementById('enterBtn');
const demoBtn = document.getElementById('demoBtn');
const settingsBtn = document.getElementById('settingsBtn');

function hideOverlay() {
  overlay.classList.add('hidden');
  overlay.setAttribute('aria-hidden', 'true');
  // focus the app container for keyboard capture
  const app = document.getElementById('app');
  app.focus && app.focus();
}

enterBtn.addEventListener('click', () => {
  hideOverlay();

  // Try to request pointer lock immediately while in a user gesture (strongly preferred)
  if (window.player && window.player.lock) {
    try { window.player.lock(); } catch (err) { console.warn('Immediate pointer lock request failed:', err); }
  }

  // Show loader and start asset loading if the function is available
  const loaderEl = document.getElementById('loader');
  const progressBar = document.getElementById('loaderProgress');
  const percent = document.getElementById('loaderPercent');
  if (loaderEl && progressBar && percent) {
    loaderEl.classList.remove('hidden');
    loaderEl.setAttribute('aria-hidden', 'false');
  }

  if (window.startLoading) {
    window.startLoading(progress => {
      if (progressBar) progressBar.style.width = progress + '%';
      if (percent) percent.textContent = progress + '%';
    }).then((result) => {
      if (result && result.errors && result.errors.length) {
        console.warn('Some assets failed to load:', result.errors);
      }
      if (loaderEl) {
        loaderEl.classList.add('hidden');
        loaderEl.setAttribute('aria-hidden', 'true');
      }

      // Do not attempt pointer lock here (needs a user gesture). The user can click the hint or canvas to re-enter.

    }).catch((err) => {
      console.error('Loading failed unexpectedly', err);
      if (loaderEl) {
        loaderEl.classList.add('hidden');
        loaderEl.setAttribute('aria-hidden', 'true');
      }
    });
  } else {
    // no loader function: hide loader after a short delay
    setTimeout(() => {
      if (loaderEl) {
        loaderEl.classList.add('hidden');
        loaderEl.setAttribute('aria-hidden', 'true');
      }
    }, 700);
  }
});

// SETTINGS / Keybindings modal
function buildSettingsModal() {
  let modal = document.getElementById('settingsModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'settingsModal';
  modal.className = 'overlay settings-modal hidden';
  modal.setAttribute('role','dialog');
  modal.innerHTML = `
    <div class="overlay-inner">
      <h2>Settings</h2>
      <div id="keybindingsList" class="keybindings-list"></div>
      <div style="display:flex;gap:12px;margin-top:12px;justify-content:flex-end;">
        <button id="resetBindings" class="btn-secondary">Reset</button>
        <button id="closeSettings" class="btn-primary">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const list = modal.querySelector('#keybindingsList');
  function render() {
    const map = getMapping();
    list.innerHTML = Object.keys(map).map(k => `
      <div class="kb-row" data-action="${k}"><div class="kb-action">${k}</div><button class="kb-key">${map[k]}</button></div>
    `).join('');

    // attach listeners for rebinding
    list.querySelectorAll('.kb-row').forEach(row => {
      const action = row.dataset.action;
      const btn = row.querySelector('.kb-key');
      btn.addEventListener('click', () => {
        btn.textContent = 'Press a key...';
        function onKey(e) {
          e.preventDefault();
          setKeyFor(action, e.code);
          render();
          window.removeEventListener('keydown', onKey, true);
        }
        window.addEventListener('keydown', onKey, true);
      });
    });
  }
  render();

  modal.querySelector('#resetBindings').addEventListener('click', () => { resetToDefaults(); render(); });
  modal.querySelector('#closeSettings').addEventListener('click', () => { modal.classList.add('hidden'); });

  return modal;
}

settingsBtn && settingsBtn.addEventListener('click', () => {
  const modal = buildSettingsModal();
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
});


demoBtn.addEventListener('click', () => {
  // Basic preview — hide overlay but do not request pointer lock so mobile users can preview
  hideOverlay();
});
demoBtn.addEventListener('click', () => {
  // Basic preview — hide overlay but do not request pointer lock so mobile users can preview
  hideOverlay();
});

// Allow Enter/Space to trigger buttons when focused
overlay.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    const target = document.activeElement;
    if (target && (target.id === 'enterBtn' || target.id === 'demoBtn')) target.click();
  }
});

// Close overlay on background click
overlay.addEventListener('click', (e) => {
  if (e.target === overlay) hideOverlay();
});

// Settings button placeholder
const settingsBtn = document.getElementById('settingsBtn');
settingsBtn && settingsBtn.addEventListener('click', () => {
  alert('Settings dialog (placeholder)');
});

// Allow re-entering pointer lock by clicking the controls hint or the app area
const hintEl = document.getElementById('controlsHint');
if (hintEl) {
  hintEl.addEventListener('click', () => {
    if (window.player && window.player.lock) {
      try { window.player.lock(); } catch (err) { console.warn('Pointer lock request failed on hint click:', err); }
    }
  });
  hintEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (window.player && window.player.lock) {
        try { window.player.lock(); } catch (err) { console.warn('Pointer lock request failed on hint key:', err); }
      }
    }
  });
}

const appEl = document.getElementById('app');
if (appEl) {
  appEl.addEventListener('click', () => {
    // Only attempt to lock if overlay is hidden and not currently locked
    const overlay = document.getElementById('overlay');
    const loader = document.getElementById('loader');
    const overlayHidden = !overlay || overlay.classList.contains('hidden');
    const loaderHidden = !loader || loader.classList.contains('hidden');

    if (overlayHidden && loaderHidden && window.player && window.player.lock && !window.player.isLocked()) {
      try { window.player.lock(); } catch (err) { console.warn('Pointer lock request failed on app click:', err); }
    }
  });
}
