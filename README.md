# Portfolio Museum

Interactive first-person 3D portfolio prototype built with Three.js + Vite.

## Requirements

- Node.js 18+
- npm 9+

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`).

Do not open `index.html` directly via `file://`, because this project uses bare module imports (for example `three`) that require Vite to resolve.

## Scripts

- `npm run dev` — start development server
- `npm run build` — production build
- `npm run preview` — preview built app
- `npm run test:e2e` — Playwright end-to-end tests

## Project structure

- `src/js/main.js` — scene bootstrap, render loop, route camera transitions, moving platforms
- `src/js/player.js` — movement, sprint/stamina, jump/crouch, collision handling
- `src/js/ui.js` — overlay, loading UI, settings modal/keybinding interactions
- `src/js/hud.js` — stamina + status HUD updates
- `src/js/router.js` — hash-based routing helper
- `src/js/collider.js` — AABB collision helpers
- `tests/` — Playwright movement/collision/crouch/parkour tests

## Troubleshooting

### Failed to resolve module specifier "three"

You are likely launching the app outside Vite. Start with:

```bash
npm run dev
```

### Playwright browser launch fails on Linux container

If Chromium dependencies are missing, run:

```bash
npx playwright install --with-deps
```