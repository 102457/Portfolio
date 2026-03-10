// Minimal virtual joystick and action buttons for touch devices
// Creates a left-side joystick for movement and right-side action buttons for jump/sprint.
export function initTouchControls() {
  const container = document.createElement('div');
  container.id = 'touchControls';
  container.className = 'touch-controls';
  container.setAttribute('aria-hidden', 'true');

  // Left joystick
  const left = document.createElement('div');
  left.className = 'joystick left';
  const knob = document.createElement('div');
  knob.className = 'knob';
  left.appendChild(knob);

  // Right action buttons
  const right = document.createElement('div');
  right.className = 'actions right';
  const btnJump = document.createElement('button');
  btnJump.className = 'action jump';
  btnJump.textContent = 'Jump';
  const btnSprint = document.createElement('button');
  btnSprint.className = 'action sprint';
  btnSprint.textContent = 'Sprint';
  const btnInteract = document.createElement('button');
  btnInteract.className = 'action interact';
  btnInteract.textContent = 'E';
  right.appendChild(btnJump);
  right.appendChild(btnSprint);
  right.appendChild(btnInteract);

  container.appendChild(left);
  container.appendChild(right);
  document.body.appendChild(container);

  // State
  const state = { x: 0, y: 0, jump: false, sprint: false, interact: false };

  function bindButtonState(button, key) {
    button.addEventListener('touchstart', (e) => {
      state[key] = true;
      e.preventDefault();
    });
    button.addEventListener('touchend', (e) => {
      state[key] = false;
      e.preventDefault();
    });
    button.addEventListener('mousedown', () => { state[key] = true; });
    button.addEventListener('mouseup', () => { state[key] = false; });
  }

  // Joystick handling
  let active = false;
  let center = { x: 0, y: 0 };
  const maxRadius = 48; // px

  function start(e) {
    active = true;
    const touch = e.touches ? e.touches[0] : e;
    const rect = left.getBoundingClientRect();
    center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    move(touch.clientX, touch.clientY);
    e.preventDefault();
  }
  function move(cx, cy) {
    if (!active) return;
    const dx = cx - center.x;
    const dy = cy - center.y;
    const dist = Math.min(maxRadius, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * (dist / maxRadius);
    const ny = Math.sin(angle) * (dist / maxRadius);
    // map to game axes: x => left/right, y => forward/back (invert y)
    state.x = nx;
    state.y = Math.max(-1, Math.min(1, ny * 1));
    knob.style.transform = `translate(${nx * maxRadius}px, ${ny * maxRadius}px)`;
  }
  function end() {
    active = false;
    state.x = 0; state.y = 0; state.jump = false; state.sprint = false;
    knob.style.transform = '';
  }

  // Event listeners
  left.addEventListener('touchstart', start, { passive: false });
  left.addEventListener('touchmove', (e) => move(e.touches[0].clientX, e.touches[0].clientY), { passive: false });
  left.addEventListener('touchend', end);
  left.addEventListener('mousedown', (e) => start(e));
  window.addEventListener('mousemove', (e) => move(e.clientX, e.clientY));
  window.addEventListener('mouseup', end);

  // Buttons
  bindButtonState(btnJump, 'jump');
  bindButtonState(btnSprint, 'sprint');
  bindButtonState(btnInteract, 'interact');

  return {
    getState() { return state; },
    destroy() { container.remove(); }
  };
}
