// Simple hash-based router for SPA deep links
export function initRouter(handler) {
  function emitRoute() {
    // Normalize hash to route starting with '/'
    let hash = window.location.hash.replace(/^#/, '') || '/';
    if (!hash.startsWith('/')) hash = '/' + hash;
    handler(hash);
  }

  window.addEventListener('hashchange', emitRoute);
  window.addEventListener('load', emitRoute);
  emitRoute();

  return {
    navigate(route) { if (!route.startsWith('/')) route = '/' + route; location.hash = route; }
  };
}
