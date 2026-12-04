import * as THREE from 'three';
import { createKitchenHand } from './kitchen-hands.js';

const { smoothstep, lerp } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0);

function foodMesh(scene, geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function poolGeometry() {
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    const ripple = 1 + 0.055 * Math.sin(10 * x + 5 * z) + 0.035 * Math.cos(15 * z - 7 * x);
    points.setXYZ(i, x * ripple, y * ripple, z * ripple);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Continuous surface with fixed topology, shaped each frame. This is an authored
// stream, not a fluid simulation. Separate profiles distinguish cream/lemonade.
function makeStream(scene, material, clear) {
  const rings = 13, sides = 7;
  const positions = new Float32Array(rings * sides * 3), indices = [];
  for (let r = 0; r < rings - 1; r++) for (let s = 0; s < sides; s++) {
    const a = r * sides + s, b = r * sides + (s + 1) % sides;
    indices.push(a, b, a + sides, b, b + sides, a + sides);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  const stream = foodMesh(scene, geometry, material);
  stream.frustumCulled = false;
  const direction = new THREE.Vector3(), across = new THREE.Vector3(), around = new THREE.Vector3(), centre = new THREE.Vector3();
  return (visible, source, impact, progress, time) => {
    stream.visible = visible;
    if (!visible) return;
    direction.subVectors(impact, source).normalize();
    across.crossVectors(direction, new THREE.Vector3(0, 0, 1)).normalize();
    around.crossVectors(direction, across).normalize();
    for (let r = 0; r < rings; r++) {
      const t = r / (rings - 1);
      centre.copy(source).lerp(impact, t * progress);
      centre.x += Math.sin(t * Math.PI) * (clear ? 0.024 : 0.045);
      const taper = 1 - smoothstep(time, 0.70, 0.86);
      const width = (clear ? 0.018 : 0.036) * taper * (1 - t * 0.24 + Math.sin(t * 12 - time * 19) * 0.06);
      for (let s = 0; s < sides; s++) {
        const angle = s / sides * Math.PI * 2;
        const index = (r * sides + s) * 3;
        positions[index] = centre.x + width * (across.x * Math.cos(angle) + around.x * Math.sin(angle));
        positions[index + 1] = centre.y + width * (across.y * Math.cos(angle) + around.y * Math.sin(angle));
        positions[index + 2] = centre.z + width * (across.z * Math.cos(angle) + around.z * Math.sin(angle));
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

function mountPour(model, marker, lip, tiltAngle, rest) {
  const opening = model.getObjectByName(marker).position.clone().multiplyScalar(model.scale.x);
  const offset = new THREE.Vector3(), source = new THREE.Vector3(), activePosition = new THREE.Vector3();
  return (time, active, visible) => {
    model.visible = visible;
    if (!active) {
      model.rotation.set(0, 0, 0);
      model.position.copy(rest);
      return model.getObjectByName(marker).getWorldPosition(source);
    }
    const approach = smoothstep(time, 0.08, 0.20) - smoothstep(time, 0.83, 0.94);
    const tilt = smoothstep(time, 0.16, 0.30) - smoothstep(time, 0.74, 0.88);
    model.rotation.z = -tiltAngle * tilt;
    offset.copy(opening).applyEuler(model.rotation);
    activePosition.copy(lip).sub(offset);
    model.position.copy(rest).lerp(activePosition, approach);
    model.updateWorldMatrix(true, true);
    return model.getObjectByName(marker).getWorldPosition(source);
  };
}

function makePour(scene, model, marker, clear, x, rest, hand, capHand) {
  const surface = new THREE.MeshStandardMaterial({ color: clear ? 0xf0da85 : 0xffefcb,
    roughness: clear ? 0.25 : 0.5, metalness: clear ? 0.05 : 0,
    transparent: clear, opacity: clear ? 0.64 : 1, depthWrite: !clear, flatShading: true });
  const pool = foodMesh(scene, poolGeometry(), surface);
  const drawStream = makeStream(scene, surface, clear);
  const lip = new THREE.Vector3(x - 0.16, clear ? 1.08 : 1.02, 0.07);
  const impact = new THREE.Vector3(x, 0.37, 0.08);
  const positionProp = mountPour(model, marker, lip, clear ? 1.85 : 1.70, rest);
  const cap = model.getObjectByName(clear ? 'LemonadeCap' : 'CreamCap');
  const capRest = cap.position.clone();
  cap.geometry.computeBoundingBox();
  const capCentre = cap.geometry.boundingBox.getCenter(new THREE.Vector3());
  const capHeight = cap.geometry.boundingBox.max.y - cap.geometry.boundingBox.min.y;
  const capHome = capRest.clone().add(capCentre).multiplyScalar(model.scale.x).add(rest);
  const capParking = new THREE.Vector3(rest.x + .27, .015 + capHeight * model.scale.x / 2, rest.z + .18);
  const capOffset = new THREE.Vector3();
  const capWorld = new THREE.Vector3();
  const parentRotation = new THREE.Quaternion(), capTurn = new THREE.Quaternion();
  const volume = model.getObjectByName('LemonadeVolume');
  const splash = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), surface, clear ? 14 : 4);
  splash.frustumCulled = false;
  scene.add(splash);
  const transform = new THREE.Object3D();
  const coating = clear ? null : new THREE.InstancedMesh(pool.geometry, surface, 6);
  if (coating) { coating.frustumCulled = false; coating.receiveShadow = true; scene.add(coating); }

  return (time, active, visible, contained, mixing, poured) => {
    const delivery = active ? smoothstep(time, 0.27, 0.84) : Number(poured);
    const source = positionProp(time, active, visible);
    cap.position.copy(capRest); cap.rotation.set(0, 0, 0);
    if (active) {
      const parking = smoothstep(time, .06, .21) - smoothstep(time, .84, .98);
      capWorld.copy(capHome).lerp(capParking, parking);
      capWorld.y += Math.sin(parking * Math.PI) * .18;
      model.getWorldQuaternion(parentRotation);
      capTurn.setFromAxisAngle(UP, parking * Math.PI * .6);
      capOffset.copy(capCentre).multiplyScalar(model.scale.x).applyQuaternion(capTurn);
      cap.position.copy(model.worldToLocal(capWorld.clone().sub(capOffset)));
      cap.quaternion.copy(parentRotation).invert().multiply(capTurn);
      const reach = smoothstep(time, 0, .08) - smoothstep(time, .94, 1);
      hand.follow(model, clear ? [0, .11, .054] : [0, .068, .039],
        { visible: time > 0 && time < 1, rotation: [Math.PI / 2, 0, 0], curl: .82, reach });
      capHand.pose(time > .015 && time < .995 && (time < .23 || time > .82),
        [capWorld.x, capWorld.y + .09, capWorld.z + .14], [-.08, -.1, 0], .65);
    }
    if (volume) volume.scale.y = 1 - 0.73 * delivery;
    pool.visible = contained && delivery > 0 && mixing > 0;
    pool.position.set(x, clear ? 0.32 : 0.365, 0.08);
    const radius = clear ? 0.34 : 0.30;
    const remaining = Math.cbrt(Math.max(0, mixing));
    pool.scale.set(radius * Math.sqrt(Math.max(.001, delivery)) * remaining,
      (clear ? 0.032 : 0.050) * remaining, (clear ? 0.34 : 0.25) * Math.sqrt(Math.max(.001, delivery)) * remaining);
    drawStream(active && time > 0.22 && time < 0.86, source, impact, smoothstep(time, 0.22, 0.36), time);
    splash.visible = active && time > 0.35 && time < 0.88;
    if (splash.visible) {
      for (let i = 0; i < splash.count; i++) {
        const life = (time * (clear ? 3 : 1.8) + i * 0.61) % 1;
        const angle = i * 2.4;
        const radius = Math.sin(life * Math.PI) * (clear ? 0.20 : 0.09);
        transform.position.set(x + Math.cos(angle) * radius,
          0.37 + Math.sin(life * Math.PI) * (clear ? 0.13 : 0.04), 0.08 + Math.sin(angle) * radius);
        transform.scale.setScalar((clear ? 0.01 : 0.018) * Math.sin(life * Math.PI));
        transform.updateMatrix();
        splash.setMatrixAt(i, transform.matrix);
      }
      splash.instanceMatrix.needsUpdate = true;
    }
    if (coating) {
      coating.visible = pool.visible;
      if (coating.visible) {
        for (let i = 0; i < coating.count; i++) {
          const growth = Math.sqrt(smoothstep(delivery, i * .09, .48 + i * .09)) * remaining;
          const angle = i * 1.047;
          transform.position.set(x + Math.cos(angle) * .21, .30 + i % 2 * .027, .08 + Math.sin(angle) * .18);
          transform.scale.set(.10 * growth, .025 * remaining, .07 * growth);
          transform.rotation.set(0, angle, 0); transform.updateMatrix();
          coating.setMatrixAt(i, transform.matrix);
        }
        coating.instanceMatrix.needsUpdate = true;
      }
    }
  };
}

export function createIngredients(scene, kit) {
  const pourHand = createKitchenHand(scene, { name: 'PouringHand' });
  const capHand = createKitchenHand(scene, { mirrored: true, name: 'CapHand' });
  const prop = (name) => {
    const model = kit.getObjectByName(name);
    model.scale.setScalar(4.2);
    model.traverse((part) => {
      if (!part.isMesh) return;
      if (part.material.transmission) {
        const old = part.material;
        part.material = new THREE.MeshStandardMaterial({ color: old.color, roughness: 0.36,
          transparent: true, opacity: part.name.includes('Volume') ? 0.75 : 0.30,
          depthWrite: false, side: THREE.DoubleSide, flatShading: true });
        // Materials may be shared by other kit nodes; dispose during scene teardown.
      } else {
        part.material.roughness = Math.max(part.material.roughness, 0.58);
        part.castShadow = true;
      }
      part.receiveShadow = false;
    });
    scene.add(model);
    return model;
  };
  const packet = prop('FlourPacket');
  packet.position.set(-1.14, 0.015, -0.13);
  const jug = prop('MeasuringJug');
  jug.position.set(1.14, 0.015, 0.59);
  const cup = prop('DryCup');
  const flourFill = cup.getObjectByName('FlourVolume');
  const positionCup = mountPour(cup, 'CupLip', new THREE.Vector3(-0.18, 1.09, 0.02), 2.02, new THREE.Vector3(-1.13, 0.015, 0.65));
  const cream = makePour(scene, prop('CreamCarton'), 'CreamMouth', false, 0.16, new THREE.Vector3(-0.95, 0.015, -0.78), pourHand, capHand);
  const lemonade = makePour(scene, prop('LemonadeBottle'), 'LemonadeMouth', true, -0.18, new THREE.Vector3(1.02, 0.015, -0.48), pourHand, capHand);
  const bubbleMaterial = new THREE.MeshStandardMaterial({ color: 0xfff4c0, roughness: 0.22, metalness: 0.12,
    transparent: true, opacity: 0.8 });
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5), bubbleMaterial, 28);
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const transform = new THREE.Object3D();

  return (step, elapsed) => {
    pourHand.pose(false); capHand.pose(false);
    const visible = step <= 4;
    packet.visible = visible;
    jug.visible = visible;
    const flourSource = positionCup(step === 1 ? elapsed : 1, step === 1, visible);
    if (step === 1) pourHand.follow(cup, [-.065, .052, .016], {
      visible: elapsed > 0 && elapsed < 1, rotation: [0, -Math.PI / 2, -.12], curl: .85,
      reach: smoothstep(elapsed, 0, .08) - smoothstep(elapsed, .94, 1),
    });
    flourFill.scale.y = step >= 1 ? Math.max(0.04, 1 - smoothstep(step === 1 ? elapsed : 1, 0.25, 0.82)) : 1;
    const mixing = step === 4 ? 1 - smoothstep(elapsed, 0.10, 0.89) : 1;
    cream(step === 2 ? elapsed : 1, step === 2, visible, step >= 2 && step <= 4, mixing, step >= 2);
    lemonade(step === 3 ? elapsed : 1, step === 3, visible, step >= 3 && step <= 4, mixing, step >= 3);
    bubbles.visible = step === 3 && elapsed > 0.32 && elapsed < 0.98;
    if (bubbles.visible) {
      const spread = smoothstep(elapsed, 0.32, 0.85);
      for (let i = 0; i < bubbles.count; i++) {
        const angle = i * 2.4, radius = 0.24 * Math.sqrt((i + 1) / bubbles.count) * spread;
        const rise = (elapsed * 2.9 + i * 0.41) % 1;
        transform.position.set(-0.18 + radius * Math.cos(angle), lerp(0.335, 0.42, rise), 0.08 + radius * Math.sin(angle));
        transform.scale.setScalar((0.009 + (i % 4) * 0.003) * Math.sin(rise * Math.PI));
        transform.updateMatrix();
        bubbles.setMatrixAt(i, transform.matrix);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    }
    return flourSource;
  };
}
