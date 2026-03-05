import * as THREE from 'three';

const LOAD_TIMEOUT_MS = 8000;
const SIMULATED_ASSET_URLS = ['/favicon.ico?1', '/favicon.ico?2', '/favicon.ico?3', '/favicon.ico?4', '/favicon.ico?5'];

export function loadAssets(onProgress = () => {}) {
  return new Promise((resolve) => {
    const manager = new THREE.LoadingManager();
    const errors = [];
    let finished = false;
    let safetyTimeout = null;

    manager.onStart = (url, itemsLoaded, itemsTotal) => {
      onProgress(0, url);
      // start a safety timeout in case loading stalls
      safetyTimeout = setTimeout(() => {
        if (!finished) {
          finished = true;
          console.warn('Loading timed out, resolving with errors:', errors);
          resolve({ errors });
        }
      }, LOAD_TIMEOUT_MS);
    };

    manager.onProgress = (url, itemsLoaded, itemsTotal) => {
      const pct = Math.round((itemsLoaded / itemsTotal) * 100);
      onProgress(pct, url);
    };

    manager.onLoad = () => {
      if (safetyTimeout) clearTimeout(safetyTimeout);
      finished = true;
      onProgress(100);
      resolve({ errors });
    };

    manager.onError = (url) => {
      console.warn('Asset failed to load:', url);
      errors.push(url);
      // do not reject — we continue and resolve with the list of failed assets
    };

    // Simulated asset list: use favicon.ico (provided by user) with query strings
    const loader = new THREE.TextureLoader(manager);
    SIMULATED_ASSET_URLS.forEach((url) => loader.load(url, () => {}, undefined, () => {}));
  });
} 
