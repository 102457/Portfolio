import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { resolveAABBCollision, getMeshAABB } from './collider.js';
import { getActionForCode } from './keybindings.js';

export function initPlayer(camera, domElement) {
  const controls = new PointerLockControls(camera, domElement || document.body);
  let locked = false;

  // Movement state
  const move = { forward: false, backward: false, left: false, right: false, sprint: false, rotateLeft: false, rotateRight: false };
  const allowKeyboardUnpacked = true; // accessibility: allow keyboard navigation even when pointer not locked
  const rotationSpeed = 2.6; // radians/sec for keyboard rotation
  const velocity = new THREE.Vector3();
  const desiredVelocity = new THREE.Vector3();
  const direction = new THREE.Vector3();

  // Gamepad support
  let gamepadConnected = false;
  let prevGamepadButtons = [];
  window.addEventListener('gamepadconnected', () => { gamepadConnected = true; });
  window.addEventListener('gamepaddisconnected', () => { gamepadConnected = false; });

  const maxSpeed = 4.0; // meters/sec
  const sprintMultiplier = 1.8;
  const acceleration = 20.0;
  const deceleration = 10.0;

  // Vertical physics (jump / gravity)
  let verticalVelocity = 0; // meters/sec
  const gravity = -18.0; // m/s^2 (stronger feel)
  const jumpSpeed = 6.0; // initial jump impulse (m/s)
  const standHeight = 1.6; // camera Y when standing on ground
  let targetHeight = standHeight; // target camera height (for crouch)
  const crouchHeight = 1.0; // camera Y when crouched
  const crouchSpeed = 6.0; // meters/sec interpolation speed

  // Ground / slope / step settings
  const raycaster = new THREE.Raycaster();
  const maxSlopeAngleDeg = 45; // degrees
  const maxSlopeAngle = maxSlopeAngleDeg * Math.PI / 180.0; // radians
  const stepHeight = 0.35; // meters - max small step the player can climb
  const playerRadius = 0.35; // radius used for horizontal collision

  // Platform attachment (moving platforms and rotating platforms stability)
  let attachedPlatform = null;
  const lastPlatformPos = new THREE.Vector3();
  // temporary landing candidate for this frame
  let landingPlatform = null;

  // Stamina / sprint system
  let runLock = false; // toggled run (auto-sprint)
  const maxStamina = 5.0; // seconds of full sprint
  let stamina = maxStamina;
  const staminaDrain = 1.5; // stamina units drained per second while sprinting
  const staminaRegen = 0.9; // stamina units regen per second when not sprinting
  const minStaminaToSprint = 0.2; // minimum stamina to allow sprinting
  let onGround = true;

  // UI hint element
  const hint = document.getElementById('controlsHint');

  controls.addEventListener('lock', () => {
    locked = true;
    document.body.classList.add('pointer-locked');
    if (hint) hint.classList.add('hidden');
  });

  controls.addEventListener('unlock', () => {
    locked = false;
    document.body.classList.remove('pointer-locked');
    if (hint) hint.classList.remove('hidden');
  });

  function onKeyDown(e) {
    const action = getActionForCode(e.code);
    switch (action) {
      case 'forward': move.forward = true; break;
      case 'backward': move.backward = true; break;
      case 'left': move.left = true; break;
      case 'right': move.right = true; break;
      case 'rotateLeft': move.rotateLeft = true; break;
      case 'rotateRight': move.rotateRight = true; break;
      case 'sprintHold': move.sprint = true; break;
      case 'jump':
        if (onGround) {
          verticalVelocity = jumpSpeed;
          onGround = false;
          // leaving any attached platform when jumping
          attachedPlatform = null;
        }
        break;
      case 'crouchHold':
        targetHeight = crouchHeight;
        window.dispatchEvent(new CustomEvent('crouchchange', { detail: { crouched: true } }));
        break;
      case 'crouchToggle':
        targetHeight = (targetHeight === crouchHeight) ? standHeight : crouchHeight;
        window.dispatchEvent(new CustomEvent('crouchchange', { detail: { crouched: targetHeight === crouchHeight } }));
        break;
      case 'runToggle':
        runLock = !runLock;
        window.dispatchEvent(new CustomEvent('runlockchange', { detail: { runLock } }));
        break;
      default:
        // fallback to existing Arrow keys handling for accessibility
        switch (e.code) {
          case 'ArrowUp': move.forward = true; break;
          case 'ArrowDown': move.backward = true; break;
          case 'ArrowLeft': move.left = true; break;
          case 'ArrowRight': move.right = true; break;
          case 'ShiftLeft': case 'ShiftRight': move.sprint = true; break;
          case 'ControlLeft': case 'ControlRight': targetHeight = crouchHeight; window.dispatchEvent(new CustomEvent('crouchchange', { detail: { crouched: true } })); break;
        }
    }
  }
  function onKeyUp(e) {
    const action = getActionForCode(e.code);
    switch (action) {
      case 'forward': move.forward = false; break;
      case 'backward': move.backward = false; break;
      case 'left': move.left = false; break;
      case 'right': move.right = false; break;
      case 'rotateLeft': move.rotateLeft = false; break;
      case 'rotateRight': move.rotateRight = false; break;
      case 'sprintHold': move.sprint = false; break;
      case 'crouchHold':
        targetHeight = standHeight;
        window.dispatchEvent(new CustomEvent('crouchchange', { detail: { crouched: false } }));
        break;
      default:
        // arrow key fallbacks
        switch (e.code) {
          case 'ArrowUp': move.forward = false; break;
          case 'ArrowDown': move.backward = false; break;
          case 'ArrowLeft': move.left = false; break;
          case 'ArrowRight': move.right = false; break;
          case 'ShiftLeft': case 'ShiftRight': move.sprint = false; break;
          case 'ControlLeft': case 'ControlRight': targetHeight = standHeight; window.dispatchEvent(new CustomEvent('crouchchange', { detail: { crouched: false } })); break;
        }
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function update(delta) {
    // Allow keyboard navigation when unlocked (accessibility)
    const canUseKeyboard = locked || allowKeyboardUnpacked;

    // Compute direction in world space based on camera orientation
    direction.set(0, 0, 0);

    // Keyboard input
    if (move.forward) direction.z -= 1;
    if (move.backward) direction.z += 1;
    if (move.left) direction.x -= 1;
    if (move.right) direction.x += 1;

    // Gamepad input (merge axes)
    const gp = (navigator.getGamepads && navigator.getGamepads()[0]) || null;
    if (gp) {
      gamepadConnected = true;
      const deadzone = 0.18;
      const ax = Math.abs(gp.axes[0]) > deadzone ? gp.axes[0] : 0; // left stick X
      const ay = Math.abs(gp.axes[1]) > deadzone ? gp.axes[1] : 0; // left stick Y

      direction.x += ax;
      direction.z += ay;

      // Buttons mapping: 0=A (jump), 1=B (sprint hold), 3=Y toggle runLock
      const btnA = gp.buttons[0] && gp.buttons[0].pressed;
      const btnB = gp.buttons[1] && gp.buttons[1].pressed;
      const btnY = gp.buttons[3] && gp.buttons[3].pressed;

      // Jump on rising edge
      const prevA = prevGamepadButtons[0] || false;
      if (btnA && !prevA && onGround) {
        verticalVelocity = jumpSpeed;
        onGround = false;
      }

      // Sprint hold
      move.sprint = move.sprint || btnB;

      // Toggle runLock on Y rising edge
      const prevY = prevGamepadButtons[3] || false;
      if (btnY && !prevY) {
        runLock = !runLock;
        window.dispatchEvent(new CustomEvent('runlockchange', { detail: { runLock } }));
      }

      prevGamepadButtons = gp.buttons.map(b => !!b.pressed);
    } else {
      gamepadConnected = false;
    }

    // Touch controls (merge axes/buttons)
    const tc = (window.touchControls && window.touchControls.getState && window.touchControls.getState()) || null;
    if (tc) {
      // axes from joystick: x left/right, y up/down (forward/back)
      direction.x += tc.x || 0;
      direction.z += (tc.y || 0);

      if (tc.jump && !prevTouchJump && onGround) {
        verticalVelocity = jumpSpeed;
        onGround = false;
      }
      prevTouchJump = !!tc.jump;

      move.sprint = move.sprint || !!tc.sprint;
    }

    if (direction.lengthSq() > 0) {
      direction.normalize();

      // Transform direction from camera space to world space (ignore y)
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      camDir.y = 0;
      camDir.normalize();

      const right = new THREE.Vector3();
      right.crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();

      // desired velocity in world space
      desiredVelocity.copy(camDir).multiplyScalar(-direction.z).add(right.multiplyScalar(direction.x));
      desiredVelocity.normalize();

      // Determine if sprint is active (either hold shift OR runLock) and enough stamina
      const sprintActive = (move.sprint || runLock) && (stamina > minStaminaToSprint);
      const speed = maxSpeed * (sprintActive ? sprintMultiplier : 1);
      desiredVelocity.multiplyScalar(speed);

      // if sprinting, drain stamina
      if (sprintActive) {
        stamina = Math.max(0, stamina - staminaDrain * delta);
        if (stamina === 0) runLock = false; // auto-disable runLock when stamina depleted
      } else {
        // regen stamina
        stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
      }

      // accelerate towards desired velocity with acceleration limit (meters/sec^2)
      const dv = desiredVelocity.clone().sub(velocity);
      const maxDeltaV = acceleration * delta;
      if (dv.length() > maxDeltaV) dv.setLength(maxDeltaV);
      velocity.add(dv);
    } else {
      // smooth deceleration (apply deceleration as a force towards zero)
      const decel = Math.min(1, deceleration * delta);
      velocity.multiplyScalar(Math.max(0, 1 - decel));
      // tiny clamp to avoid jitter
      if (velocity.length() < 0.001) velocity.set(0, 0, 0);

      // regen stamina when not moving or not sprinting
      stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
    }

    // Apply horizontal movement to the controls object
    const moveDelta = velocity.clone().multiplyScalar(delta);
    if (canUseKeyboard) controls.getObject().position.add(moveDelta);

    // Basic collision resolution (AABB horizontal) against scene colliders
    if (window.sceneColliders && window.sceneColliders.length) {
      const pos = controls.getObject().position;
      const playerRadius = 0.35;
      const push = new THREE.Vector3(0, 0, 0);
      // Use player's mid-height (camera is at head height) so vertical overlap with short obstacles is detected
      const posForCollision = pos.clone();
      posForCollision.y -= (standHeight * 0.5);

      let landedOnCollider = false;
      // reset landing candidate each frame
      landingPlatform = null;
      // First pass: check for landing/snapping to top surfaces
      try {
        window.sceneColliders.forEach((m) => {
          try {
            const box = getMeshAABB(m);
            if (!box) return;
            const feetY = pos.y - standHeight; // player's foot world Y (relative to standing height)
            if (verticalVelocity <= 0 && feetY <= box.max.y + 0.05 && feetY >= box.min.y - 1.0) {
              if (pos.x >= box.min.x - playerRadius && pos.x <= box.max.x + playerRadius && pos.z >= box.min.z - playerRadius && pos.z <= box.max.z + playerRadius) {
                // snap to collider top using current `targetHeight` so crouch state is honored
                controls.getObject().position.y = box.max.y + targetHeight;
                verticalVelocity = 0;
                onGround = true;
                landedOnCollider = true;
                // only attach to platforms marked attachable
                if (m.userData && m.userData.attachable) landingPlatform = m;
              }
            }
          } catch (e) {
            console.warn('Error checking collider for landing', e);
          }
        });
      } catch (e) {
        console.error('Landing pass failed', e);
      }

      // Attach to platform if we landed on one, so rotation/expanded AABB won't push us off
      if (landedOnCollider) {
        attachedPlatform = landingPlatform;
        if (attachedPlatform && attachedPlatform.getWorldPosition) {
          attachedPlatform.getWorldPosition(lastPlatformPos);
        }
      } else {
        if (!onGround) attachedPlatform = null;
      }

      // If attached to a translating platform, move player along with it to avoid slipping
      if (attachedPlatform && attachedPlatform.getWorldPosition) {
        try {
          const cur = new THREE.Vector3();
          attachedPlatform.getWorldPosition(cur);
          const deltaPlatform = cur.clone().sub(lastPlatformPos);
          // clamp delta to reasonable max to avoid large jumps that break pointer lock / controls
          const maxDelta = 0.8; // meters per frame
          if (deltaPlatform.length() > maxDelta) deltaPlatform.setLength(maxDelta);
          if (deltaPlatform.lengthSq() > 1e-7) {
            controls.getObject().position.add(deltaPlatform);
            // update last known
            lastPlatformPos.copy(cur);
          }
        } catch (e) {
          console.warn('Error updating attached platform position:', e);
          attachedPlatform = null;
        }
        // If platform no longer supports our feet (we walked off), detach
        try {
          const boxAP = getMeshAABB(attachedPlatform);
          if (boxAP) {
            const feetY = controls.getObject().position.y - standHeight;
            const withinX = controls.getObject().position.x >= boxAP.min.x - playerRadius && controls.getObject().position.x <= boxAP.max.x + playerRadius;
            const withinZ = controls.getObject().position.z >= boxAP.min.z - playerRadius && controls.getObject().position.z <= boxAP.max.z + playerRadius;
            if (!withinX || !withinZ || feetY > boxAP.max.y + 0.05) {
              attachedPlatform = null;
            }
          }
        } catch (e) {
          attachedPlatform = null;
        }
      }

      // Recompute position for collision checks after any snapping
      const posAfterSnap = controls.getObject().position.clone();
      const posForCollisionAfter = posAfterSnap.clone();
      posForCollisionAfter.y -= (standHeight * 0.5);

      // Second pass: horizontal push-outs using updated position
      window.sceneColliders.forEach((m) => {
        // skip collisions with the platform we're attached to to avoid push outs caused by rotation/expanded AABB
        if (attachedPlatform && m === attachedPlatform) return;
        const playerHeightForCollision = standHeight; // use standing height for broad phase
        const p = resolveAABBCollision(posForCollisionAfter, playerRadius, m, playerHeightForCollision);
        if (p.lengthSq() > 0) push.add(p);
      });

      // If there's a push (we're colliding), try an improved step-up: detect per-collider if the top is reachable and snap onto it
      if (push.lengthSq() > 0) {
        let stepped = false;
        const feetY = controls.getObject().position.y - standHeight;

        for (let i = 0; i < window.sceneColliders.length; i++) {
          const m = window.sceneColliders[i];
          if (attachedPlatform && m === attachedPlatform) continue;
          try {
            const box = getMeshAABB(m);
            if (!box) continue;

            const topDiff = box.max.y - feetY;
            // Only consider stepping if the obstacle top is within reach
            if (topDiff > 0 && topDiff <= stepHeight) {
              // how close horizontally are we to the box footprint
              const closestX = Math.max(box.min.x, Math.min(controls.getObject().position.x, box.max.x));
              const closestZ = Math.max(box.min.z, Math.min(controls.getObject().position.z, box.max.z));
              const dx = controls.getObject().position.x - closestX;
              const dz = controls.getObject().position.z - closestZ;
              const distSq = dx * dx + dz * dz;
              const maxApproach = (playerRadius + 0.45);
              if (distSq <= maxApproach * maxApproach) {
                // propose a position on top of the box
                const proposed = controls.getObject().position.clone();
                proposed.y = box.max.y + targetHeight;
                // push x,z slightly into the box interior, but keep within safe margin
                proposed.x = Math.max(box.min.x + playerRadius * 0.9, Math.min(proposed.x, box.max.x - playerRadius * 0.9));
                proposed.z = Math.max(box.min.z + playerRadius * 0.9, Math.min(proposed.z, box.max.z - playerRadius * 0.9));

                // check collisions at proposed position against other colliders
                let collides = false;
                for (let j = 0; j < window.sceneColliders.length; j++) {
                  const other = window.sceneColliders[j];
                  if (other === m) continue; // ignore the platform we're stepping onto
                  const ptest = resolveAABBCollision(new THREE.Vector3(proposed.x, proposed.y, proposed.z), playerRadius, other, standHeight);
                  if (ptest.lengthSq() > 1e-6) { collides = true; break; }
                }

                if (!collides) {
                  // success: snap on top and attach if attachable
                  controls.getObject().position.copy(proposed);
                  verticalVelocity = 0;
                  onGround = true;
                  stepped = true;
                  if (m.userData && m.userData.attachable) {
                    attachedPlatform = m;
                    if (attachedPlatform.getWorldPosition) attachedPlatform.getWorldPosition(lastPlatformPos);
                  }
                  break;
                }
              }
            }
          } catch (e) {
            // ignore collider errors
          }
        }

        if (!stepped) {
          // fallback to previous behavior: try raising player by stepHeight and test general collisions
          const posStep = controls.getObject().position.clone();
          posStep.y += stepHeight;
          const posForCollisionStep = posStep.clone();
          posForCollisionStep.y -= (standHeight * 0.5);
          let pushAfterStep = new THREE.Vector3(0, 0, 0);
          window.sceneColliders.forEach((m) => {
            // skip platform we're attached to when testing step
            if (attachedPlatform && m === attachedPlatform) return;
            const p = resolveAABBCollision(posForCollisionStep, playerRadius, m, standHeight);
            if (p.lengthSq() > 0) pushAfterStep.add(p);
          });
          if (pushAfterStep.lengthSq() === 0) {
            // stepping up succeeds, apply it
            controls.getObject().position.y += stepHeight;
            // clear push and keep moving
          } else {
            // clamp push to avoid huge corrections
            const maxPush = 0.8;
            if (push.length() > maxPush) push.setLength(maxPush);
            controls.getObject().position.add(push);
            // Project velocity away from push direction to avoid sticking
            const pushDir = push.clone().normalize();
            const velAlong = pushDir.multiplyScalar(velocity.dot(pushDir));
            velocity.sub(velAlong);
          }
        }
      }
    }

    // Keyboard rotation when unlocked
    if (!locked && (move.rotateLeft || move.rotateRight)) {
      const dir = (move.rotateRight ? 1 : 0) - (move.rotateLeft ? 1 : 0);
      controls.getObject().rotation.y -= dir * rotationSpeed * delta;
    }

    // Vertical physics -- integrate vertical velocity and apply to camera Y
    verticalVelocity += gravity * delta;
    const newY = controls.getObject().position.y + verticalVelocity * delta;

    // Smoothly interpolate camera target height for crouching
    const currentY = controls.getObject().position.y;
    const heightDelta = targetHeight - currentY;
    if (Math.abs(heightDelta) > 0.001 && onGround) {
      // Move towards target height smoothly when on ground
      const maxDelta = crouchSpeed * delta * Math.sign(heightDelta);
      const applied = Math.abs(maxDelta) > Math.abs(heightDelta) ? heightDelta : maxDelta;
      controls.getObject().position.y = currentY + applied;
      // when moving the camera height, keep vertical velocity zero
      verticalVelocity = 0;
      onGround = true;
    } else {
      // Raycast down to detect ground and slopes
      const pos = controls.getObject().position.clone();
      raycaster.set(new THREE.Vector3(pos.x, pos.y + 0.1, pos.z), new THREE.Vector3(0, -1, 0));
      const intersects = (window.sceneColliders || []).length ? raycaster.intersectObjects(window.sceneColliders, true) : [];
      if (intersects && intersects.length) {
        const hit = intersects[0];
        // compute world normal
        const normal = hit.face && hit.face.normal ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize() : new THREE.Vector3(0, 1, 0);
        const angle = Math.acos(Math.max(-1, Math.min(1, normal.dot(new THREE.Vector3(0, 1, 0)))));
        if (angle <= maxSlopeAngle) {
          // on gentle slope: snap to ground
          const groundY = hit.point.y + targetHeight;
          controls.getObject().position.y = groundY;
          verticalVelocity = 0;
          onGround = true;
        } else {
          // steep slope: treat as sliding
          onGround = false;
          // TODO: add sliding behavior if desired (small slide force)
          controls.getObject().position.y = newY;
        }
      } else {
        // No ground intersection; apply vertical physics and ground collision against flat ground at y=0
        const groundY = Math.min(targetHeight, standHeight); // if target lower (crouching), allow lower ground
        if (newY <= groundY) {
          // Snap to the current targetHeight (crouch or stand)
          controls.getObject().position.y = targetHeight;
          verticalVelocity = 0;
          onGround = true;
        } else {
          controls.getObject().position.y = newY;
          onGround = false;
        }
      }
    }
  }

  // expose a small API
  const api = {
    lock() { controls.lock(); },
    unlock() { controls.unlock(); },
    isLocked() { return locked || !!window.__FORCE_LOCKED; },
    getControls() { return controls; },
    update,
    getStatus() { return { stamina, maxStamina, runLock, onGround, crouched: targetHeight === crouchHeight, gamepadConnected }; },
    toggleRunLock() { runLock = !runLock; window.dispatchEvent(new CustomEvent('runlockchange', { detail: { runLock } })); }
  };

  // show hint initially
  if (hint) hint.classList.remove('hidden');

  return api;
}
