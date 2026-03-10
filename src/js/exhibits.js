/**
 * Exhibit content data — single source of truth for all museum exhibits.
 * Each entry defines an exhibit that will be placed in the 3D scene and
 * whose content will appear in the detail modal when the player interacts.
 */
const exhibits = [
  {
    id: 'about_welcome',
    room: 'about',
    type: 'artwork',
    title: 'About Me',
    description: 'Full-stack developer passionate about interactive experiences, 3D graphics, and clean architecture. This museum is my portfolio — feel free to explore.',
    color: 0x2a7fff,
    wall: 'east',
    wallOffset: 0,
    tags: ['about']
  },
  {
    id: 'skill_js',
    room: 'skills',
    type: 'artwork',
    title: 'JavaScript & TypeScript',
    description: 'Expert-level JavaScript and TypeScript. ES modules, async patterns, Node.js backend, and browser APIs including WebGL, Web Audio, and Gamepad.',
    color: 0xf7df1e,
    wall: 'west',
    wallOffset: -3,
    tags: ['skills', 'language']
  },
  {
    id: 'skill_threejs',
    room: 'skills',
    type: 'artwork',
    title: 'Three.js & WebGL',
    description: 'Building immersive 3D experiences with Three.js — custom shaders, physics, PointerLock controls, and performance optimization.',
    color: 0x049ef4,
    wall: 'west',
    wallOffset: 0,
    tags: ['skills', 'framework']
  },
  {
    id: 'skill_react',
    room: 'skills',
    type: 'artwork',
    title: 'React & Frontend',
    description: 'Component-driven UI with React, state management, hooks, and modern CSS. Accessibility-first development with ARIA patterns.',
    color: 0x61dafb,
    wall: 'west',
    wallOffset: 3,
    tags: ['skills', 'framework']
  },
  {
    id: 'project_museum',
    room: 'projects',
    type: 'artwork',
    title: 'Portfolio Museum',
    description: 'This project! A 3D first-person museum built with Three.js and Vite. Features PointerLock controls, AABB collision, parkour platforming, and a modular exhibit system.',
    link: 'https://github.com/102457/Portfolio',
    color: 0x156289,
    wall: 'south',
    wallOffset: -3,
    tags: ['projects', 'featured']
  },
  {
    id: 'project_example',
    room: 'projects',
    type: 'artwork',
    title: 'Example Project',
    description: 'A placeholder for a future project exhibit. Replace this with real project content.',
    color: 0x44aa88,
    wall: 'south',
    wallOffset: 3,
    tags: ['projects']
  }
];

export function getExhibits() {
  return exhibits;
}

export function getExhibitById(id) {
  return exhibits.find(e => e.id === id) || null;
}

export function getExhibitsByRoom(room) {
  return exhibits.filter(e => e.room === room);
}
