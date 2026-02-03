import * as THREE from 'three';

// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf0f0f5);

// Camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 1.6, 5);

// Player / Controls (PointerLock)
import { initPlayer } from './player.js';
const player = initPlayer(camera, document.body);
// expose globally for UI to request pointer lock
window.player = player;
// expose camera for tests and debug
window.appCamera = camera;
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
scene.add(dir);

// Ground
const groundGeo = new THREE.PlaneGeometry(200, 200);
const groundMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Demo exhibit (rotating cube)
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const boxMat = new THREE.MeshStandardMaterial({ color: 0x156289, metalness: 0.3, roughness: 0.6 });
const box = new THREE.Mesh(boxGeo, boxMat);
box.position.set(0, 0.5, 0);
box.castShadow = true;
box.userData.attachable = false; // rotating demo cube should not attach platform behavior
scene.add(box);

// Register scene colliders for simple collision detection
window.sceneColliders = window.sceneColliders || [];
window.sceneColliders.push(box);

// Parkour section: several platforms including a moving platform
window.parkourPlatforms = window.parkourPlatforms || [];
function createParkour() {
  const platformGeo = new THREE.BoxGeometry(1.2, 0.25, 1.2);
  const staticMat = new THREE.MeshStandardMaterial({ color: 0xffb74d });
  const movingMat = new THREE.MeshStandardMaterial({ color: 0x90caf9 });

  const baseZ = -4;
  // Start platform
  const p0 = new THREE.Mesh(platformGeo, staticMat);
  p0.position.set(0, 0.125, baseZ);
  p0.receiveShadow = true; p0.castShadow = true;
  scene.add(p0); window.sceneColliders.push(p0);

  // static stepping platforms
  for (let i = 1; i <= 3; i++) {
    const p = new THREE.Mesh(platformGeo, staticMat);
    p.position.set((i % 2 === 0 ? -1 : 1) * 1.5, 0.125 + i * 0.05, baseZ - i * 1.6);
    p.receiveShadow = true; p.castShadow = true;
    p.userData.attachable = true;
    scene.add(p); window.sceneColliders.push(p);
  }

  // moving platform (oscillates along X)
  const mp = new THREE.Mesh(platformGeo, movingMat);
  mp.position.set(0, 0.4, baseZ - 4.8);
  mp.receiveShadow = true; mp.castShadow = true;
  mp.userData.move = { type: 'oscillate', axis: 'x', amplitude: 1.2, speed: 1.0, base: mp.position.clone() };
  mp.userData.attachable = true;
  scene.add(mp); window.sceneColliders.push(mp); window.parkourPlatforms.push(mp);

  // Final landing platform
  const pEnd = new THREE.Mesh(platformGeo, staticMat);
  pEnd.position.set(0, 0.125, baseZ - 6.6);
  pEnd.receiveShadow = true; pEnd.castShadow = true;
  scene.add(pEnd); window.sceneColliders.push(pEnd);

  // move the camera/player starting point near p0
  camera.position.set(0, 1.6, baseZ + 2.0);
}
createParkour();

// Resize handler
window.addEventListener('resize', onWindowResize);
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- Routing & camera transitions ---
import { initRouter } from './router.js';

const routes = {
  '/': new THREE.Vector3(0, 1.6, 5),
  '/about': new THREE.Vector3(5, 1.6, 0),
  '/skills': new THREE.Vector3(-5, 1.6, 0),
  '/projects': new THREE.Vector3(0, 1.6, -5)
};

let cameraMove = null; // { from, to, duration, start }
function moveCameraTo(target, duration = 1.0) {
  cameraMove = { from: camera.position.clone(), to: target.clone(), duration, start: clock.getElapsedTime() };
}

initRouter((route) => {
  const targetPos = routes[route] || routes['/'];
  moveCameraTo(targetPos, 1.0);
  // simple active link toggle
  document.querySelectorAll('.nav-link').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === ('#' + route));
  });
});

import { loadAssets } from './loader.js';

// Expose a startLoading helper for the UI to call
window.startLoading = (onProgress = () => {}) => {
  return loadAssets((pct) => {
    try { onProgress(pct); } catch (e) { /* noop */ }
  });
};

// HUD init
import { initHud } from './hud.js';
const hud = initHud();

// Touch controls (mobile)
import { initTouchControls } from './touchControls.js';
let touchControls = null;
if ('ontouchstart' in window) {
  touchControls = initTouchControls();
  window.touchControls = touchControls;
} else {
  // create placeholder for accessibility/layout
  const ph = document.getElementById('touchControlsPlaceholder');
  if (ph) ph.setAttribute('aria-hidden', 'true');
} 

// Animation loop
const clock = new THREE.Clock();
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

  box.rotation.y += delta * 0.5;

  // Update moving parkour platforms
  if (window.parkourPlatforms && window.parkourPlatforms.length) {
    window.parkourPlatforms.forEach(p => {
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

  // Only force camera lookAt when not pointer-locked and not using controls rotation
  if (!playerLocked && !cameraMove) {
    camera.lookAt(0, 1.6, 0);
  }

  renderer.render(scene, camera);
}
animate();
