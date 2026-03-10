import * as THREE from 'three';

let active = false;
let helpers = [];
let rayHelper = null;
const debugHud = document.getElementById('debugHud');
let fpsFrames = 0;
let fpsTime = 0;
let fpsValue = 0;

function clearHelpers(scene) {
  helpers.forEach(h => scene.remove(h));
  helpers = [];
  if (rayHelper) { scene.remove(rayHelper); rayHelper = null; }
}

function showColliders(scene, appState) {
  if (!appState.colliders) return;
  appState.colliders.forEach(mesh => {
    const box = new THREE.BoxHelper(mesh, 0x00ff00);
    scene.add(box);
    helpers.push(box);
  });
}

function showInteractables(scene, appState) {
  if (!appState.interactables) return;
  appState.interactables.forEach(entry => {
    if (!entry.bounds) return;
    const helper = new THREE.Box3Helper(entry.bounds, 0xffff00);
    scene.add(helper);
    helpers.push(helper);
  });
}

function showRay(scene, camera) {
  if (rayHelper) { scene.remove(rayHelper); rayHelper = null; }
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  rayHelper = new THREE.ArrowHelper(dir, camera.position.clone(), 3.0, 0xff0044, 0.15, 0.08);
  scene.add(rayHelper);
}

export function initDebug(appState) {
  const enabled = new URLSearchParams(window.location.search).has('debug');

  function toggle() {
    active = !active;
    if (active) {
      showColliders(appState.scene, appState);
      showInteractables(appState.scene, appState);
      if (debugHud) debugHud.classList.remove('hidden');
    } else {
      clearHelpers(appState.scene);
      if (debugHud) debugHud.classList.add('hidden');
    }
  }

  if (enabled) toggle();

  window.addEventListener('keydown', (e) => {
    if (e.code === 'F3') { e.preventDefault(); toggle(); }
  });

  return {
    isActive() { return active; },
    update(delta) {
      if (!active) return;

      // FPS counter
      fpsFrames++;
      fpsTime += delta;
      if (fpsTime >= 0.5) {
        fpsValue = Math.round(fpsFrames / fpsTime);
        fpsFrames = 0;
        fpsTime = 0;
      }

      // Update helpers
      helpers.forEach(h => { if (h.update) h.update(); });

      // Update ray
      showRay(appState.scene, appState.camera);

      // Update debug HUD text
      const pos = appState.camera.position;
      if (debugHud) {
        debugHud.textContent = `FPS: ${fpsValue} | Pos: ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)} | Colliders: ${appState.colliders.length} | Interactables: ${appState.interactables.length}`;
      }
    }
  };
}
