import * as THREE from 'three';
import { initPlayer } from './player.js';
import { initRouter } from './router.js';
import { loadAssets } from './loader.js';
import { initHud } from './hud.js';
import { initTouchControls } from './touchControls.js';
import { createMuseum } from './museum.js';
import { createParkour } from './parkour.js';
import { registerInteractable, updateInteractableBounds } from './interactables.js';
import { initDebug } from './debug.js';
import { createExhibitFrames, createFeaturedPodiums } from './exhibitFrames.js';
import { open as openExhibitModal, getIsOpen as isExhibitModalOpen } from './exhibitModal.js';

// Reduced-motion preference
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf0f0f5);
scene.fog = new THREE.Fog(0xf0f0f5, 15, 45);

// Camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 1.6, 5);

// Player / Controls (PointerLock)
const player = initPlayer(camera, document.body);
// expose globally for UI to request pointer lock
window.player = player;
// Disable head-bob when reduced-motion is preferred
if (reducedMotion && player.setHeadBob) player.setHeadBob(false);
// expose camera for tests and debug
window.appCamera = camera;
// expose scene/THREE for tests and debug helpers
window.scene = scene;
window.THREE = THREE;

const appState = {
  scene,
  camera,
  player,
  colliders: [],
  parkourPlatforms: [],
  interactables: []
};
window.appState = appState;

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.getElementById('app').appendChild(renderer.domElement);

// Lights
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
hemi.position.set(0, 50, 0);
scene.add(hemi);

const dir = new THREE.DirectionalLight(0xffffff, 0.8);
dir.position.set(5, 10, 7.5);
dir.castShadow = true;
dir.shadow.mapSize.width = 1024;
dir.shadow.mapSize.height = 1024;
dir.shadow.camera.left = -25;
dir.shadow.camera.right = 25;
dir.shadow.camera.top = 25;
dir.shadow.camera.bottom = -25;
dir.shadow.camera.near = 0.5;
dir.shadow.camera.far = 50;
dir.shadow.bias = -0.001;
scene.add(dir);

createMuseum(scene, appState);

// Demo exhibit (rotating cube)
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const boxMat = new THREE.MeshStandardMaterial({ color: 0x156289, metalness: 0.3, roughness: 0.6 });
const box = new THREE.Mesh(boxGeo, boxMat);
box.position.set(0, 0.5, 0);
box.castShadow = true;
box.userData.attachable = false; // rotating demo cube should not attach platform behavior
box.userData.exhibitId = 'demo_cube';
scene.add(box);

// Register scene colliders for simple collision detection
appState.colliders.push(box);
window.sceneColliders = appState.colliders;
registerInteractable(appState, {
  id: 'demo_cube',
  mesh: box,
  type: 'artwork',
  label: 'Rotating Demo Cube',
  padding: 0.2
});

// Parkour section: several platforms including a moving platform
window.parkourPlatforms = appState.parkourPlatforms;
const parkour = createParkour(scene, appState, camera);
parkour.platforms.forEach((platform, index) => {
  registerInteractable(appState, {
    id: platform.userData.exhibitId || `parkour_platform_${index}`,
    mesh: platform,
    type: platform.userData.move ? 'moving-platform' : 'platform',
    label: platform.userData.move ? 'Moving Parkour Platform' : `Parkour Platform ${index + 1}`,
    padding: 0.1
  });
});
window.interactableVolumes = appState.interactables;

// Debug visualization
const debug = initDebug(appState);

// Exhibit framed artworks on walls
const exhibitPieces = createExhibitFrames(scene, appState);

// Featured project podiums
const podiums = createFeaturedPodiums(scene, appState);

// Resize handler
window.addEventListener('resize', onWindowResize);
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- Routing & camera transitions ---
const routes = {
  '/': new THREE.Vector3(0, 1.6, -2),
  '/about': new THREE.Vector3(5, 1.6, 0),
  '/skills': new THREE.Vector3(-5, 1.6, 0),
  '/projects': new THREE.Vector3(0, 1.6, -5)
};

const clock = new THREE.Clock();

let cameraMove = null; // { from, to, duration, start }
function moveCameraTo(target, duration = 1.0) {
  cameraMove = { from: camera.position.clone(), to: target.clone(), duration, start: clock.getElapsedTime() };
}

function setActiveNavLink(route) {
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === (`#${route}`));
  });
}

initRouter((route) => {
  const targetPos = routes[route] || routes['/'];
  moveCameraTo(targetPos, 1.0);
  setActiveNavLink(route);
});

// Expose a startLoading helper for the UI to call
window.startLoading = (onProgress = () => {}) => {
  return loadAssets((pct) => {
    try { onProgress(pct); } catch (e) { /* noop */ }
  });
};

// HUD init
const hud = initHud();

// Touch controls (mobile)
if ('ontouchstart' in window) {
  window.touchControls = initTouchControls();
} else {
  // create placeholder for accessibility/layout
  const ph = document.getElementById('touchControlsPlaceholder');
  if (ph) ph.setAttribute('aria-hidden', 'true');
} 

// --- Interaction highlight ---
let highlightedMesh = null;
const savedEmissive = new THREE.Color();

window.addEventListener('interacttargetchange', (e) => {
  // Restore previous highlight
  if (highlightedMesh && highlightedMesh.material) {
    highlightedMesh.material.emissive.copy(savedEmissive);
    highlightedMesh = null;
  }
  // Apply new highlight
  const target = e.detail && e.detail.target;
  if (target && target.mesh && target.mesh.material && target.mesh.material.emissive) {
    highlightedMesh = target.mesh;
    savedEmissive.copy(highlightedMesh.material.emissive);
    highlightedMesh.material.emissive.set(0x335599);
  }
});

// --- Exhibit dolly transition state ---
let exhibitDolly = null; // { from, to, duration, elapsed, exhibitId }

window.addEventListener('interactaction', (e) => {
  const target = e.detail && e.detail.target;
  if (!target) return;
  // Open exhibit modal if this interactable has exhibit content
  if (target.id && !isExhibitModalOpen() && !exhibitDolly) {
    // Resolve podium IDs to base exhibit ID
    const exhibitId = target.id.endsWith('_podium') ? target.id.replace('_podium', '') : target.id;
    if (reducedMotion) {
      // Skip dolly animation, open immediately
      openExhibitModal(exhibitId);
      return;
    }
    // Compute a position slightly in front of the exhibit mesh
    const meshPos = new THREE.Vector3();
    if (target.mesh) target.mesh.getWorldPosition(meshPos);
    const camPos = camera.position.clone();
    // Dolly to 60% of the way toward the exhibit
    const dollyTarget = camPos.clone().lerp(meshPos, 0.6);
    dollyTarget.y = camera.position.y; // keep same height
    exhibitDolly = { from: camPos, to: dollyTarget, duration: 0.35, elapsed: 0, exhibitId };
  }
});

// --- Proximity detection ---
const proximityRadius = 5.0; // meters
const activeProximity = new Set();
const _proxVec = new THREE.Vector3();

function updateProximity() {
  if (!appState.interactables.length) return;
  const camPos = camera.position;
  let closestInRange = null;
  let closestDist = Infinity;

  appState.interactables.forEach((entry) => {
    if (!entry || !entry.bounds) return;
    entry.bounds.getCenter(_proxVec);
    const dist = camPos.distanceTo(_proxVec);
    const wasInside = activeProximity.has(entry.id);

    if (dist < proximityRadius) {
      if (!wasInside) {
        activeProximity.add(entry.id);
        window.dispatchEvent(new CustomEvent('proximityenter', { detail: { target: entry } }));
      }
      if (dist < closestDist) { closestDist = dist; closestInRange = entry; }
    } else if (wasInside) {
      activeProximity.delete(entry.id);
      window.dispatchEvent(new CustomEvent('proximityleave', { detail: { target: entry } }));
    }
  });

  if (closestInRange && hud) {
    hud.showProximity(closestInRange.label || closestInRange.id);
  } else if (hud) {
    hud.hideProximity();
  }
}

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  // player update for movement
  if (window.player && window.player.update) {
    window.player.update(delta);
  }

  // update HUD from player status
  if (window.player && window.player.getStatus && hud) {
    hud.update(window.player.getStatus());
  }

  updateInteractableBounds(appState);
  updateProximity();

  box.rotation.y += delta * (reducedMotion ? 0 : 0.5);

  // Rotate featured podium showcase cubes
  if (!reducedMotion) {
    podiums.forEach(p => {
      if (p.mesh) { p.mesh.rotation.y += delta * 0.8; p.mesh.rotation.x = Math.sin(clock.getElapsedTime() * 0.5) * 0.15; }
    });
  }

  // Update moving parkour platforms
  if (appState.parkourPlatforms.length) {
    appState.parkourPlatforms.forEach(p => {
      const mv = p.userData.move;
      if (!mv) return;
      if (mv.type === 'oscillate') {
        const t = clock.getElapsedTime() * mv.speed;
        const offset = Math.sin(t) * mv.amplitude;
        p.position.copy(mv.base);
        if (mv.axis === 'x') p.position.x += offset;
        else if (mv.axis === 'y') p.position.y += offset;
        else if (mv.axis === 'z') p.position.z += offset;
      }
    });
  }

  // camera transition lerp (only when pointer lock is NOT active)
  const playerLocked = (window.player && window.player.isLocked && window.player.isLocked());

  // Exhibit dolly animation
  if (exhibitDolly) {
    exhibitDolly.elapsed += delta;
    const t = Math.min(1, exhibitDolly.elapsed / exhibitDolly.duration);
    const eased = t * (2 - t); // ease-out quad
    camera.position.lerpVectors(exhibitDolly.from, exhibitDolly.to, eased);
    if (window.player && window.player.getControls) {
      try { window.player.getControls().getObject().position.copy(camera.position); } catch (_) {}
    }
    if (t >= 1) {
      const eid = exhibitDolly.exhibitId;
      exhibitDolly = null;
      openExhibitModal(eid);
    }
  }

  if (!playerLocked && cameraMove) {
    const t = Math.min(1, (clock.getElapsedTime() - cameraMove.start) / cameraMove.duration);
    camera.position.lerpVectors(cameraMove.from, cameraMove.to, t);
    if (t >= 1) {
      // sync player controls object to camera position for later pointer lock
      if (window.player && window.player.getControls) {
        try { window.player.getControls().getObject().position.copy(camera.position); } catch (e) { /* ignore */ }
      }
      cameraMove = null;
    }
  }

  renderer.render(scene, camera);

  // Debug overlay update
  if (debug && debug.isActive()) debug.update(delta);
}
animate();
