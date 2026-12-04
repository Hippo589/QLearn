import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

function skinHand(hand, root) {
  hand.updateMatrixWorld(true);
  const bones = [];
  const parts = [];
  root.traverse((object) => {
    if (object.isBone) bones.push(object);
    if (object.isMesh) parts.push(object);
  });
  const geometries = parts.map((part) => {
    const geometry = colouredGeometry(part, part.matrixWorld);
    const bone = bones.indexOf(part.parent);
    const count = geometry.attributes.position.count;
    const indices = new Uint16Array(count * 4);
    const weights = new Float32Array(count * 4);
    for (let index = 0; index < count; index++) {
      indices[index * 4] = bone;
      weights[index * 4] = 1;
    }
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
    return geometry;
  });
  const skin = new THREE.SkinnedMesh(mergeGeometries(geometries), new THREE.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: .8, metalness: 0, flatShading: true,
  }));
  geometries.forEach((geometry) => geometry.dispose());
  for (const part of parts) {
    part.removeFromParent();
    part.geometry.dispose();
    part.material.dispose();
  }
  skin.add(root);
  hand.add(skin);
  skin.bind(new THREE.Skeleton(bones));
  skin.castShadow = skin.receiveShadow = true;
  // The small hands are always in the action frame; avoid recomputing skinned bounds.
  skin.frustumCulled = false;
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

function makeRoundGeometry() {
  const profile = [[0, 0], [.78, 0], [.95, .07], [1, .28], [.98, .48],
    [1.015, .63], [.96, .85], [.78, 1], [.42, 1.04], [0, 1.04]];
  const geometry = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 22).toNonIndexed();
  const points = geometry.attributes.position;
  const colours = [];
  for (let index = 0; index < points.count; index++) {
    const x = points.getX(index);
    const y = points.getY(index);
    const z = points.getZ(index);
    const edge = 1 + 0.026 * Math.sin(x * 11 + z * 9) + 0.018 * Math.cos(z * 17 - x * 7);
    points.setXYZ(index, x * edge, y + Math.hypot(x, z) * (edge - 1) * .4, z * edge);
    const tone = .92 + .055 * Math.sin(x * 9 + z * 8) - .045 * pulse(y, .30, .47, .62);
    colours.push(tone, tone, tone);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function colourRound(geometry, heat) {
  if (geometry.userData.lastHeat === heat) return;
  geometry.userData.lastHeat = heat;
  const points = geometry.attributes.position;
  const colours = geometry.attributes.color;
  const raw = new THREE.Color(palette.dough);
  const baked = new THREE.Color(palette.crust);
  const colour = new THREE.Color();
  for (let index = 0; index < points.count; index++) {
    const y = points.getY(index);
    const crust = .16 + .84 * smoothstep(y, .59, .96);
    const tone = .96 + .025 * Math.sin(points.getX(index) * 9 + points.getZ(index) * 8);
    colour.copy(raw).lerp(baked, heat * crust).multiplyScalar(tone);
    colours.setXYZ(index, colour.r, colour.g, colour.b);
  }
  colours.needsUpdate = true;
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
    depth: .125, bevelEnabled: true, bevelSize: .008, bevelThickness: .008,
    bevelSegments: 1, curveSegments: 16,
  }), palette.dough);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(.38, .024, 0);
  return sheet;
}

// An articulated stylised hand keeps broad silhouettes consistent with the kitchen.
// Each finger has two joints; its contact pose follows the dough's press/fold phase.
function makeHand(scene, mirrored = false) {
  const hand = new THREE.Group();
  scene.add(hand);
  const root = new THREE.Bone();
  hand.add(root);
  rounded(root, [.23, .09, .25], palette.skin, .035);
  const fingers = [];
  for (const [index, length] of [.115, .145, .135, .105].entries()) {
    const joint = new THREE.Bone();
    joint.position.set(-.083 + index * .054, 0, -.102);
    root.add(joint);
    rounded(joint, [.047, .067, length], palette.skin, .021).position.z = -length / 2;
    const tip = new THREE.Bone();
    joint.add(tip);
    tip.position.z = -length;
    rounded(tip, [.043, .060, .075], palette.skin, .020).position.z = -.028;
    fingers.push([joint, tip]);
  }
  const thumb = new THREE.Bone();
  thumb.position.set(-.125, -.006, .035);
  thumb.rotation.y = .72;
  root.add(thumb);
  rounded(thumb, [.071, .073, .13], palette.skin, .028).position.z = -.045;
  const cuff = rounded(root, [.25, .14, .15], palette.mint, .035);
  cuff.position.set(0, .016, .17);
  rounded(root, [.247, .143, .025], palette.navy, .009).position.set(0, .016, .103);
  const sleeve = rounded(root, [.27, .16, .32], 0xe8ede4, .035);
  sleeve.position.set(0, .028, .39);
  skinHand(hand, root);
  if (mirrored) hand.scale.x = -1;
  return {
    group: hand,
    pose(visible, position, rotation = [0, 0, 0], curl = 0) {
      hand.visible = visible;
      if (!visible) return;
      hand.position.set(...position);
      hand.rotation.set(...rotation);
      for (const [joint, tip] of fingers) {
        joint.rotation.x = -curl * .62;
        tip.rotation.x = -curl;
      }
      thumb.rotation.x = -curl * .28;
    },
  };
}

function makeCrumb(parent) {
  const inspection = new THREE.Group();
  parent.add(inspection);
  const plate = mesh(inspection, new THREE.CylinderGeometry(.49, .45, .028, 40), 0xf6f2e5, .55);
  plate.position.y = .018;
  const rim = mesh(inspection, new THREE.TorusGeometry(.465, .012, 5, 40), palette.mint);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = .038;

  const outline = new THREE.Shape();
  outline.moveTo(-.25, .01);
  outline.lineTo(-.265, .08);
  outline.lineTo(-.243, .185);
  outline.lineTo(-.17, .252);
  outline.lineTo(-.045, .275);
  outline.lineTo(.10, .267);
  outline.lineTo(.215, .205);
  outline.lineTo(.259, .10);
  outline.lineTo(.25, .01);
  outline.closePath();
  const face = outline.clone();
  const pores = [];
  // Stable, irregular cavities. The same illustrative crumb serves all treatments.
  for (let index = 0; index < 35; index++) {
    const x = -.202 + ((index * 59) % 107) / 260;
    const y = .044 + ((index * 71) % 101) / 570;
    if (Math.abs(x) > .18 && y > .17) continue;
    const radiusX = .007 + (index % 5) * .0024;
    const radiusY = .006 + (index % 4) * .0026;
    const hole = new THREE.Path();
    for (let vertex = 0; vertex < 7; vertex++) {
      const angle = vertex * Math.PI * 2 / 7;
      const irregular = 1 + .12 * Math.sin(vertex * 3 + index);
      const px = x + Math.cos(angle) * radiusX * irregular;
      const py = y + Math.sin(angle) * radiusY * irregular;
      if (vertex === 0) hole.moveTo(px, py); else hole.lineTo(px, py);
    }
    hole.closePath();
    face.holes.push(hole);
    pores.push([x, y, radiusX, radiusY]);
  }
  const half = new THREE.Group();
  inspection.add(half);
  half.position.set(-.065, .045, .10);
  half.rotation.y = .32;
  const crust = mesh(half, new THREE.ExtrudeGeometry(outline, {
    depth: .15, bevelThickness: .012, bevelSize: .012, bevelSegments: 1, steps: 1,
  }), palette.crust);
  crust.position.z = -.15;
  const interior = mesh(half, new THREE.ExtrudeGeometry(face, {
    depth: .009, bevelEnabled: false, curveSegments: 1,
  }), 0xffe6b9);
  interior.material = [interior.material, new THREE.MeshBasicMaterial({ color: 0xb48d54 })];
  interior.position.z = .030;
  const backing = mesh(half, new THREE.ShapeGeometry(outline), 0xb48a51);
  backing.material = new THREE.MeshBasicMaterial({ color: 0x9d783f });
  backing.position.z = .031;
  // A thin toasted lip makes the cut face read as a split baked scone.
  const lipPoints = outline.getPoints(20).map((point) => new THREE.Vector3(point.x, point.y, .043));
  const lip = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(lipPoints),
    new THREE.LineBasicMaterial({ color: 0xbb7c3e }));
  half.add(lip);
  const second = half.clone();
  inspection.add(second);
  second.position.set(.16, .045, -.14);
  second.rotation.y = Math.PI + .22;
  inspection.userData.halves = [half, second];
  inspection.userData.plate = plate;
  inspection.userData.rim = rim;
  const crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0xe3bd7d, roughness: .95, flatShading: true }), 14);
  inspection.add(crumbs);
  const transform = new THREE.Object3D();
  for (let index = 0; index < crumbs.count; index++) {
    const angle = index * 2.4;
    transform.position.set(Math.cos(angle) * (.30 + index % 3 * .032), .045,
      Math.sin(angle) * (.28 + index % 4 * .018));
    transform.scale.set(.008 + index % 3 * .003, .004, .006 + index % 4 * .002);
    transform.rotation.set(0, angle, 0);
    transform.updateMatrix();
    crumbs.setMatrixAt(index, transform.matrix);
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

export function createPreparation(scene, _handAsset, kit) {
  const rightHand = makeHand(scene);
  const leftHand = makeHand(scene, true);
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
    // Short irregular scored lines read as crust cracks once the batch browns.
    const crackPoints = [];
    for (let index = 0; index < 3; index++) {
      const angle = index * 2.3;
      const points = Array.from({ length: 5 }, (_, vertex) => {
        const radius = .13 + vertex * .13;
        return new THREE.Vector3(Math.cos(angle + .12 * Math.sin(vertex * 2)) * radius,
          1.065 - Math.max(0, radius - .42) * .10, Math.sin(angle + .12 * Math.sin(vertex * 2)) * radius);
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

  return (step, time = 1, previousStep = step) => {
    const mixing = step === 4;
    const transfer = step === 5 && previousStep === 4;
    const kneading = (step === 5 || step === 6) && previousStep === 5;
    const shaping = step === 7;
    const cutting = step === 8;
    const baking = step === 9;
    const done = step === 10;
    const combine = mixing ? smoothstep(time, .13, .91) : 1;
    const moveDough = transfer ? smoothstep(time, .13, .91) : 1;
    const pressure = kneading ? pulse(time, .17, .38, .57) : 0;
    const folding = kneading ? pulse(time, .47, .67, .94) : 0;
    const foldTurn = kneading ? smoothstep(time, .45, .84) * Math.PI : 0;
    const foldSettle = kneading ? 1 - smoothstep(time, .85, 1) : 0;
    const flatten = shaping ? smoothstep(time, .10, .93) : 0;
    const doughWidth = lerp(.44, .56, flatten);
    const doughDepth = lerp(.35, .48, flatten);
    const doughHeight = lerp(.245, .125, flatten);
    dough.visible = step >= 4 && step < 8 && !(shaping && time >= .995);
    dough.position.set(mixing ? 0 : moveDough * .38,
      mixing ? .23 : lerp(.23, .025, moveDough) + (transfer ? Math.sin(moveDough * Math.PI) * .38 : 0), 0);
    dough.scale.setScalar(mixing ? Math.max(.005, combine) : 1);
    const points = doughGeometry.attributes.position;
    if (dough.visible) {
    for (let index = 0; index < points.count; index++) {
      const x = restVertices[index * 3];
      const y = restVertices[index * 3 + 1];
      const z = restVertices[index * 3 + 2];
      const localContact = Math.exp(-(x * x * 2.8 + (z + .12) ** 2 * 2));
      const lip = smoothstep(-z, .10, .96);
      const baseY = y * doughHeight * (1 - pressure * .24 * localContact);
      const baseZ = z * doughDepth - pressure * y * .07;
      const bend = foldTurn * lip;
      const bentY = .12 + (baseY - .12) * Math.cos(bend) - baseZ * Math.sin(bend);
      const bentZ = (baseY - .12) * Math.sin(bend) + baseZ * Math.cos(bend);
      points.setXYZ(index, x * doughWidth * (1 + pressure * .09),
        lerp(baseY, bentY, foldSettle), lerp(baseZ, bentZ, foldSettle));
    }
    points.needsUpdate = true;
    // Flat shading derives face normals in the shader from the deformed positions.
    }

    rightHand.pose(false, [0, 0, 0]);
    leftHand.pose(false, [0, 0, 0]);
    if (kneading && time > .015 && time < .985) {
      const palmY = keyframe(time, [[0, .62], [.18, .30], [.38, .247], [.50, .29], [.60, .37], [.71, .42], [.84, .28], [1, .67]]);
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
    spoon.rotation.set(.17, -stir + .3, -.26);
    if (transfer) {
      scraper.position.set(dough.position.x, dough.position.y - .01, -.18);
      scraper.rotation.set(-Math.PI / 2 + .15, -.1, 0);
    }
    clumps.visible = mixing && time > .025 && combine < .98;
    if (clumps.visible) {
      for (let index = 0; index < clumps.count; index++) {
        const angle = index * 2.39 + stir * .7;
        const radius = .38 * (1 - combine * .86);
        clumpTransform.position.set(Math.cos(angle) * radius, .25 + index % 3 * .025, Math.sin(angle) * radius);
        clumpTransform.rotation.y = stir + index;
        clumpTransform.scale.setScalar((.10 + index % 3 * .022) * (1 - combine * .75));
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
      sheet.visible = (shaping && time >= .995 && count === 0)
        || (cutting && cutCount === count)
        || (baking && count === cutLocations.length && time < .23);
      sheet.position.x = .38 + (baking ? smoothstep(time, .02, .23) * 1.9 : 0);
    });

    tray.visible = step >= 8;
    const heat = baking ? smoothstep(time, .37, .69) : Number(done);
    const loading = baking ? smoothstep(time, .14, .33) - smoothstep(time, .75, .90) : 0;
    const inspection = baking ? smoothstep(time, .89, 1) : Number(done);
    const openDoor = baking ? smoothstep(time, .025, .13) - smoothstep(time, .33, .38)
      + smoothstep(time, .69, .75) - smoothstep(time, .90, .98) : 0;
    oven.group.visible = baking && time < .985;
    // The oven is framed during loading and baking, then yields to the crumb close-up.
    oven.group.scale.setScalar(baking ? Math.max(.001, smoothstep(time, 0, .06)) : 1);
    oven.door.rotation.x = openDoor * Math.PI * .52;
    oven.lamp.intensity = oven.group.visible ? 2.2 : 0;
    tray.position.set(0, loading * .075, trayBenchZ - loading * .99 + inspection * .62);
    crumb.visible = inspection > 0;
    crumb.position.set(.22, .018, .62);
    crumb.scale.setScalar(1);
    const plateArrival = smoothstep(inspection, 0, .28);
    crumb.userData.plate.scale.setScalar(Math.max(.001, plateArrival));
    crumb.userData.rim.scale.setScalar(Math.max(.001, plateArrival));
    const separated = smoothstep(inspection, .42, 1);
    crumb.userData.halves.forEach((half, index) => {
      half.visible = inspection >= .48;
      half.position.x = index ? .07 + separated * .09 : -.02 - separated * .045;
      half.position.z = index ? -.08 - separated * .06 : .03 + separated * .07;
      half.scale.setScalar(.78 + .22 * separated);
    });
    knife.visible = inspection > .25 && inspection < .79;
    knife.position.set(.22, .40 - smoothstep(inspection, .29, .48) * .30
      + smoothstep(inspection, .53, .79) * .38, .62);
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
      round.userData.cracks.visible = heat > .48;
      if (index === 2 && inspection > 0) {
        const take = smoothstep(inspection, .02, .36);
        round.position.x = lerp(x, .22, take);
        round.position.y = lerp(.047, .063 - tray.position.y, take) + Math.sin(take * Math.PI) * .26;
        round.position.z = lerp(z, .62 - tray.position.z, take);
        round.scale.multiplyScalar(lerp(1, 1.40, take));
        round.visible = inspection < .49;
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
