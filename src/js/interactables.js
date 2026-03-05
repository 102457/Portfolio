import * as THREE from 'three';

export function registerInteractable(appState, options) {
  const { id, mesh, type = 'exhibit', label = '', padding = 0.15 } = options;
  if (!id || !mesh) return null;

  const bounds = new THREE.Box3().setFromObject(mesh).expandByScalar(padding);
  const interactable = { id, type, label, mesh, padding, bounds };
  appState.interactables.push(interactable);
  return interactable;
}

export function updateInteractableBounds(appState) {
  if (!appState || !Array.isArray(appState.interactables)) return;
  appState.interactables.forEach((entry) => {
    if (!entry || !entry.mesh || !entry.bounds) return;
    entry.bounds.setFromObject(entry.mesh).expandByScalar(entry.padding ?? 0.15);
  });
}
