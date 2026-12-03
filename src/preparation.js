import * as THREE from 'three';

const { lerp, smoothstep } = THREE.MathUtils;

function mesh(parent, geometry, colour, roughness = 0.8, metalness = 0) {
  const object = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: colour, roughness, metalness,
  }));
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function makeDough() {
  const geometry = new THREE.SphereGeometry(1, 56, 32);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const ripple = 1 + 0.077 * Math.sin(x * 17 + z * 10) * Math.cos(y * 15 - z * 13)
      + 0.066 * Math.cos(z * 9 + x * 8);
    positions.setXYZ(i, x * ripple, Math.max(-0.50, y * ripple), z * ripple);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function makeRound() {
  const points = [[0, -0.45], [0.81, -0.45], [0.96, -0.36], [1, -0.15], [0.99, 0.28],
    [0.92, 0.48], [0.74, 0.55], [0.42, 0.57], [0, 0.57]].map(([x, y]) => new THREE.Vector2(x, y));
  const geometry = new THREE.LatheGeometry(points, 60);
  const positions = geometry.attributes.position;
  const colours = [];
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const edge = 1 + 0.012 * Math.sin(x * 36 + z * 33) + 0.023 * Math.cos(x * 17 - z * 31);
    positions.setXYZ(i, x * edge, y + Math.hypot(x, z) * (edge - 1) * 0.37, z * edge);
    const tone = 0.78 + 0.16 * smoothstep(y, -0.4, 0.52) + 0.05 * Math.sin(x * 26 + z * 20);
    colours.push(tone, tone, tone);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function makeCrumb(parent) {
  const cutaway = new THREE.Group();
  parent.add(cutaway);
  const outline = new THREE.Shape();
  outline.moveTo(-0.24, 0.016);
  outline.bezierCurveTo(-0.28, 0.16, -0.20, 0.23, -0.04, 0.24);
  outline.bezierCurveTo(0.16, 0.25, 0.24, 0.18, 0.24, 0.09);
  outline.quadraticCurveTo(0.25, 0.01, 0.20, 0);
  outline.lineTo(-0.24, 0.016);
  const crust = mesh(cutaway, new THREE.ExtrudeGeometry(outline, {
    depth: 0.12, bevelThickness: 0.022, bevelSize: 0.017, bevelSegments: 3, steps: 1,
  }), 0xaf662f);
  crust.position.z = -0.12;
  const face = mesh(cutaway, new THREE.ShapeGeometry(outline), 0xe6c491);
  face.position.z = 0.024;
  const pores = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8),
    new THREE.MeshBasicMaterial({ color: 0x9d764e }), 55);
  cutaway.add(pores);
  const pore = new THREE.Object3D();
  for (let i = 0; i < pores.count; i++) {
    pore.position.set(-0.185 + ((i * 59) % 107) / 275, 0.026 + ((i * 71) % 101) / 635, 0.025);
    pore.scale.set(0.004 + (i % 7) * 0.0016, 0.003 + (i % 5) * 0.0014, 1);
    pore.rotation.z = i * 2.39;
    pore.updateMatrix();
    pores.setMatrixAt(i, pore.matrix);
    pores.setColorAt(i, new THREE.Color().setScalar(0.62 + (i % 7) * 0.063));
  }
  cutaway.rotation.y = 0.42;
  return cutaway;
}

function makePressHand(scene, asset) {
  const mount = new THREE.Group();
  const oriented = new THREE.Group();
  mount.add(oriented);
  oriented.add(asset);
  scene.add(mount);
  const position = (name) => asset.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  const wrist = position('hand_r');
  const fingers = position('middle_01_r').sub(wrist).normalize();
  const across = position('pinky_01_r').sub(position('index_01_r'));
  across.addScaledVector(fingers, -across.dot(fingers)).normalize();
  const normal = new THREE.Vector3().crossVectors(across, fingers).normalize();
  oriented.quaternion.setFromRotationMatrix(new THREE.Matrix4()
    .makeBasis(across.negate(), normal.negate(), fingers.clone().negate())).invert();
  asset.position.sub(wrist);
  mount.scale.setScalar(5.4);
  const cuff = mesh(mount, new THREE.CylinderGeometry(0.028, 0.034, 0.135, 28), 0xddd9ce, 0.83);
  cuff.rotation.x = -Math.PI / 2;
  cuff.position.set(0, 0.008, 0.063);
  const fingersToFlex = [];
  asset.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
    if (object.isBone && /(?:index|middle|ring|pinky)_0[23]_r/.test(object.name)) {
      fingersToFlex.push([object, object.quaternion.clone()]);
    }
  });
  const curlAxis = new THREE.Vector3(0, 0, -1);
  const flex = new THREE.Quaternion();
  return (visible, time) => {
    mount.visible = visible && time > 0 && time < 1;
    if (!mount.visible) return;
    const approach = smoothstep(time, 0.04, 0.46) - smoothstep(time, 0.66, 1);
    mount.position.set(lerp(0.85, 0.43, approach), lerp(0.59, 0.39, approach), lerp(1.54, 0.63, approach));
    mount.rotation.set(lerp(0.12, -0.08, approach), 0.16, 0.06);
    flex.setFromAxisAngle(curlAxis, 0.12 * approach);
    for (const [joint, start] of fingersToFlex) joint.quaternion.copy(start).multiply(flex);
  };
}

export function createPreparation(scene, handAsset) {
  const drawHand = makePressHand(scene, handAsset);
  const doughGeometry = makeDough();
  const dough = mesh(scene, doughGeometry, 0xe6bc80);
  const clumps = Array.from({ length: 9 }, (_, index) => {
    const clump = mesh(scene, doughGeometry, index % 2 ? 0xe3bb84 : 0xefce9b);
    return clump;
  });
  const spoon = new THREE.Group();
  scene.add(spoon);
  const handle = mesh(spoon, new THREE.CylinderGeometry(0.026, 0.040, 0.68, 16), 0x98643b);
  handle.position.y = 0.32;
  handle.rotation.z = -0.30;
  const spoonBowl = mesh(spoon, new THREE.SphereGeometry(1, 24, 12), 0xb9814a);
  spoonBowl.scale.set(0.11, 0.044, 0.17);
  const cutter = mesh(scene, new THREE.CylinderGeometry(0.176, 0.176, 0.15, 48, 1, true), 0xb9c1c3, 0.24, 0.8);
  cutter.material.side = THREE.DoubleSide;
  const tray = new THREE.Group();
  scene.add(tray);
  const steel = 0x444d54;
  const trayBase = mesh(tray, new THREE.BoxGeometry(1.57, 0.03, 0.95), steel, 0.35, 0.6);
  trayBase.position.y = 0.025;
  for (const z of [-0.463, 0.463]) {
    mesh(tray, new THREE.BoxGeometry(1.57, 0.08, 0.032), steel, 0.35, 0.6).position.set(0, 0.055, z);
  }
  for (const x of [-0.77, 0.77]) {
    mesh(tray, new THREE.BoxGeometry(0.032, 0.08, 0.90), steel, 0.35, 0.6).position.set(x, 0.055, 0);
  }
  const roundGeometry = makeRound();
  const rounds = Array.from({ length: 5 }, () => {
    const round = mesh(tray, roundGeometry, 0xf7d6a3);
    round.material.vertexColors = true;
    return round;
  });
  const raw = new THREE.Color(0xf7d6a3);
  const baked = new THREE.Color(0xb6723c);
  const targetPositions = [[-0.49, -0.17], [0, -0.17], [0.49, -0.17], [-0.25, 0.23], [0.25, 0.23]];
  const crumb = makeCrumb(scene);
  const oven = new THREE.Group();
  scene.add(oven);
  oven.position.set(0, 0, -1.56);
  mesh(oven, new THREE.BoxGeometry(1.88, 0.88, 0.10), 0x242a30).position.set(0, 0.44, -0.53);
  for (const x of [-0.92, 0.92]) {
    mesh(oven, new THREE.BoxGeometry(0.10, 0.88, 1.05), steel, 0.32, 0.6).position.set(x, 0.44, 0);
  }
  mesh(oven, new THREE.BoxGeometry(1.88, 0.10, 1.05), steel, 0.32, 0.6).position.set(0, 0.84, 0);
  mesh(oven, new THREE.BoxGeometry(1.70, 0.05, 1.05), steel, 0.42, 0.6).position.set(0, 0.027, 0);
  const ovenLamp = new THREE.PointLight(0xffa956, 5, 2, 2);
  ovenLamp.position.set(-0.57, 0.69, 0);
  oven.add(ovenLamp);

  return (step, time, previousStep) => {
    const mixing = step === 4;
    const transfer = step === 5 && previousStep === 4;
    const kneading = (step === 5 || step === 6) && previousStep === 5;
    const fold = kneading ? smoothstep(time, 0.34, 0.56) - smoothstep(time, 0.69, 0.95) : 0;
    const shaping = step === 7;
    const cutting = step === 8;
    const baking = step === 9;
    const done = step === 10;
    const combine = mixing ? smoothstep(time, 0.22, 0.92) : 1;
    dough.visible = step >= 4 && (step < 8 || (cutting && time < 0.48));
    const transferProgress = transfer ? smoothstep(time, 0.10, 0.90) : 1;
    const lift = transfer ? Math.sin(transferProgress * Math.PI) * 0.65 : 0;
    const doughHeight = mixing ? 0.24 : lerp(0.24, 0.096, transferProgress);
    dough.position.set(mixing ? 0 : transferProgress * 0.38, doughHeight + lift, 0);
    dough.rotation.y = fold * 0.25;
    drawHand(kneading || shaping, time);
    const flatten = shaping ? smoothstep(time, 0.12, 0.95) : Number(cutting);
    dough.scale.set(lerp(0.44 * combine + fold * 0.11, 0.56, flatten),
      lerp(0.19 * combine - fold * 0.065, 0.095, flatten), lerp(0.35 * combine, 0.48, flatten));

    spoon.visible = (mixing && time < 0.92) || (transfer && time < 0.92);
    const rotation = time * Math.PI * 5;
    spoon.position.set(0.30 * Math.cos(rotation), 0.34, 0.24 * Math.sin(rotation));
    spoon.rotation.set(0.30, -rotation, 0.37);
    if (transfer) {
      spoon.position.set(dough.position.x, dough.position.y - 0.10, -0.07);
      spoon.rotation.set(-1.12, 0.08, -0.38);
    }
    clumps.forEach((clump, index) => {
      clump.visible = mixing && time > 0.08 && combine < 1;
      const angle = index * 2.39 + rotation * 0.6;
      const radius = 0.39 * (1 - combine * 0.8);
      clump.position.set(Math.cos(angle) * radius, 0.265 + (index % 3) * 0.04, Math.sin(angle) * radius);
      clump.scale.setScalar((0.084 + (index % 3) * 0.027) * (1 - combine));
    });

    cutter.visible = cutting && time > 0.04 && time < 0.48;
    const press = smoothstep(time, 0.04, 0.46);
    cutter.position.set(0.36, 0.35 - 0.24 * Math.sin(press * Math.PI), 0);

    tray.visible = step >= 8 && (!cutting || time >= 0.48);
    const heat = baking ? smoothstep(time, 0.32, 0.70) : Number(done);
    const loading = baking ? smoothstep(time, 0.02, 0.32) - smoothstep(time, 0.70, 0.92) : 0;
    const inspection = baking ? smoothstep(time, 0.92, 1) : Number(done);
    oven.visible = baking && time < 0.93;
    ovenLamp.intensity = oven.visible ? 5 : 0;
    tray.position.z = -1.31 * loading;
    crumb.visible = inspection > 0;
    crumb.position.set(0.25, lerp(0.05, 0.015, inspection), lerp(0.23, 0.61, inspection));
    crumb.scale.setScalar(Math.max(0.01, inspection));
    rounds.forEach((round, index) => {
      const [x, z] = targetPositions[index];
      const height = 0.15 + heat * 0.09;
      round.position.set(x, 0.05 + height * 0.45, z);
      round.scale.set(0.18 + heat * 0.014, height, 0.18 + heat * 0.014);
      round.material.color.copy(raw).lerp(baked, heat * (0.93 + index * 0.015));
    });
  };
}
