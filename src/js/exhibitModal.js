import { getExhibitById } from './exhibits.js';

let modal = null;
let isOpen = false;
let previousFocus = null;

function buildModal() {
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'exhibitModal';
  modal.className = 'overlay exhibit-modal hidden';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'exhibitModalTitle');

  modal.innerHTML = `
    <div class="overlay-inner exhibit-modal-inner">
      <h2 id="exhibitModalTitle"></h2>
      <p id="exhibitModalDesc" class="exhibit-modal-desc"></p>
      <div id="exhibitModalLink" class="exhibit-modal-link"></div>
      <div id="exhibitModalTags" class="exhibit-modal-tags"></div>
      <div style="display:flex;justify-content:flex-end;margin-top:16px;">
        <button id="exhibitModalClose" class="btn-primary">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // Close button
  modal.querySelector('#exhibitModalClose').addEventListener('click', close);

  // Backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  // Escape key
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    // Focus trap
    if (e.key === 'Tab') {
      const focusable = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
  });

  return modal;
}

function populateModal(exhibit) {
  const m = buildModal();
  m.querySelector('#exhibitModalTitle').textContent = exhibit.title || '';
  m.querySelector('#exhibitModalDesc').textContent = exhibit.description || '';

  const linkEl = m.querySelector('#exhibitModalLink');
  if (exhibit.link) {
    const safeHref = encodeURI(exhibit.link);
    linkEl.innerHTML = `<button class="exhibit-link-btn" data-href="${safeHref}">Open external link ↗</button>
      <span class="exhibit-link-url">${exhibit.link}</span>`;
    const btn = linkEl.querySelector('.exhibit-link-btn');
    btn.onclick = () => {
      const confirmed = window.confirm(`You are about to leave this site and visit:\n\n${exhibit.link}\n\nContinue?`);
      if (confirmed) window.open(safeHref, '_blank', 'noopener,noreferrer');
    };
  } else {
    linkEl.innerHTML = '';
  }

  const tagsEl = m.querySelector('#exhibitModalTags');
  if (exhibit.tags && exhibit.tags.length) {
    tagsEl.innerHTML = exhibit.tags.map(t => `<span class="exhibit-tag">${t}</span>`).join('');
  } else {
    tagsEl.innerHTML = '';
  }
}

export function open(exhibitId) {
  const exhibit = getExhibitById(exhibitId);
  if (!exhibit) return;

  populateModal(exhibit);
  const m = buildModal();

  previousFocus = document.activeElement;
  isOpen = true;
  m.classList.remove('hidden');
  m.setAttribute('aria-hidden', 'false');

  // Release pointer lock so user can interact with modal
  if (window.player && window.player.isLocked && window.player.isLocked()) {
    window.player.unlock();
  }

  // Focus the close button
  const closeBtn = m.querySelector('#exhibitModalClose');
  if (closeBtn) closeBtn.focus();

  window.dispatchEvent(new CustomEvent('exhibitmodalopen', { detail: { exhibitId } }));
}

export function close() {
  if (!modal || !isOpen) return;
  isOpen = false;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');

  // Re-request pointer lock so the player regains camera control immediately
  if (window.player && window.player.lock) {
    try { window.player.lock(); } catch (_) { /* needs user gesture — fallback below */ }
  }

  if (previousFocus && previousFocus.focus) {
    previousFocus.focus();
  }

  window.dispatchEvent(new CustomEvent('exhibitmodalclose'));
}

export function getIsOpen() {
  return isOpen;
}
