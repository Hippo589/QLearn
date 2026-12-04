import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKitchenHand } from './kitchen-hands.js';

const { lerp, smoothstep, clamp } = THREE.MathUtils;
const cutterRadius = 0.176;
const cutLocations = [[0.19, -0.13], [0.57, -0.13], [0.38, 0.21]];
const trayLocations = [[-0.47, 0.08], [0, -0.10], [0.47, 0.08]];
const trayBenchZ = -0.83;
const palette = { navy: 0x233f4b, mint: 0x78bca8, skin: 0xd9a079, dough: 0xf0d6a4, crust: 0xd49a51 };

// All motion is authored. These small meshes are illustrations, not a food-physics model.
function mesh(parent, geometry, colour, roughness = 0.8, metalness = 0) {
  const object = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: colour, roughness, metalness, flatShading: true,
  }));
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function rounded(parent, size, colour, radius = 0.025, roughness = 0.8, metalness = 0) {
  return mesh(parent, new RoundedBoxGeometry(...size, 2, radius), colour, roughness, metalness);
}

// Bake static transforms and colours into a single draw without changing silhouettes,
// roughness or metalness. Moving hinges, food and transparent panes stay separate.
function colouredGeometry(object, transform = object.matrix) {
  const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
  geometry.applyMatrix4(transform);
  for (const name of Object.keys(geometry.attributes)) {
    if (!['position', 'normal'].includes(name)) geometry.deleteAttribute(name);
  }
  const colours = new Float32Array(geometry.attributes.position.count * 3);
  const colour = object.material.color;
  for (let index = 0; index < colours.length; index += 3) {
    colours[index] = colour.r;
    colours[index + 1] = colour.g;
    colours[index + 2] = colour.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.clearGroups();
  return geometry;
}

function mergeStaticChildren(group) {
  const batches = new Map();
  for (const object of group.children) {
    const material = object.material;
    if (!object.isMesh || object.isSkinnedMesh || Array.isArray(material)
      || !material.isMeshStandardMaterial || material.transparent || material.map
      || material.vertexColors || object.children.length) continue;
    const key = [material.roughness, material.metalness, material.side,
      material.flatShading, object.castShadow, object.receiveShadow].join(':');
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(object);
  }
  for (const objects of batches.values()) {
    if (objects.length < 2) continue;
    const geometries = objects.map((object) => {
      object.updateMatrix();
      return colouredGeometry(object);
    });
    const material = objects[0].material.clone();
    material.color.set(0xffffff);
    material.vertexColors = true;
    const combined = new THREE.Mesh(mergeGeometries(geometries), material);
    combined.castShadow = objects[0].castShadow;
    combined.receiveShadow = objects[0].receiveShadow;
    group.add(combined);
    geometries.forEach((geometry) => geometry.dispose());
    for (const object of objects) {
      group.remove(object);
      object.geometry.dispose();
      object.material.dispose();
    }
  }
}


function pulse(time, start, peak, end) {
  return smoothstep(time, start, peak) - smoothstep(time, peak, end);
}

function keyframe(time, keys) {
  for (let index = 1; index < keys.length; index++) {
    if (time <= keys[index][0]) {
      const before = keys[index - 1];
      const after = keys[index];
      return lerp(before[1], after[1], smoothstep(time, before[0], after[0]));
    }
  }
  return keys.at(-1)[1];
}

function makeDoughGeometry() {
  const geometry = new THREE.SphereGeometry(1, 28, 16).toNonIndexed();
  const points = geometry.attributes.position;
  const sphere = Float32Array.from(points.array);
  geometry.userData.sphere = sphere;
  const colours = [];
  for (let index = 0; index < points.count; index++) {
    const x = points.getX(index);
    const y = points.getY(index);
    const z = points.getZ(index);
    const irregular = 1 + 0.034 * Math.sin(x * 11 + z * 7) + 0.025 * Math.cos(z * 9 - y * 8);
    points.setXYZ(index, x * irregular, Math.max(0, (y + 0.55) / 1.55), z * irregular);
    const tone = 0.91 + 0.07 * Math.max(0, y) + 0.025 * Math.sin(x * 11 + z * 6);
    colours.push(tone, tone, tone);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const ROUND_PROFILE = [[0, 0], [.72, 0], [.94, .055], [1, .18], [.985, .38],
  [1.005, .53], [.985, .78], [.92, .94], [.72, 1.015], [.4, 1.055], [0, 1.045]];

function roundSurface(x, y, z) {
  const angle = Math.atan2(x, z);
  const radius = Math.hypot(x, z);
  const edge = 1 + .022 * Math.sin(angle * 7 + .3) + .012 * Math.cos(angle * 11);
  return [x * edge, y + radius * (.014 * Math.sin(angle * 5) + .009 * Math.cos(angle * 9))
    * smoothstep(y, .2, 1), z * edge];
}

function makeRoundGeometry(phiStart = 0, phiLength = Math.PI * 2) {
  const geometry = new THREE.LatheGeometry(ROUND_PROFILE.map(([x, y]) => new THREE.Vector2(x, y)),
    Math.round(28 * phiLength / (Math.PI * 2)), phiStart, phiLength).toNonIndexed();
  const points = geometry.attributes.position;
  const raw = new Float32Array(points.count * 3), baked = new Float32Array(points.count * 3);
  for (let index = 0; index < points.count; index++) {
    const x = points.getX(index), y = points.getY(index), z = points.getZ(index);
    const radius = Math.hypot(x, z);
    const rawRadius = y <= .055 || y >= .94 ? radius : 1;
    raw.set([radius ? x * rawRadius / radius : 0, Math.min(y / .94, 1),
      radius ? z * rawRadius / radius : 0], index * 3);
    baked.set(roundSurface(x, y, z), index * 3);
  }
  geometry.userData.rawPositions = raw;
  geometry.userData.bakedPositions = baked;
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(points.count * 3), 3));
  colourRound(geometry, 0);
  geometry.computeVertexNormals();
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), 1.25);
  return geometry;
}

function colourRound(geometry, heat) {
  if (geometry.userData.lastHeat === heat) return;
  geometry.userData.lastHeat = heat;
  const points = geometry.attributes.position, colours = geometry.attributes.color;
  const rawPositions = geometry.userData.rawPositions, bakedPositions = geometry.userData.bakedPositions;
  const raw = new THREE.Color(palette.dough), baked = new THREE.Color(palette.crust), colour = new THREE.Color();
  for (let index = 0; index < points.count; index++) {
    const offset = index * 3;
    points.setXYZ(index, lerp(rawPositions[offset], bakedPositions[offset], heat),
      lerp(rawPositions[offset + 1], bakedPositions[offset + 1], heat),
      lerp(rawPositions[offset + 2], bakedPositions[offset + 2], heat));
    const crust = .12 + .88 * smoothstep(points.getY(index), .63, .99);
    const tone = .96 + .025 * Math.sin(points.getX(index) * 9 + points.getZ(index) * 8);
    colour.copy(raw).lerp(baked, heat * crust).multiplyScalar(tone);
    colours.setXYZ(index, colour.r, colour.g, colour.b);
  }
  points.needsUpdate = colours.needsUpdate = true;
}

function topOfRound(radius) {
  for (let i = ROUND_PROFILE.length - 1; i > 0; i--) {
    const [r0, y0] = ROUND_PROFILE[i], [r1, y1] = ROUND_PROFILE[i - 1];
    if (radius >= r0 && radius <= r1) return lerp(y0, y1, (radius - r0) / (r1 - r0));
  }
  return 1;
}

function makeCutSheet(scene, cutCount) {
  const outline = new THREE.Shape();
  for (let index = 0; index < 40; index++) {
    const angle = index * Math.PI / 20;
    const edge = 1 + .018 * Math.sin(angle * 7) + .012 * Math.cos(angle * 11);
    const x = .56 * Math.cos(angle) * edge;
    const z = -.48 * Math.sin(angle) * edge;
    if (index === 0) outline.moveTo(x, z);
    else outline.lineTo(x, z);
  }
  outline.closePath();
  for (const [x, z] of cutLocations.slice(0, cutCount)) {
    const hole = new THREE.Path();
    hole.absarc(x - .38, -z, cutterRadius, 0, Math.PI * 2);
    outline.holes.push(hole);
  }
  const sheet = mesh(scene, new THREE.ExtrudeGeometry(outline, {
    depth: .125, bevelEnabled: true, bevelSize: .003, bevelThickness: .002,
    bevelSegments: 1, curveSegments: 16,
  }), palette.dough);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(.38, .024, 0);
  return sheet;
}


function makeCrumb(parent) {
  const inspection = new THREE.Group(); inspection.name = 'SconeInspection'; parent.add(inspection);
  const plate = mesh(inspection, new THREE.CylinderGeometry(.44, .405, .028, 36), 0xf6f2e5, .55);
  plate.position.y = .018;
  const rim = mesh(inspection, new THREE.TorusGeometry(.417, .010, 5, 36), palette.mint);
  rim.rotation.x = Math.PI / 2; rim.position.y = .038;
  const outline = new THREE.Shape();
  const right = ROUND_PROFILE.map(([radius, height]) => roundSurface(radius, height, 0));
  const left = [...ROUND_PROFILE].reverse().map(([radius, height]) => roundSurface(-radius, height, 0));
  [...right, ...left].forEach(([x, y], index) => index ? outline.lineTo(x, y) : outline.moveTo(x, y));
  outline.closePath();
  const face = outline.clone();
  // Shared illustrative cavities: no treatment-dependent pore counts or measurements.
  for (let index = 0; index < 32; index++) {
    const x = -.76 + ((index * 59) % 107) / 70;
    const y = .14 + ((index * 71) % 101) / 145;
    const rx = .025 + index % 5 * .008, ry = .024 + index % 4 * .010;
    const hole = new THREE.Path();
    for (let vertex = 0; vertex < 7; vertex++) {
      const angle = vertex * Math.PI * 2 / 7, edge = 1 + .12 * Math.sin(vertex * 3 + index);
      const px = x + Math.cos(angle) * rx * edge, py = y + Math.sin(angle) * ry * edge;
      if (vertex) hole.lineTo(px, py); else hole.moveTo(px, py);
    }
    hole.closePath(); face.holes.push(hole);
  }
  const halves = [true, false].map((front) => {
    const half = new THREE.Group(); inspection.add(half);
    const shellGeometry = makeRoundGeometry(front ? -Math.PI / 2 : Math.PI / 2, Math.PI);
    colourRound(shellGeometry, 1);
    const shell = mesh(half, shellGeometry, 0xffffff); shell.material.vertexColors = true;
    const interiorGeometry = new THREE.ExtrudeGeometry(face, { depth: .035, bevelEnabled: false, curveSegments: 1 });
    if (!front) interiorGeometry.scale(1, 1, -1);
    const interior = mesh(half, interiorGeometry, 0xffe7bc, .9);
    interior.material.side = THREE.DoubleSide;
    interior.material = [interior.material, new THREE.MeshBasicMaterial({ color: 0xae8650, side: THREE.DoubleSide })];
    const backing = new THREE.Mesh(new THREE.ShapeGeometry(outline),
      new THREE.MeshBasicMaterial({ color: 0x936b3d, side: THREE.DoubleSide }));
    backing.position.z = front ? .043 : -.043; half.add(backing);
    half.scale.set(cutterRadius + .012, .225, cutterRadius + .012);
    half.position.y = .033;
    return half;
  });
  inspection.userData.halves = halves; inspection.userData.plate = plate; inspection.userData.rim = rim;
  const crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0xe3bd7d, roughness: .95, flatShading: true }), 12);
  inspection.add(crumbs); inspection.userData.crumbs = crumbs;
  const transform = new THREE.Object3D();
  for (let index = 0; index < crumbs.count; index++) {
    const angle = index * 2.4;
    transform.position.set(Math.cos(angle) * (.27 + index % 3 * .025), .034,
      Math.sin(angle) * (.25 + index % 4 * .018));
    transform.scale.set(.006 + index % 3 * .003, .003, .005 + index % 4 * .002);
    transform.rotation.set(0, angle, 0); transform.updateMatrix(); crumbs.setMatrixAt(index, transform.matrix);
  }
  return inspection;
}

function makeOven(scene) {
  const oven = new THREE.Group();
  scene.add(oven);
  oven.position.set(0, 0, -1.84);
  const steel = palette.navy;
  rounded(oven, [1.88, .88, .10], 0x24343d).position.set(0, .44, -.53);
  for (const x of [-.92, .92]) rounded(oven, [.10, .88, 1.05], steel).position.set(x, .44, 0);
  rounded(oven, [1.88, .13, 1.05], steel).position.set(0, .85, 0);
  rounded(oven, [1.70, .05, 1.05], steel).position.set(0, .027, 0);
  for (const x of [.57, .76]) {
    const dial = mesh(oven, new THREE.CylinderGeometry(.049, .049, .03, 12), palette.mint, .45);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(x, .85, .54);
    rounded(oven, [.008, .027, .005], 0xeaf2de, .002).position.set(x, .87, .558);
  }
  const displayCanvas = document.createElement('canvas');
  displayCanvas.width = 256;
  displayCanvas.height = 64;
  const context = displayCanvas.getContext('2d');
  context.fillStyle = '#183039';
  context.fillRect(0, 0, 256, 64);
  context.fillStyle = '#c6e6c4';
  context.font = 'bold 32px sans-serif';
  context.textAlign = 'center';
  context.fillText('200°C · 15 min', 128, 44);
  const displayTexture = new THREE.CanvasTexture(displayCanvas);
  displayTexture.colorSpace = THREE.SRGBColorSpace;
  const display = new THREE.Mesh(new THREE.PlaneGeometry(.61, .115), new THREE.MeshBasicMaterial({ map: displayTexture }));
  display.position.set(-.42, .85, .536);
  oven.add(display);
  for (let index = 0; index < 9; index++) {
    const rail = mesh(oven, new THREE.CylinderGeometry(.008, .008, .87, 6), 0xb0c0bf, .4, .65);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(-.72 + index * .18, .10, 0);
  }
  const lamp = new THREE.PointLight(0xffb760, 2.2, 2.1, 2);
  lamp.position.set(-.57, .66, 0);
  oven.add(lamp);
  const door = new THREE.Group();
  oven.add(door);
  door.position.set(0, .06, .58);
  for (const x of [-.84, .84]) rounded(door, [.10, .74, .075], steel).position.set(x, .37, 0);
  for (const y of [.05, .69]) rounded(door, [1.79, .10, .075], steel).position.set(0, y, 0);
  const glass = mesh(door, new THREE.BoxGeometry(1.58, .54, .015), 0x7ba4a2, .16);
  glass.position.set(0, .37, 0);
  glass.material.transparent = true;
  glass.material.opacity = .19;
  glass.material.depthWrite = false;
  glass.castShadow = false;
  rounded(door, [1.33, .055, .06], palette.mint, .023, .48).position.set(0, .65, .085);
  mergeStaticChildren(oven);
  mergeStaticChildren(door);
  return { group: oven, door, lamp };
}

export function createPreparation(scene, _handAsset, kit, { bowl } = {}) {
  const rightHand = createKitchenHand(scene, { name: 'PreparationRightHand' });
  const leftHand = createKitchenHand(scene, { mirrored: true, name: 'PreparationLeftHand' });
  let bowlGrip;
  if (bowl) {
    bowl.updateWorldMatrix(true, true);
    const bounds = new THREE.Box3().setFromObject(bowl);
    bowlGrip = bowl.worldToLocal(new THREE.Vector3(bounds.min.x - .01, bounds.max.y - .075, .05)).toArray();
  }
  const rightMitt = createKitchenHand(scene, { mitten: true, name: 'RightOvenMitt' });
  const leftMitt = createKitchenHand(scene, { mirrored: true, mitten: true, name: 'LeftOvenMitt' });
  const scraper = kit.getObjectByName('BowlScraper');
  const guide = kit.getObjectByName('ThicknessGuide');
  for (const prop of [scraper, guide]) {
    prop.scale.setScalar(5.3);
    prop.traverse((part) => { if (part.isMesh) part.castShadow = true; });
    scene.add(prop);
  }
  guide.position.set(1.03, .018, .24);
  const doughGeometry = makeDoughGeometry();
  const restVertices = Float32Array.from(doughGeometry.attributes.position.array);
  const sphereVertices = doughGeometry.userData.sphere;
  const dough = mesh(scene, doughGeometry, palette.dough);
  dough.material.vertexColors = true;
  dough.name = 'WorkingDough';
  doughGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .2, 0), 1);
  const clumpGeometry = makeDoughGeometry();
  const clumps = new THREE.InstancedMesh(clumpGeometry, new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: .8, flatShading: true,
  }), 12);
  clumps.castShadow = clumps.receiveShadow = true;
  clumps.frustumCulled = false;
  const clumpTransform = new THREE.Object3D();
  for (let index = 0; index < clumps.count; index++)
    clumps.setColorAt(index, new THREE.Color(index % 3 === 0 ? 0xf8e6bf : 0xe6c695));
  scene.add(clumps);
  const spoon = new THREE.Group();
  scene.add(spoon);
  const spoonHandle = rounded(spoon, [.045, .54, .045], 0xb17c49, .02);
  spoonHandle.position.set(0, .28, .03);
  spoonHandle.rotation.x = -.16;
  const spoonBowl = mesh(spoon, new THREE.SphereGeometry(1, 14, 7), 0xd6a36c);
  spoonBowl.scale.set(.105, .033, .15);
  mergeStaticChildren(spoon);

  const cutter = mesh(scene, new THREE.CylinderGeometry(cutterRadius, cutterRadius, .15, 24, 1, true), 0xbecfca, .28, .5);
  cutter.material.side = THREE.DoubleSide;
  const cutterGrip = mesh(cutter, new THREE.TorusGeometry(cutterRadius, .014, 6, 24), palette.mint);
  cutterGrip.rotation.x = Math.PI / 2;
  cutterGrip.position.y = .071;
  const sheets = Array.from({ length: cutLocations.length + 1 }, (_, count) => makeCutSheet(scene, count));
  const tray = new THREE.Group();
  scene.add(tray);
  const trayBase = rounded(tray, [1.57, .03, .95], palette.navy, .013, .5, .35);
  trayBase.position.y = .025;
  // A neutral baking liner also makes the pale raw rounds readable against the tray.
  rounded(tray, [1.45, .004, .83], 0xe9dfc8, .008).position.y = .043;
  for (const z of [-.463, .463]) rounded(tray, [1.57, .08, .032], palette.navy, .014).position.set(0, .055, z);
  for (const x of [-.77, .77]) rounded(tray, [.032, .08, .90], palette.navy, .014).position.set(x, .055, 0);
  mergeStaticChildren(tray);
  const roundGeometry = makeRoundGeometry();
  const rounds = cutLocations.map(() => {
    const round = mesh(tray, roundGeometry, 0xffffff);
    round.material.vertexColors = true;
    // Irregular cracks follow the same cap profile as the baked round.
    const crackPoints = [];
    for (let index = 0; index < 3; index++) {
      const angle = index * 2.3;
      const points = Array.from({ length: 5 }, (_, vertex) => {
        const radius = .13 + vertex * .13;
        return new THREE.Vector3(...roundSurface(Math.cos(angle + .12 * Math.sin(vertex * 2)) * radius,
          topOfRound(radius) + .012, Math.sin(angle + .12 * Math.sin(vertex * 2)) * radius));
      });
      for (let vertex = 1; vertex < points.length; vertex++)
        crackPoints.push(points[vertex - 1], points[vertex]);
    }
    const cracks = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(crackPoints),
      new THREE.LineBasicMaterial({ color: 0x976036 }));
    round.add(cracks);
    round.userData.cracks = cracks;
    return round;
  });
  const crumb = makeCrumb(scene);
  const knife = new THREE.Group();
  scene.add(knife);
  rounded(knife, [.43, .10, .012], 0xb3c8c6, .005, .32, .55);
  rounded(knife, [.21, .065, .055], palette.mint, .016).position.x = .30;
  const oven = makeOven(scene);
  const liftTool = new THREE.Group();
  scene.add(liftTool);
  rounded(liftTool, [.37, .016, .35], 0xb4c7c3, .008, .35, .45);
  rounded(liftTool, [.055, .033, .35], palette.mint, .016).position.z = .30;

  return (step, time = 1, previousStep = step, context = {}) => {
    const mixing = step === 4;
    const transfer = step === 5 && previousStep === 4;
    const kneading = (step === 5 || step === 6) && previousStep === 5;
    const shaping = step === 7;
    const cutting = step === 8;
    const baking = step === 9;
    const done = step === 10;
    const combine = mixing ? smoothstep(time, .10, .92) : 1;
    const currentKneads = Math.max(0, Number(context.kneaded) || 0);
    const priorKneads = Math.max(0, Number(context.previousKneaded ?? Math.max(0, currentKneads - 1)));
    const worked = kneading ? lerp(priorKneads, currentKneads, smoothstep(time, .18, .94)) : currentKneads;
    // Cosmetic cohesion is restrained; the model makes no numerical food prediction.
    const cohesion = 1 - Math.exp(-worked / 8);
    const seam = 1 - Math.exp(-worked);
    const moveDough = transfer ? smoothstep(time, .13, .91) : 1;
    const pressure = kneading ? pulse(time, .17, .38, .57) : 0;
    const folding = kneading ? pulse(time, .47, .67, .94) : 0;
    const foldSettle = kneading ? 1 - smoothstep(time, .85, 1) : 0;
    const foldAdvance = kneading ? smoothstep(time, .47, .78) * foldSettle : 0;
    const flatten = shaping ? smoothstep(time, .10, .93) : 0;
    const workWidth = .42, workDepth = .34, workHeight = .265;
    dough.visible = step >= 4 && step < 8;
    dough.position.set(mixing ? 0 : moveDough * .38,
      mixing ? .23 : lerp(.23, .025, moveDough) + (transfer ? Math.sin(moveDough * Math.PI) * .38 : 0), 0);
    // Cube-root scaling makes the core and remaining clumps exchange apparent volume.
    dough.scale.setScalar(mixing ? Math.cbrt(Math.max(.001, combine)) : 1);
    const points = doughGeometry.attributes.position;
    if (dough.visible) {
      for (let index = 0; index < points.count; index++) {
        const offset = index * 3;
        const sx = sphereVertices[offset], sy = sphereVertices[offset + 1], sz = sphereVertices[offset + 2];
        const x = lerp(restVertices[offset], sx, cohesion * .48);
        const y = restVertices[offset + 1];
        const z = lerp(restVertices[offset + 2], sz, cohesion * .48);
        const localContact = Math.exp(-(x * x * 2.8 + (z + .12) ** 2 * 2));
        // A bounded upper-lip field keeps the underside anchored and avoids turning
        // the closed dough volume inside itself at the end of the fold.
        const lip = smoothstep(-z, .10, .96) * smoothstep(y, .12, .65);
        const creaseMask = seam * Math.exp(-(((z - .08 - .10 * x * x) / .115) ** 2)) * smoothstep(y, .45, .8);
        const crease = -.016 * creaseMask;
        const baseY = y * workHeight * (1 - pressure * .24 * localContact) + crease;
        const baseZ = z * workDepth - pressure * y * .07;
        // Lift peaks before the forward press, then settles under the palm. The
        // forward displacement stays below the lip field's inversion threshold.
        const bentY = baseY + .27 * folding * lip;
        const bentZ = baseZ + .18 * foldAdvance * lip;
        const angle = Math.atan2(-sz, sx);
        const sheetEdge = 1 + .018 * Math.sin(angle * 7) + .012 * Math.cos(angle * 11);
        const sheetY = .125 * smoothstep(sy, -.16, .16);
        points.setXYZ(index,
          lerp(x * workWidth * (1 + pressure * .09), sx * .56 * sheetEdge, flatten),
          lerp(bentY, sheetY, flatten),
          lerp(bentZ, sz * .48 * sheetEdge, flatten));
        const tone = .94 + .045 * Math.max(0, sy) - .085 * creaseMask * (1 - flatten);
        doughGeometry.attributes.color.setXYZ(index, tone, tone, tone);
      }
      points.needsUpdate = doughGeometry.attributes.color.needsUpdate = true;
    }

    rightHand.pose(false); leftHand.pose(false);
    rightMitt.pose(false); leftMitt.pose(false);
    if (kneading && time > .015 && time < .985) {
      const palmY = keyframe(time, [[0, .62], [.18, .32], [.38, .265], [.50, .29], [.60, .37], [.71, .42], [.84, .28], [1, .67]]);
      const palmZ = keyframe(time, [[0, .70], [.18, .19], [.40, .025], [.52, -.10], [.62, -.02], [.76, .24], [.85, .22], [1, .80]]);
      rightHand.pose(true, [.46 + folding * .15, palmY, palmZ], [-.08 + folding * .4, -.07, -.02], folding * .72);
      const support = smoothstep(time, 0, .17) - smoothstep(time, .82, 1);
      leftHand.pose(true, [-.015, .215 + (1 - support) * .35, .16], [-.12, -.50, -.10], .20);
    }
    if (shaping && time > .02 && time < .98) {
      const pat = Math.sin(clamp(time * 2.3, 0, 2) * Math.PI) ** 2;
      const restingHeight = lerp(.32, .22, flatten);
      rightHand.pose(true, [lerp(.16, .58, time), restingHeight + .18 * (1 - pat), .13], [-.08, -.08, 0]);
      leftHand.pose(true, [-.09, .27 + .13 * (1 - pat), .18], [-.13, -.55, -.08], .12);
    }

    guide.visible = shaping || (cutting && time < .94);
    spoon.visible = mixing && time < .92;
    scraper.visible = transfer && time < .95;
    const stir = time * Math.PI * 5;
    spoon.position.set(.31 * Math.cos(stir) * (1 - combine * .3), .34 + .025 * Math.sin(stir * 2),
      .24 * Math.sin(stir) * (1 - combine * .3));
    spoon.rotation.set(.17, Math.sin(stir) * .35, -.26);
    if (mixing && time > .02 && time < .96) {
      // Fingers point down the shaft; the palm sits behind it so the sleeve exits above the bowl.
      rightHand.follow(spoon, [0, .40, -.045], { rotation: [-Math.PI / 2, 0, 0], curl: .95,
        reach: smoothstep(time, .02, .12) - smoothstep(time, .86, .96) });
      if (bowlGrip) leftHand.follow(bowl, bowlGrip, { rotation: [0, -.15, Math.PI / 2], curl: .55 });
      else leftHand.pose(true, [-.9, .64, .05], [0, -.15, Math.PI / 2], .55);
    }
    if (transfer) {
      scraper.position.set(dough.position.x, dough.position.y - .01, -.18);
      scraper.rotation.set(Math.PI / 2, -.1, 0);
      rightHand.follow(scraper, [0, .087, -.013], { visible: time > .015 && time < .98,
        rotation: [-Math.PI / 2, 0, 0], curl: .85, reach: smoothstep(time, 0, .10) - smoothstep(time, .89, 1) });
      if (bowlGrip) leftHand.follow(bowl, bowlGrip, { visible: time > .02 && time < .94,
        rotation: [0, -.15, Math.PI / 2], curl: .55 });
    }
    clumps.visible = mixing && time > .005 && combine < 1;
    if (clumps.visible) {
      for (let index = 0; index < clumps.count; index++) {
        const angle = index * 2.39 + stir * .7;
        const radius = .38 * (1 - combine * .86);
        clumpTransform.position.set(Math.cos(angle) * radius, .25 + index % 3 * .025, Math.sin(angle) * radius);
        clumpTransform.rotation.y = stir + index;
        clumpTransform.scale.setScalar((.13 + index % 3 * .022) * Math.cbrt(Math.max(0, 1 - combine)));
        clumpTransform.updateMatrix();
        clumps.setMatrixAt(index, clumpTransform.matrix);
      }
      clumps.instanceMatrix.needsUpdate = true;
    }

    const cutProgress = smoothstep(time, .025, .97) * cutLocations.length;
    const location = Math.min(cutLocations.length - 1, Math.floor(cutProgress));
    const localTime = cutProgress - location;
    const cutCount = Math.min(cutLocations.length, Math.floor(cutProgress + .55));
    const [cutX, cutZ] = cutLocations[location];
    const lastLocation = cutLocations[Math.max(0, location - 1)];
    const travel = smoothstep(localTime, 0, .13);
    const descent = smoothstep(localTime, .14, .43) - smoothstep(localTime, .47, .64);
    cutter.visible = cutting && time > .025 && time < .975;
    cutter.position.set(lerp(lastLocation[0], cutX, travel), lerp(.42, .103, descent), lerp(lastLocation[1], cutZ, travel));
    if (cutter.visible && localTime < .64) {
      rightHand.pose(true, [cutter.position.x, cutter.position.y + .125, cutter.position.z + .06],
        [-.05, 0, 0], .08);
    }
    sheets.forEach((sheet, count) => {
      sheet.visible = (cutting && cutCount === count)
        || (baking && count === cutLocations.length && time < .23);
      sheet.position.x = .38 + (baking ? smoothstep(time, .02, .23) * 1.9 : 0);
    });

    tray.visible = step >= 8;
    const heat = baking ? smoothstep(time, .34, .56) : Number(done);
    const loading = baking ? smoothstep(time, .14, .32) - smoothstep(time, .62, .76) : 0;
    const inspection = baking ? smoothstep(time, .76, 1) : Number(done);
    const openDoor = baking ? smoothstep(time, .025, .13) - smoothstep(time, .32, .36)
      + smoothstep(time, .57, .62) - smoothstep(time, .76, .83) : 0;
    oven.group.visible = baking && time < .84;
    // The oven is framed during loading and baking, then yields to the crumb close-up.
    oven.group.scale.setScalar(baking ? Math.max(.001, smoothstep(time, 0, .06)) : 1);
    oven.door.rotation.x = openDoor * Math.PI * .52;
    oven.lamp.intensity = oven.group.visible ? 2.2 : 0;
    tray.position.set(0, loading * .075, trayBenchZ - loading * .99 + inspection * .62);
    if (baking) {
      const loadingGrip = smoothstep(time, .065, .13) - smoothstep(time, .29, .35);
      const unloadingGrip = smoothstep(time, .57, .625) - smoothstep(time, .755, .79);
      const grip = Math.max(loadingGrip, unloadingGrip);
      const visible = grip > 0;
      const mittenY = tray.position.y + .16 + .16 * (1 - grip);
      const mittenZ = tray.position.z + .48 + .45 * (1 - grip);
      rightMitt.pose(visible, [.64, mittenY, mittenZ], [-.12, -.12, 0], .2);
      leftMitt.pose(visible, [-.64, mittenY, mittenZ], [-.12, .12, 0], .2);
    }
    crumb.visible = inspection > 0;
    crumb.position.set(.22, .018, .62);
    crumb.scale.setScalar(1);
    const plateArrival = smoothstep(inspection, 0, .30);
    crumb.userData.plate.position.x = crumb.userData.rim.position.x = .85 * (1 - plateArrival);
    const separated = smoothstep(inspection, .66, 1);
    crumb.userData.crumbs.visible = inspection > .70;
    crumb.userData.halves.forEach((half, index) => {
      half.visible = inspection >= .66;
      half.position.x = (index ? .12 : -.12) * separated;
      half.position.z = (index ? -.07 : .17) * separated;
      half.rotation.y = (index ? -.15 : Math.PI * .92) * separated;
    });
    knife.visible = inspection > .48 && inspection < .84;
    knife.position.set(.22, .40 - smoothstep(inspection, .49, .65) * .30
      + smoothstep(inspection, .69, .84) * .38, .62);
    if (knife.visible) rightHand.pose(true, [.62, knife.position.y + .055, .68],
      [0, Math.PI / 2, 0], .55);
    liftTool.visible = false;
    colourRound(roundGeometry, heat);
    rounds.forEach((round, index) => {
      const [x, z] = trayLocations[index];
      const placement = cutting ? smoothstep(cutProgress - index, .52, .97) : 1;
      const [startX, startZ] = cutLocations[index];
      const height = .125 + heat * .10;
      round.visible = !cutting || cutCount > index;
      const lift = Math.sin(placement * Math.PI) * .24;
      round.position.set(lerp(startX, x, placement), lift + lerp(.025, .047, placement),
        lerp(startZ - tray.position.z, z, placement));
      round.scale.set(cutterRadius + heat * .012, height, cutterRadius + heat * .012);
      round.rotation.y = index * .61 * heat;
      round.userData.cracks.visible = heat > .48;
      if (index === 2 && inspection > 0) {
        const take = smoothstep(inspection, .14, .45);
        round.position.x = lerp(x, .22, take);
        round.position.y = lerp(.047, .051 - tray.position.y, take) + Math.sin(take * Math.PI) * .26;
        round.position.z = lerp(z, .62 - tray.position.z, take);
        round.rotation.y *= 1 - take;
        round.visible = inspection < .66;
        if (inspection > .14 && inspection < .48) {
          liftTool.visible = true;
          liftTool.position.set(round.position.x, round.position.y + tray.position.y - .009, round.position.z + tray.position.z);
          rightHand.pose(true, [liftTool.position.x, liftTool.position.y + .08, liftTool.position.z + .36], [-.16, 0, 0], .55);
        }
      }
      if (cutting && index === location && localTime >= .50 && localTime < .98) {
        liftTool.visible = true;
        liftTool.position.set(round.position.x, round.position.y - .009, round.position.z + tray.position.z);
        rightHand.pose(true, [liftTool.position.x, liftTool.position.y + .08, liftTool.position.z + .36],
          [-.16, 0, 0], .55);
      }
    });
  };
}
