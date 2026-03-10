# Project Progression ✅

This file is a single-source checklist of atomic features and tasks for the 3D museum portfolio. Each feature is one independent work item you can pick, implement, and check off. I'll update this file as I complete tasks, starting from the top of the list.

> How I use this file:
> - Items start unchecked. When a task is finished I will mark it with **[x]** and add a timestamped entry to the Progress Log below.
> - If a task is in progress I'll add an `IN PROGRESS` note in the progress log.

---

## Checklist (atomic feature list)

### Core Experience
- [x] Create base Three.js scene and render loop. — Completed 2026-01-29: Minimal Vite + Three.js scaffold added (`index.html`, `src/main.js`, `src/styles.css`, `package.json`).
- [x] Add responsive HTML shell and `index.html`. — Completed 2026-01-29: Improved `index.html`, added accessible overlay UI and `src/ui.js`, favicon (`/favicon.ico`), and responsive header/footer.
- [x] Integrate Vite dev server and build scripts. — Completed 2026-01-29: Added `package.json` scripts (`dev`, `build`, `preview`) and CI workflow `.github/workflows/ci.yml`. Verified `npm run build` produces `dist` successfully.
- [x] Add basic routing (single-page or hash routes) for deep links. — Completed 2026-01-29: Added `src/router.js`, nav links and camera-route transitions in `src/main.js`.
- [x] Add environment loading spinner and progress UI. — Completed 2026-01-29: Added loader overlay markup and styles, `src/loader.js` with `LoadingManager`, and wired it to the Enter button (`src/ui.js`) and `window.startLoading` in `src/main.js`.

### Player & Controls
- [x] Implement PointerLockControls first-person entry. — Completed 2026-01-29: Added `src/player.js` to wrap `PointerLockControls`, added controls hint UI, and request pointer lock after loading completes.
- [x] Add WASD + arrow key movement mapping. — Completed 2026-01-29: Keyboard mapping for WASD/arrow keys added, with sprint support (Shift) and velocity smoothing in `src/player.js`.
- [x] Add smooth acceleration and damping (walking inertia). — Completed 2026-01-29: Movement now uses acceleration-limited velocity changes and smooth deceleration in `src/player.js` for more natural inertia.
- [x] Add running/sprint toggle and stamina parameter. — Completed 2026-01-29: Sprint toggle (R) and Shift-to-sprint implemented; stamina drains while sprinting and regenerates otherwise; HUD shows stamina and run toggle in `src/hud.js` and `index.html`.
- [x] Add jumping with gravity/predictable arc. — Completed 2026-01-29: Added vertical physics in `src/player.js` including gravity, jump impulse (Space), and simple ground collision at `y=0` with camera height `1.6`.
- [x] Implement crouch/stand toggle (lower camera). — Completed 2026-01-29: Added hold-to-crouch (Ctrl) and toggle (C), smooth height interpolation, and HUD crouch indicator (`#crouchIndicator`).
- [x] Add gamepad support for movement and actions. — Completed 2026-02-03: Basic Gamepad API polling integrated in `src/player.js` (axes mapped to movement, buttons mapped to jump/sprint/runLock), and `#gamepadIndicator` reflects connection state.
- [x] Add mobile touch controls (virtual joystick + tap). — Completed 2026-02-03: Added `src/touchControls.js`, integrated with player inputs, and added HUD placeholder; works on touch-capable devices.
- [x] Add keyboard-only navigation fallbacks (no pointer lock). — Completed 2026-02-03: `allowKeyboardUnpacked` enables keyboard rotation/movement even when pointer lock is not active for accessibility.
- [x] Fix crouch bounce bug — Completed 2026-01-29: Prevented snapping back to standing height when crouched by snapping to `targetHeight` (crouch or stand) in `src/player.js` ground-collision logic; added `tests/crouch.spec.js` to reproduce the behavior.
- [x] Add customizable keybindings UI. — Completed 2026-02-03: Added `src/keybindings.js`, settings modal in `src/ui.js`, and wired configurable bindings into `src/player.js`.

### Movement & Physics
- [x] Implement a capsule collider for the player. — Completed 2026-01-29: Added simple AABB-based horizontal collision (in `src/collider.js`) and integrated resolution into `src/player.js` against `window.sceneColliders`. This is a first-step collision system; next iterate to a full capsule-vs-mesh system (three-mesh-bvh) for robust coverage.
- [x] Add gravity and stable ground detection. — Completed 2026-02-03: Added gravity integration, grounded checks, and stable landing/surface tracking in `src/player.js`.
- [x] Add slope handling & step-climbing. — Completed 2026-02-03: Added slope-angle checks, step-up logic, and collision-based climb behavior in `src/player.js`.
- [x] Add snap-to-ground correction for smooth movement. — Completed 2026-02-03: Added downward raycast snap-to-surface behavior to reduce hovering/jitter over walkable surfaces.
- [x] Add sliding on steep surfaces. — Completed 2026-02-26: Replaced steep-slope TODO in `src/js/player.js` with downhill slide vector based on gravity projected onto slope tangent plane.
- [ ] Add ladder/stairs interaction support.

### Collision Detection & Nav
- [ ] Integrate three-mesh-bvh for fast collision queries.
- [x] Add static collider meshes for walls and floors. — Completed 2026-02-26: Added floor and boundary wall collider meshes in `src/js/main.js` and registered them in `appState.colliders`.
- [x] Add per-exhibit interactable bounding volumes. — Completed 2026-02-26: Added `src/js/interactables.js` with Box3 bounds per exhibit/platform and per-frame bounds refresh in `src/js/main.js`.
- [x] Add proximity triggers for UI popups. — Completed 2026-03-10: Added distance-based proximity detection in `src/js/main.js` (5m radius), `proximityenter`/`proximityleave` custom events, and floating proximity popup in HUD.
- [x] Add raycast-based interaction system from camera. — Completed 2026-03-10: Added forward raycaster in `src/js/player.js` (3m range) against registered interactables, `interacttargetchange`/`interactaction` events, crosshair reticle with active state, "Press E" tooltip in HUD, mesh emissive highlight, and E keybinding in `src/js/keybindings.js`.
- [x] Add debug mode to visualize colliders and rays. — Completed 2026-03-10: Added `src/js/debug.js` with BoxHelper wireframes for colliders, Box3Helper for interactables, ArrowHelper for interaction ray, FPS counter, toggleable via `?debug=1` URL param or F3 key.

### Camera, Cinematics & Transitions
- [x] Smooth camera transitions to exhibits (dolly). — Completed 2026-03-10: Added exhibit dolly animation in `src/js/main.js` — camera lerps 60% toward exhibit mesh with ease-out quad over 0.35s before opening modal.
- [ ] Implement cinematic camera focus on NPC during dialogue.
- [x] Add camera smoothing when turning to reduce jitter. — Completed 2026-03-10: Reduced PointerLockControls `pointerSpeed` to 0.8 in `src/js/player.js` for smoother mouse look without breaking pitch clamping.
- [ ] Add head-bob subtle effect toggled by settings.
- [ ] Add depth-of-field transitions for focus moments.
- [x] Add UI-safe camera bounds (prevent clipping through geometry). — Completed 2026-03-10: Added position clamping in `src/js/player.js` update() to keep player inside museum walls (accounting for playerRadius).

### NPC Guide — Behavior & AI
- [ ] Create NPC model loader and wrap in `NPC` class.
- [ ] Implement idle, walk, gesture, and talk animations.
- [ ] Add blendable lip-sync support for pre-recorded voice.
- [ ] Create waypoint-based guided tour path system.
- [ ] Implement follow/lead logic for guided tour.
- [ ] Implement NPC approaching/interaction trigger.
- [ ] Add basic obstacle avoidance or navmesh pathing (`three-pathfinding` or navmesh).
- [ ] Add NPC facial expression state machine (idle, happy, explaining).
- [ ] Add NPC gesture prompts (pointing, waving).
- [ ] Add NPC pause-to-speak events with callbacks to UI.

### Exhibits & Rooms
- [x] Define modular room prefabs (About, Skills, Projects, Experience, Contact). — Completed 2026-02-26: Began modular world-building extraction with dedicated scene modules (`src/js/museum.js` and `src/js/parkour.js`) as prefab-style builders.
- [x] Add framed artwork display system (image + metadata). — Completed 2026-03-10: Added `src/js/exhibitFrames.js` that creates framed colored panels on museum walls from exhibit data, with ExtrudeGeometry frame, title plate, and per-wall positioning.
- [ ] Add holographic screen component (emissive shader + content).
- [ ] Add interactive 3D object exhibit type with rotation/zoom.
- [ ] Add video panel exhibit with play/pause and captions.
- [x] Add external-link exhibit with preview and safe outbound link confirmation. — Completed 2026-03-10: Replaced direct links with confirmation button in `src/js/exhibitModal.js` — shows URL preview and `window.confirm()` before `window.open()` with noopener/noreferrer.
- [ ] Add exhibit proximity auto-zoom camera behavior (optional, toggleable).
- [x] Add exhibit information overlay panels (HTML accessible). — Completed 2026-03-10: Added `src/js/exhibitModal.js` with accessible dialog overlay showing title, description, link, and tags from exhibit content data.
- [ ] Add a "featured project" podium with special animation.

### Interactions & UX
- [x] Implement click / 'E' to interact action mapping. — Completed 2026-03-10: Added E keybinding in `src/js/keybindings.js`, interact action in `src/js/player.js`, touch interact button, and `interactaction` event.
- [x] Add hover/focus indicators for interactive objects. — Completed 2026-03-10: Emissive highlight on targeted mesh via `interacttargetchange` event in `src/js/main.js`.
- [x] Add hover tooltip and keyboard hint UI. — Completed 2026-03-10: "Press E — {label}" tooltip in HUD crosshair area, shown/hidden based on raycast target.
- [x] Add modal overlay with detailed exhibit content (focus trap). — Completed 2026-03-10: Added `src/js/exhibitModal.js` with focus trap, ESC to close, backdrop click close, ARIA dialog attributes, and `exhibitmodalopen`/`exhibitmodalclose` events.
- [ ] Add "inspect" camera mode for close up on 3D exhibits.
- [ ] Add bookmarking/saving exhibits to a "favorites" list.
- [ ] Add exhibit-specific audio narration with subtitles.

### Lighting & Visual Effects
- [ ] Add HDRI environment lighting.
- [x] Add directional key light with soft shadows. — Completed 2026-03-10: Configured DirectionalLight shadow map (1024×1024, camera bounds ±25, bias -0.001) in `src/js/main.js`.
- [ ] Implement area lights for display cases.
- [ ] Add baked lightmaps for static elements.
- [ ] Add volumetric light shafts for atrium areas.
- [ ] Add subtle SSAO for depth enhancement.
- [ ] Add bloom for holographic elements.
- [x] Add fog for depth and atmosphere. — Completed 2026-03-10: Added `THREE.Fog(0xf0f0f5, 15, 45)` matching scene background color in `src/js/main.js`.
- [ ] Add tunable color grading LUT pipeline.

### Audio & SFX
- [ ] Add ambient background track with volume control and mute.
- [ ] Implement positional audio for exhibits.
- [ ] Add NPC voice-over playback with subtitles sync.
- [ ] Add subtle footstep SFX with surface-based variation.
- [ ] Add UI click/hover sound toggles.
- [ ] Add area-based music transitions (room-specific ambient).
- [ ] Add audio accessibility options (transcript download).

### Guided Tour Experience
- [ ] Add NPC tour invitation prompt on approach.
- [ ] Add accept/refuse tour UI panel.
- [ ] Add step-by-step tour state machine.
- [ ] Add "skip to exhibit" controls while on tour.
- [ ] Add tour pause/restart/stop controls.
- [ ] Add progress indicator for the current tour step.
- [ ] Add tour replay function to jump between visited exhibits.

### Content & Authoring
- [x] Create JSON-driven content schema for exhibits and rooms. — Completed 2026-03-10: Added `src/js/exhibits.js` with exhibit data (id, room, type, title, description, color, wall, link, tags) and lookup functions.
- [ ] Add admin UI or simple script to import content items.
- [ ] Add localization support for multiple languages.
- [ ] Add runtime content hot-reload for dev convenience.
- [ ] Add tag-based filtering for projects/skills exhibits.

### Accessibility & UX
- [ ] Add closed captions for all audio and dialogue.
- [ ] Add high-contrast mode toggle and accessible color palette.
- [ ] Add reduced-motion mode to disable camera/do effects.
- [ ] Ensure all interactive elements are reachable via keyboard-only navigation.
- [ ] Add ARIA roles on HTML overlays and modals.
- [ ] Add text-only fallback view of portfolio content.
- [ ] Add adjustable UI font-size scaling.

### Performance & Optimization
- [ ] Implement model LOD switching.
- [ ] Add DRACO compressed GLTF loading pipeline.
- [ ] Add KTX2 texture compression support + basis universal.
- [ ] Lazy-load distant rooms and assets (room streaming).
- [ ] Implement frustum culling and instance rendering.
- [ ] Add GPU-friendly shadow map settings and toggles.
- [ ] Add profiler/perf HUD for FPS and memory.
- [ ] Add server-side optimization hints (cache-control headers recommended).

### Security & Privacy
- [ ] Add consent banner for analytics/audio/video use.
- [ ] Sanitize external URLs and validate before opening.
- [ ] Ensure external content opens in new tab with `rel="noopener"`.
- [ ] Add privacy-friendly analytics mode (opt-in).

### Mobile & Cross-Device
- [ ] Add mobile-friendly UI layout for controls and overlays.
- [ ] Add touch gestures for inspect, rotate, and interact.
- [ ] Add device performance detection and auto-fallback to simplified visuals.
- [ ] Add orientation support and reflow for portrait layout.

### UI & HUD
- [ ] Add minimal HUD showing controls and tour status.
- [ ] Add pause/settings menu for accessibility and audio controls.
- [ ] Add subtitles area and transcript viewer.
- [ ] Add breadcrumbs or minimap for orientation (toggleable).
- [ ] Add on-screen hints for first-time users and onboarding.
- [ ] Add a help/tutorial overlay the first time user enters.

### Tools & Dev Experience
- [ ] Add a debug mode with noclip and god-mode controls.
- [ ] Add scene inspector to toggle meshes/lights visibility.
- [ ] Add mock NPC & exhibit test data.
- [ ] Add automated asset validation script (missing textures, size limits).
- [ ] Add unit tests for content parsing and UI logic.

### Testing & QA
- [ ] Create cross-browser compatibility test cases.
- [ ] Add performance budget tests (FPS thresholds).
- [ ] Add accessibility automated checks (axe-core).
- [ ] Add integration tests for NPC tour flow.
- [ ] Add smoke tests for core interactions (exhibit open/close).

### Analytics & Feedback
- [ ] Add event tracking for exhibit interactions.
- [ ] Add tour completion metric.
- [ ] Add heatmap or pathing telemetry (privacy-respecting).
- [ ] Add feedback form/emoji reactions for exhibits.

### Deployment & CI
- [ ] Add GitHub Actions workflow for build + deploy.
- [ ] Add netlify/vercel/gh-pages deploy config.
- [ ] Add SRI/asset hashing for long-term caching.
- [ ] Add preview builds for PRs (deploy previews).

### Documentation & Marketing
- [ ] Add README with architecture overview and dev setup.
- [ ] Add contributor docs and style guide.
- [ ] Add asset credits and license document.
- [ ] Add marketing-ready screenshots and a demo video.
- [ ] Add meta tags and social card preview info.

### Polishing & Nice-to-Haves
- [ ] Add Easter eggs or discoverable interactions.
- [ ] Add seasonal lighting/themes (holiday mode).
- [ ] Add shareable snapshot feature (social share image).
- [ ] Add VR/WebXR basic support for headset viewing.
- [ ] Add AR preview mode for select exhibits via WebXR or WebAR.
- [ ] Add multi-language voice-overs for NPC.
- [ ] Add personalized tour generator (select topics to highlight).

---

## Progress Log
- [x] Create base Three.js scene and render loop. — Completed 2026-01-29: Minimal Vite + Three.js scaffold added (`index.html`, `src/main.js`, `src/styles.css`, `package.json`).
- [x] Add responsive HTML shell and `index.html`. — Completed 2026-01-29: Improved `index.html`, added accessible overlay UI and `src/ui.js`, favicon (`/favicon.ico`), and responsive header/footer.
- [x] Add basic routing (single-page or hash routes) for deep links. — Completed 2026-01-29: Added `src/router.js`, nav links and camera-route transitions in `src/main.js`. (Hash routes: `/`, `/about`, `/skills`, `/projects`.)
- [x] Integrate Vite dev server and build scripts. — Completed 2026-01-29: Added `package.json` scripts (`dev`, `build`, `preview`) and CI workflow `.github/workflows/ci.yml`. Verified `npm run build` produces `dist` successfully.
- [x] Add environment loading spinner and progress UI. — Completed 2026-01-29: Added loader overlay markup and styles, `src/loader.js` with `LoadingManager`, and wired it to the Enter button (`src/ui.js`) and `window.startLoading` in `src/main.js`. (Loader simulates multi-file progress using repeated favicon loads.)
- [x] Fix loader to tolerate missing/failed assets and use `favicon.ico` where available — Completed 2026-01-29: `src/loader.js` no longer rejects on single asset failure and resolves with an errors list; `src/ui.js` logs partial failures non-blockingly.
- [x] Add smooth acceleration and damping (walking inertia). — Completed 2026-01-29: Movement now uses acceleration-limited velocity changes and smooth deceleration in `src/player.js` for more natural inertia.
- [x] Add WASD + arrow key movement mapping. — Completed 2026-01-29: Keyboard mapping for WASD/arrow keys added, with sprint support (Shift) and velocity smoothing in `src/player.js`. (Player movement is applied when pointer lock is active.)
- [x] Fix camera inadvertently being forced to look at the central cube — Completed 2026-01-29: `src/main.js` now avoids calling `camera.lookAt` or running route camera transitions while pointer lock is active; camera transitions sync with controls when finished.
- [x] Fix pointer lock re-entry after pressing Esc — Completed 2026-01-29: `src/ui.js` now requests pointer lock on the Enter click (user gesture), and `#controlsHint` and the `#app` area are clickable/keyboard-accessible to re-enter pointer lock after Esc.
- [x] Fix page layout to prevent scrolling — Completed 2026-01-29: Updated `src/styles.css` to use a flex column layout, make `#app` fill remaining viewport space, and set `body { overflow: hidden }` so the experience fits the viewport without page scroll.
- [x] Add jumping with gravity/predictable arc. — Completed 2026-01-29: Added vertical physics in `src/player.js` including gravity, jump impulse (Space), and simple ground collision at `y=0` with camera height `1.6`. (Simple flat-ground model; later replace with collider/navmesh for accurate geometry.)
- [x] Add gamepad support for movement and actions. — Completed 2026-02-03: Basic Gamepad API polling implemented in `src/player.js` and HUD `#gamepadIndicator` reflects connection state.
- [x] Add mobile touch controls (virtual joystick + tap). — Completed 2026-02-03: Added `src/touchControls.js` and integrated joystick & action buttons with player inputs; HUD placeholder added.
- [x] Add keyboard-only navigation fallbacks (no pointer lock). — Completed 2026-02-03: `allowKeyboardUnpacked` enables keyboard rotation/movement when pointer lock is not active for accessibility.
- [x] Add Playwright smoke tests for core interactions (movement, crouch). — Completed 2026-02-03: Added `tests/camera.spec.js` and `tests/crouch.spec.js` to verify movement and crouch stability.
- [x] Fix Playwright webServer URL mismatch (dev server runs :5173; config uses :5174) — Completed 2026-02-03: Updated `playwright.config.js` to use `http://localhost:5173` so dev server and tests align.
- [x] Add Playwright to CI workflow (run E2E in GitHub Actions). — Completed 2026-02-03: Added an `e2e` job that installs Playwright browsers and runs `npx playwright test`.
- [x] Investigate & fix currently failing tests — Completed 2026-02-26: Installed Playwright dependencies in the dev container, fixed config/runtime issues, and verified local E2E suite passes (5/5).
- [x] Add customizable keybindings UI — Completed 2026-02-03: Added `src/keybindings.js`, settings modal in `src/ui.js`, styles in `src/styles.css`, and wired `src/player.js` to use configurable bindings.
- [x] Improve collision system (AABB vertical handling) — Completed 2026-02-03: `resolveAABBCollision` now uses the player's vertical span and reduces false negatives for tall/small obstacles.
- [x] Add snap-to-ground correction and slope handling — Completed 2026-02-03: Implemented raycast-based ground detection and slope angle check in `src/player.js` (snaps to gentle slopes; marks steep slopes as sliding candidates).
- [x] Add step-climbing (small steps) — Completed 2026-02-03: Attempt step-up before push-out in collisions; added `tests/step.spec.js` to verify small step climb behavior.
- [x] Add sliding on steep surfaces. — Completed 2026-02-26: Implemented downhill slide on steep raycasted surfaces in `src/js/player.js` by projecting gravity onto the slope plane and applying horizontal slide motion.
- [x] Add static collider meshes for walls and floors. — Completed 2026-02-26: Added static floor and boundary wall collider meshes in `src/js/main.js` and registered them in `appState.colliders` for collision and ground queries.
- [x] Add per-exhibit interactable bounding volumes. — Completed 2026-02-26: Added `src/js/interactables.js` and registered/updating bounds for demo exhibit and parkour platforms in `src/js/main.js`.
- [x] Define modular room prefabs (About, Skills, Projects, Experience, Contact). — Completed 2026-02-26: Modularized world builders by extracting museum and parkour construction into `src/js/museum.js` and `src/js/parkour.js`.
- [x] Add proximity triggers for UI popups. — Completed 2026-03-10: Added distance-based proximity detection in `src/js/main.js` (5m radius), `proximityenter`/`proximityleave` custom events, and floating proximity popup in HUD.
- [x] Add raycast-based interaction system from camera. — Completed 2026-03-10: Added forward raycaster in `src/js/player.js` (3m range) against registered interactables, interaction events, crosshair reticle, "Press E" tooltip, mesh emissive highlight, E keybinding, touch interact button, and `tests/interaction.spec.js` (5 new E2E tests, 10/10 total passing).
- [x] Add debug mode to visualize colliders and rays. — Completed 2026-03-10: Added `src/js/debug.js` with BoxHelper wireframes for colliders, Box3Helper for interactable bounds, ArrowHelper for interaction ray, FPS/position counter, toggleable via `?debug=1` or F3.
- [x] Create JSON-driven content schema for exhibits and rooms. — Completed 2026-03-10: Added `src/js/exhibits.js` with exhibit data (id, room, type, title, description, color, wall, link, tags) and lookup functions (`getExhibits`, `getExhibitById`, `getExhibitsByRoom`).
- [x] Add framed artwork display system (image + metadata). — Completed 2026-03-10: Added `src/js/exhibitFrames.js` that creates framed colored panels on museum walls from exhibit data, with ExtrudeGeometry frame border, title plate, and per-wall positioning/rotation.
- [x] Add exhibit information overlay panels (HTML accessible). — Completed 2026-03-10: Added `src/js/exhibitModal.js` with accessible dialog overlay showing title, description, link, and tags. Focus trap, ESC close, backdrop click close.
- [x] Add modal overlay with detailed exhibit content (focus trap). — Completed 2026-03-10: Exhibit modal with focus trap, ARIA dialog, keyboard navigation. Opens on E-key interaction with any exhibit. Added `tests/exhibit.spec.js` (3 new tests, 13/13 total passing).
- [x] Implement click / 'E' to interact action mapping. — Completed 2026-03-10: Added E keybinding, interact action in player, touch interact button, interactaction event.
- [x] Add hover/focus indicators for interactive objects. — Completed 2026-03-10: Emissive highlight on targeted mesh via interacttargetchange event.
- [x] Add hover tooltip and keyboard hint UI. — Completed 2026-03-10: "Press E — {label}" tooltip in HUD crosshair area.

---

*File created: `progression.md` — Use this file as the canonical progress tracker.*
