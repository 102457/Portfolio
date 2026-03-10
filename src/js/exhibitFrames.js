import * as THREE from 'three';
import { registerInteractable } from './interactables.js';
import { getExhibits } from './exhibits.js';

/**
 * Creates framed artwork panels on museum walls from exhibit data.
 * Each exhibit gets a colored canvas panel with a frame, placed on the
 * appropriate wall. Returns an array of { mesh, exhibit } for each piece.
 *
 * Museum layout: 40×40 centered at z=-4, walls at ±20, height 3.
 */
const WALL_CONFIG = {
  north: { axis: 'z', pos: -24, facing: new THREE.Vector3(0, 0, 1),  alignAxis: 'x' },
  south: { axis: 'z', pos: 16,  facing: new THREE.Vector3(0, 0, -1), alignAxis: 'x' },
  west:  { axis: 'x', pos: -20, facing: new THREE.Vector3(1, 0, 0),  alignAxis: 'z' },
  east:  { axis: 'x', pos: 20,  facing: new THREE.Vector3(-1, 0, 0), alignAxis: 'z' }
};

const FRAME_WIDTH = 2.0;
const FRAME_HEIGHT = 1.5;
const FRAME_DEPTH = 0.06;
const FRAME_BORDER = 0.08;
const HANG_HEIGHT = 1.6; // center of artwork at eye level

export function createExhibitFrames(scene, appState) {
  const exhibits = getExhibits();
  const pieces = [];

  exhibits.forEach((exhibit) => {
    const wallCfg = WALL_CONFIG[exhibit.wall];
    if (!wallCfg) return;

    // Group to hold frame + canvas
    const group = new THREE.Group();

    // Canvas (colored panel)
    const canvasGeo = new THREE.PlaneGeometry(FRAME_WIDTH - FRAME_BORDER * 2, FRAME_HEIGHT - FRAME_BORDER * 2);
    const canvasMat = new THREE.MeshStandardMaterial({
      color: exhibit.color || 0x888888,
      roughness: 0.4,
      metalness: 0.1
    });
    const canvas = new THREE.Mesh(canvasGeo, canvasMat);
    canvas.position.z = FRAME_DEPTH / 2 + 0.001; // slightly in front of frame
    group.add(canvas);

    // Frame (border)
    const frameShape = new THREE.Shape();
    const hw = FRAME_WIDTH / 2, hh = FRAME_HEIGHT / 2, b = FRAME_BORDER;
    frameShape.moveTo(-hw, -hh);
    frameShape.lineTo(hw, -hh);
    frameShape.lineTo(hw, hh);
    frameShape.lineTo(-hw, hh);
    frameShape.lineTo(-hw, -hh);
    // Cut out the inner rectangle
    const hole = new THREE.Path();
    hole.moveTo(-hw + b, -hh + b);
    hole.lineTo(hw - b, -hh + b);
    hole.lineTo(hw - b, hh - b);
    hole.lineTo(-hw + b, hh - b);
    hole.lineTo(-hw + b, -hh + b);
    frameShape.holes.push(hole);

    const frameGeo = new THREE.ExtrudeGeometry(frameShape, { depth: FRAME_DEPTH, bevelEnabled: false });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6, metalness: 0.3 });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    group.add(frame);

    // Title label (small plate below the frame)
    const plateGeo = new THREE.PlaneGeometry(FRAME_WIDTH * 0.6, 0.15);
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5 });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(0, -FRAME_HEIGHT / 2 - 0.14, FRAME_DEPTH / 2 + 0.001);
    group.add(plate);

    // Position group on wall
    const offset = exhibit.wallOffset || 0;
    const wallStandoff = 0.25; // distance from wall surface

    if (wallCfg.axis === 'z') {
      group.position.set(offset, HANG_HEIGHT, wallCfg.pos + wallStandoff * wallCfg.facing.z);
      if (wallCfg.facing.z < 0) group.rotation.y = Math.PI;
    } else {
      group.position.set(wallCfg.pos + wallStandoff * wallCfg.facing.x, HANG_HEIGHT, offset);
      group.rotation.y = wallCfg.facing.x > 0 ? Math.PI / 2 : -Math.PI / 2;
    }

    group.userData.exhibitId = exhibit.id;
    group.userData.attachable = false;

    // Spot light above frame to illuminate the artwork
    const spot = new THREE.SpotLight(0xfff5e6, 1.2, 6, Math.PI / 6, 0.5, 1.5);
    spot.position.set(0, HANG_HEIGHT + 1.2, 0.8);
    spot.target = canvas;
    group.add(spot);
    group.add(spot.target);

    scene.add(group);

    // Register as interactable (use the canvas mesh for raycasting)
    canvas.userData.exhibitId = exhibit.id;
    registerInteractable(appState, {
      id: exhibit.id,
      mesh: canvas,
      type: exhibit.type,
      label: exhibit.title,
      padding: 0.3
    });

    pieces.push({ mesh: canvas, group, exhibit });
  });

  return pieces;
}

/**
 * Creates a featured podium with a rotating trophy cube for exhibits tagged 'featured'.
 * Returns an array of { mesh, exhibit } for each podium placed.
 */
export function createFeaturedPodiums(scene, appState) {
  const exhibits = getExhibits().filter(e => e.tags && e.tags.includes('featured'));
  const podiums = [];

  exhibits.forEach((exhibit) => {
    const wallCfg = WALL_CONFIG[exhibit.wall];
    if (!wallCfg) return;

    const group = new THREE.Group();

    // Pedestal
    const baseGeo = new THREE.CylinderGeometry(0.4, 0.45, 0.8, 16);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x333344, roughness: 0.3, metalness: 0.6 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.4;
    base.castShadow = true;
    group.add(base);

    // Rotating showcase object
    const cubeGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35);
    const cubeMat = new THREE.MeshStandardMaterial({ color: exhibit.color || 0x156289, metalness: 0.5, roughness: 0.2, emissive: exhibit.color || 0x156289, emissiveIntensity: 0.15 });
    const cube = new THREE.Mesh(cubeGeo, cubeMat);
    cube.position.y = 1.0;
    cube.castShadow = true;
    cube.userData.exhibitId = exhibit.id;
    cube.userData.podiumRotate = true;
    group.add(cube);

    // Point light on the podium
    const glow = new THREE.PointLight(exhibit.color || 0x156289, 0.6, 4);
    glow.position.y = 1.3;
    group.add(glow);

    // Position: in front of the wall exhibit, 2m out
    const offset = exhibit.wallOffset || 0;
    if (wallCfg.axis === 'z') {
      group.position.set(offset, 0, wallCfg.pos + wallCfg.facing.z * 2.5);
    } else {
      group.position.set(wallCfg.pos + wallCfg.facing.x * 2.5, 0, offset);
    }

    group.userData.exhibitId = exhibit.id;
    group.userData.attachable = false;
    scene.add(group);

    // Register podium cube as interactable
    registerInteractable(appState, {
      id: `${exhibit.id}_podium`,
      mesh: cube,
      type: 'featured',
      label: `★ ${exhibit.title}`,
      padding: 0.3
    });

    // Register base as collider
    appState.colliders.push(base);

    podiums.push({ mesh: cube, group, exhibit });
  });

  return podiums;
}
