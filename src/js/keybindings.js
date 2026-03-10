// Simple keybindings store with localStorage persistence
const STORAGE_KEY = 'portfolio_keybindings_v1';

const DEFAULTS = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  crouchHold: 'ControlLeft',
  crouchToggle: 'KeyC',
  sprintHold: 'ShiftLeft',
  runToggle: 'KeyR',
  rotateLeft: 'KeyQ',
  rotateRight: 'KeyF',
  interact: 'KeyE'
};

let mapping = { ...DEFAULTS };

function emitKeybindingsChange(detail) {
  window.dispatchEvent(new CustomEvent('keybindingschange', { detail }));
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) mapping = Object.assign({}, DEFAULTS, JSON.parse(raw));
  } catch (e) { /* ignore */ }
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(mapping)); } catch (e) { /* ignore */ }
}

load();

export function getMapping() { return Object.assign({}, mapping); }
export function getKeyFor(action) { return mapping[action] || null; }
export function setKeyFor(action, code) {
  mapping[action] = code;
  save();
  emitKeybindingsChange({ action, code });
}
export function getActionForCode(code) { return Object.keys(mapping).find(k => mapping[k] === code) || null; }
export function resetToDefaults() {
  mapping = Object.assign({}, DEFAULTS);
  save();
  emitKeybindingsChange({ reset: true });
}
export function humanName(code) { return code; /* keep simple for now */ }

export const defaults = DEFAULTS;
