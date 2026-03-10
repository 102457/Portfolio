import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { resolveAABBCollision, getMeshAABB } from './collider.js';
import { getActionForCode } from './keybindings.js';

export function initPlayer(camera, domElement) {
  const controls = new PointerLockControls(camera, domElement || document.body);
  controls.pointerSpeed = 0.8; // slightly reduce sensitivity for smoother feel
  let locked = false;

  // Movement state
  const move = { forward: false, backward: false, left: false, right: false, sprint: false, rotateLeft: false, rotateRight: false, interact: false };
  const allowKeyboardUnpacked = true; // accessibility: allow keyboard navigation even when pointer not locked
  const rotationSpeed = 2.6; // radians/sec for keyboard rotation
  const velocity = new THREE.Vector3();
  const desiredVelocity = new THREE.Vector3();
  const direction = new THREE.Vector3();

  // Interaction raycaster
  const interactRaycaster = new THREE.Raycaster();
  interactRaycaster.far = 3.0; // meters — interaction reach
  const interactDir = new THREE.Vector3();
  let currentTarget = null; // current interactable being looked at
  let prevInteract = false; // for rising-edge detection

  // Gamepad support
  let gamepadConnected = false;
  let prevGamepadButtons = [];
  let prevTouchJump = false;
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

  // Head-bob — subtle oscillation while walking
  let headBobEnabled = true;
  let headBobTime = 0;
  const headBobFrequency = 8; // cycles per second
  const headBobAmplitude = 0.025; // meters
  const lastPlatformPos = new THREE.Vector3();
  // temporary landing candidate for this frame
  let landingPlatform = null;
  // collider currently supporting the player's feet this frame (attachable or not)
  let groundedSurface = null;

  // Stamina / sprint system
  let runLock = false; // toggled run (auto-sprint)
  const maxStamina = 5.0; // seconds of full sprint
  let stamina = maxStamina;
  const staminaDrain = 1.5; // stamina units drained per second while sprinting
  const staminaRegen = 0.9; // stamina units regen per second when not sprinting
  const minStaminaToSprint = 0.2; // minimum stamina to allow sprinting
  let onGround = true;
  // Tracks the Y of the surface the player is standing on (updated by landing snap, raycast, step-up).
  // Used so the crouch-height interpolation computes height relative to the surface, not absolute camera Y.
  let currentGroundY = 0;

  // UI hint element
  const hint = document.getElementById('controlsHint');

  function emitCrouchChange(crouched) {
    window.dispatchEvent(new CustomEvent('crouchchange', { detail: { crouched } }));
  }

  function emitRunLockChange() {
    window.dispatchEvent(new CustomEvent('runlockchange', { detail: { runLock } }));
  }

  function getSceneColliders() {
    if (window.appState && Array.isArray(window.appState.colliders)) return window.appState.colliders;
    return window.sceneColliders || [];
  }

  function setActionState(action, pressed) {
    switch (action) {
      case 'forward': move.forward = !!pressed; break;
      case 'backward': move.backward = !!pressed; break;
      case 'left': move.left = !!pressed; break;
      case 'right': move.right = !!pressed; break;
      case 'rotateLeft': move.rotateLeft = !!pressed; break;
      case 'rotateRight': move.rotateRight = !!pressed; break;
      case 'sprintHold': move.sprint = !!pressed; break;
      case 'interact': move.interact = !!pressed; break;
      case 'crouchHold':
        targetHeight = pressed ? crouchHeight : standHeight;
        emitCrouchChange(!!pressed);
        break;
      case 'jump':
        if (pressed && onGround) {
          verticalVelocity = jumpSpeed;
          onGround = false;
          attachedPlatform = null;
        }
        break;
      default:
        break;
    }
  }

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

  function normalizeCode(e) {
    if (e.code && e.code !== 'Unidentified') return e.code;
    if (!e.key) return '';

    if (e.key === ' ') return 'Space';
    if (e.key === 'Control') return 'ControlLeft';
    if (e.key === 'Shift') return 'ShiftLeft';
    if (e.key === 'Alt') return 'AltLeft';

    if (e.key.length === 1) {
      const upper = e.key.toUpperCase();
      if (upper >= 'A' && upper <= 'Z') return `Key${upper}`;
      if (upper >= '0' && upper <= '9') return `Digit${upper}`;
    }

    return e.key;
  }

  function onKeyDown(e) {
    const code = normalizeCode(e);
    const action = getActionForCode(code);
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
        emitCrouchChange(true);
        break;
      case 'crouchToggle':
        targetHeight = (targetHeight === crouchHeight) ? standHeight : crouchHeight;
        emitCrouchChange(targetHeight === crouchHeight);
        break;
      case 'interact': move.interact = true; break;
      case 'runToggle':
        runLock = !runLock;
        emitRunLockChange();
        break;
      default:
        // fallback to existing Arrow keys handling for accessibility
        switch (code) {
          case 'ArrowUp': move.forward = true; break;
          case 'ArrowDown': move.backward = true; break;
          case 'ArrowLeft': move.left = true; break;
          case 'ArrowRight': move.right = true; break;
          case 'ShiftLeft': case 'ShiftRight': move.sprint = true; break;
          case 'ControlLeft': case 'ControlRight': targetHeight = crouchHeight; emitCrouchChange(true); break;
        }
    }
  }
  function onKeyUp(e) {
    const code = normalizeCode(e);
    const action = getActionForCode(code);
    switch (action) {
      case 'forward': move.forward = false; break;
      case 'backward': move.backward = false; break;
      case 'left': move.left = false; break;
      case 'right': move.right = false; break;
      case 'rotateLeft': move.rotateLeft = false; break;
      case 'rotateRight': move.rotateRight = false; break;
      case 'sprintHold': move.sprint = false; break;
      case 'interact': move.interact = false; break;
      case 'crouchHold':
        targetHeight = standHeight;
        emitCrouchChange(false);
        break;
      default:
        // arrow key fallbacks
        switch (code) {
          case 'ArrowUp': move.forward = false; break;
          case 'ArrowDown': move.backward = false; break;
          case 'ArrowLeft': move.left = false; break;
          case 'ArrowRight': move.right = false; break;
          case 'ShiftLeft': case 'ShiftRight': move.sprint = false; break;
          case 'ControlLeft': case 'ControlRight': targetHeight = standHeight; emitCrouchChange(false); break;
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
        emitRunLockChange();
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
      move.interact = move.interact || !!tc.interact;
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
    const sceneColliders = getSceneColliders();
    if (sceneColliders.length) {
      const pos = controls.getObject().position;

      // Effective player height: how high the camera currently sits above the ground surface.
      // This interpolates naturally with camera Y movement, so collision height transitions
      // smoothly during crouch/uncrouch instead of jumping instantly to targetHeight.
      // Using this prevents the uncrouch sideways-push bug where feet temporarily ghost
      // through the platform floor the moment targetHeight changes.
      const effectivePlayerHeight = Math.min(standHeight, Math.max(crouchHeight, pos.y - currentGroundY));

      let landedOnCollider = false;
      groundedSurface = null;
      // reset landing candidate each frame
      landingPlatform = null;
      // First pass: check for landing/snapping to top surfaces
      try {
        sceneColliders.forEach((m) => {
          try {
            const box = getMeshAABB(m);
            if (!box) return;
            // Use effectivePlayerHeight so feetY is correct whether standing or crouching
            const feetY = pos.y - effectivePlayerHeight;
            // Only snap if: falling/stationary, the ledge top is within the bottom 25% of the player
            // (box.max.y - feetY <= stepHeight), and feet are at or slightly above the surface.
            // This prevents walking into tall walls from warping you on top.
            if (verticalVelocity <= 0 && feetY <= box.max.y + 0.05 && feetY >= box.max.y - stepHeight) {
              if (pos.x >= box.min.x - playerRadius && pos.x <= box.max.x + playerRadius && pos.z >= box.min.z - playerRadius && pos.z <= box.max.z + playerRadius) {
                // snap to collider top using current `targetHeight` so crouch state is honored
                controls.getObject().position.y = box.max.y + targetHeight;
                verticalVelocity = 0;
                onGround = true;
                currentGroundY = box.max.y;
                landedOnCollider = true;
                groundedSurface = m;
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

      // Attach to platform if we landed on one, so rotation/expanded AABB won't push us off.
      // IMPORTANT: only initialise lastPlatformPos when we NEWLY attach to a platform.
      // If we updated it every frame, the inter-frame delta in the movement section below would
      // always be zero (both reads happen in the same frame) and the player would never move
      // with the platform.
      if (landedOnCollider) {
        const prevAttached = attachedPlatform;
        attachedPlatform = landingPlatform;
        if (attachedPlatform && attachedPlatform !== prevAttached && attachedPlatform.getWorldPosition) {
          // First frame attached: seed lastPlatformPos so next frame's delta is correct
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

      // Second pass: horizontal push-out + step-up, applied per-collider.
      // 3 iterations lets corner situations (two perpendicular walls) converge correctly.
      for (let iter = 0; iter < 3; iter++) {
        let anyPush = false;
        sceneColliders.forEach((m) => {
          // Skip the platform we're standing on to avoid spurious edge-pushes
          if (attachedPlatform && m === attachedPlatform) return;
          if (groundedSurface && m === groundedSurface) return;

          // Use effectivePlayerHeight so feet are always at the actual surface level,
          // whether standing, crouching, or mid-way through the transition.
          const p = resolveAABBCollision(controls.getObject().position, playerRadius, m, effectivePlayerHeight);
          if (p.lengthSq() < 1e-8) return;

          // Attempt step-up onto this collider before pushing the player away
          let stepped = false;
          try {
            const box = getMeshAABB(m);
            if (box) {
              const feetY = controls.getObject().position.y - effectivePlayerHeight;
              const topDiff = box.max.y - feetY;
              // Only step if the ledge is reachable and we're moving into it
              if (topDiff > 0 && topDiff <= stepHeight) {
                const proposed = controls.getObject().position.clone();
                proposed.y = box.max.y + targetHeight;
                // Check no other collider blocks the step destination
                let blocked = false;
                for (const other of sceneColliders) {
                  if (other === m || (attachedPlatform && other === attachedPlatform) || (groundedSurface && other === groundedSurface)) continue;
                  if (resolveAABBCollision(proposed, playerRadius, other, effectivePlayerHeight).lengthSq() > 1e-8) {
                    blocked = true;
                    break;
                  }
                }
                if (!blocked) {
                  controls.getObject().position.copy(proposed);
                  verticalVelocity = 0;
                  onGround = true;
                  currentGroundY = box.max.y;
                  groundedSurface = m;
                  stepped = true;
                  if (m.userData && m.userData.attachable) {
                    attachedPlatform = m;
                    if (attachedPlatform.getWorldPosition) attachedPlatform.getWorldPosition(lastPlatformPos);
                  }
                }
              }
            }
          } catch (_) { /* ignore individual collider errors */ }

          if (!stepped) {
            // Push the player out of the collider and cancel the velocity component pointing into it
            controls.getObject().position.add(p);
            const pushDir = p.clone().normalize();
            const velAlong = velocity.dot(pushDir);
            if (velAlong < 0) velocity.addScaledVector(pushDir, -velAlong);
          }
          anyPush = true;
        });
        if (!anyPush) break; // no collisions this iteration — converged
      }
    }

    // Keyboard rotation when unlocked
    if (!locked && (move.rotateLeft || move.rotateRight)) {
      const dir = (move.rotateRight ? 1 : 0) - (move.rotateLeft ? 1 : 0);
      controls.getObject().rotation.y -= dir * rotationSpeed * delta;
    }

    // UI-safe camera bounds — keep player inside museum walls
    const pos = controls.getObject().position;
    pos.x = Math.max(-19.65, Math.min(19.65, pos.x));
    pos.z = Math.max(-23.65, Math.min(15.65, pos.z));

    // Vertical physics -- integrate vertical velocity and apply to camera Y
    verticalVelocity += gravity * delta;
    const newY = controls.getObject().position.y + verticalVelocity * delta;

    // Smoothly interpolate camera target height for crouching.
    // heightDelta is surface-relative: compare camera Y to (groundSurface + targetHeight).
    // This prevents the branch firing on raised platforms simply because currentY > targetHeight.
    const currentY = controls.getObject().position.y;
    const heightDelta = (currentGroundY + targetHeight) - currentY;
    if (Math.abs(heightDelta) > 0.001 && onGround) {
      // Move towards target height smoothly when on ground
      const maxDelta = crouchSpeed * delta * Math.sign(heightDelta);
      const applied = Math.abs(maxDelta) > Math.abs(heightDelta) ? heightDelta : maxDelta;
      controls.getObject().position.y = currentY + applied;
      // when moving the camera height, keep vertical velocity zero
      verticalVelocity = 0;
      onGround = true;
    } else {
      // Raycast down to detect ground and slopes.
      // Only snap if we are not actively jumping upward — positive verticalVelocity means the player
      // just jumped, and snapping would kill the jump immediately.
      // raycaster.far limits detection to just below the player's feet so a jump apex over a platform
      // doesn't immediately snap the player back down before they've risen.
      const pos = controls.getObject().position.clone();
      raycaster.far = targetHeight + 0.35; // origin is 0.1 above camera, so this reaches ~0.25m below feet
      raycaster.set(new THREE.Vector3(pos.x, pos.y + 0.1, pos.z), new THREE.Vector3(0, -1, 0));
      const sceneColliders = getSceneColliders();
      const intersects = (verticalVelocity <= 0 && sceneColliders.length)
        ? raycaster.intersectObjects(sceneColliders, true)
        : [];
      if (intersects && intersects.length) {
        const hit = intersects[0];
        // compute world normal
        const normal = hit.face && hit.face.normal ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize() : new THREE.Vector3(0, 1, 0);
        const angle = Math.acos(Math.max(-1, Math.min(1, normal.dot(new THREE.Vector3(0, 1, 0)))));
        if (angle <= maxSlopeAngle) {
          // on gentle slope: snap to ground
          currentGroundY = hit.point.y;
          const groundY = hit.point.y + targetHeight;
          controls.getObject().position.y = groundY;
          verticalVelocity = 0;
          onGround = true;
        } else {
          // steep slope: treat as sliding
          onGround = false;
          controls.getObject().position.y = newY;
          // Slide down steep slopes by projecting gravity onto slope tangent plane.
          const gravityVec = new THREE.Vector3(0, gravity, 0);
          const downhill = gravityVec.sub(normal.clone().multiplyScalar(gravityVec.dot(normal)));
          downhill.y = 0;
          if (downhill.lengthSq() > 1e-8) {
            downhill.normalize();
            const slideSpeed = Math.min(maxSpeed * 0.7, Math.max(0.6, -gravity * delta * 0.25));
            controls.getObject().position.addScaledVector(downhill, slideSpeed * delta);
          }
        }
      } else {
        // No ground intersection; apply vertical physics and ground collision against flat ground at y=0
        const groundY = Math.min(targetHeight, standHeight); // if target lower (crouching), allow lower ground
        if (newY <= groundY) {
          // Snap to the current targetHeight (crouch or stand)
          currentGroundY = 0;
          controls.getObject().position.y = targetHeight;
          verticalVelocity = 0;
          onGround = true;
        } else {
          controls.getObject().position.y = newY;
          onGround = false;
        }
      }
    }

    // Head-bob effect — apply subtle vertical oscillation while walking on ground
    if (headBobEnabled && onGround && velocity.lengthSq() > 0.5) {
      headBobTime += delta * headBobFrequency;
      controls.getObject().position.y += Math.sin(headBobTime * Math.PI * 2) * headBobAmplitude;
    } else {
      // Smoothly decay bob phase so it doesn't stop mid-bounce
      headBobTime *= 0.9;
    }
  }

  function updateInteractionRaycast() {
    const interactables = (window.appState && Array.isArray(window.appState.interactables)) ? window.appState.interactables : [];
    if (!interactables.length) {
      if (currentTarget) { currentTarget = null; window.dispatchEvent(new CustomEvent('interacttargetchange', { detail: { target: null } })); }
      return;
    }
    camera.getWorldDirection(interactDir);
    interactRaycaster.set(camera.position, interactDir);
    const meshes = interactables.map(i => i.mesh);
    const hits = interactRaycaster.intersectObjects(meshes, false);
    let newTarget = null;
    if (hits.length) {
      const hitMesh = hits[0].object;
      newTarget = interactables.find(i => i.mesh === hitMesh) || null;
    }
    if (newTarget !== currentTarget) {
      currentTarget = newTarget;
      window.dispatchEvent(new CustomEvent('interacttargetchange', { detail: { target: currentTarget } }));
    }
    // Rising-edge interact press
    if (move.interact && !prevInteract && currentTarget) {
      window.dispatchEvent(new CustomEvent('interactaction', { detail: { target: currentTarget } }));
    }
    prevInteract = move.interact;
  }
  const api = {
    lock() { controls.lock(); },
    unlock() { controls.unlock(); },
    isLocked() { return locked || !!window.__FORCE_LOCKED; },
    getControls() { return controls; },
    update(delta) { update(delta); updateInteractionRaycast(); },
    setActionState,
    getCurrentTarget() { return currentTarget; },
    getStatus() { return { stamina, maxStamina, runLock, onGround, crouched: targetHeight === crouchHeight, gamepadConnected, currentTarget, headBob: headBobEnabled }; },
    toggleRunLock() { runLock = !runLock; emitRunLockChange(); },
    setHeadBob(on) { headBobEnabled = !!on; }
  };

  // show hint initially
  if (hint) hint.classList.remove('hidden');

  return api;
}
