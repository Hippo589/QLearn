import * as THREE from 'three';

const { smoothstep, lerp } = THREE.MathUtils;

function foodMesh(scene, geometry, options) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial(options));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function liquidGeometry() {
  const geometry = new THREE.SphereGeometry(1, 72, 28);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const ripple = 1 + 0.045 * Math.sin(13 * x + 5 * z) + 0.028 * Math.cos(19 * z - 7 * x);
    positions.setXYZ(i, x * ripple, y * ripple, z * ripple);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function mountPour(model, marker, lip, tiltAngle) {
  const opening = model.getObjectByName(marker).position.clone().multiplyScalar(model.scale.x);
  const offset = new THREE.Vector3();
  const source = new THREE.Vector3();
  return (time, active) => {
    model.visible = active && time < 0.99;
    const tilt = smoothstep(time, 0.02, 0.25) - smoothstep(time, 0.73, 1);
    const approach = smoothstep(time, 0, 0.20) - smoothstep(time, 0.87, 1);
    model.rotation.z = -tiltAngle * tilt;
    offset.copy(opening).applyEuler(model.rotation);
    source.copy(lip);
    source.x -= 0.60 * (1 - approach);
    source.y += 0.18 * (1 - approach);
    model.position.copy(source).sub(offset);
    return source;
  };
}

function pour(scene, model, marker, colour, clear, x) {
  const surface = { color: colour, roughness: clear ? 0.19 : 0.29, clearcoat: 0.7,
    transmission: clear ? 0.70 : 0, thickness: 0.075, ior: 1.33 };
  const pool = foodMesh(scene, liquidGeometry(), surface);
  const jet = foodMesh(scene, new THREE.CylinderGeometry(0.042, 0.051, 1, 18), surface);
  const drop = foodMesh(scene, new THREE.SphereGeometry(0.025, 12, 8), surface);
  const lip = new THREE.Vector3(x - 0.17, clear ? 0.93 : 1.02, 0.10);
  const impact = new THREE.Vector3(x, 0.34, 0.10);
  const vertical = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const end = new THREE.Vector3();
  const positionProp = mountPour(model, marker, lip, clear ? 1.75 : 1.61);
  const cap = model.getObjectByName(clear ? 'LemonadeCap' : 'CreamCap');
  const volume = model.getObjectByName('LemonadeVolume');

  return (elapsed, visible, mixing) => {
    const delivery = smoothstep(elapsed, 0.29, 0.93);
    const growing = Math.max(0.001, delivery);
    const radius = clear ? 0.27 : 0.32;
    pool.visible = visible && delivery > 0;
    pool.position.set(x, 0.30 + (clear ? 0 : 0.035), 0.10);
    pool.scale.set(radius * Math.sqrt(growing) * mixing, 0.075 * growing, 0.24 * Math.sqrt(growing) * mixing);
    jet.visible = visible && elapsed > 0.17 && elapsed < 0.89;
    const source = positionProp(elapsed, visible);
    cap.visible = elapsed < 0.13;
    if (volume) volume.scale.y = 1 - 0.62 * delivery;
    if (jet.visible) {
      end.copy(source).lerp(impact, smoothstep(elapsed, 0.17, 0.34));
      direction.subVectors(source, end);
      jet.position.copy(source).lerp(end, 0.5);
      const width = (clear ? 0.77 : 1) * (1 - smoothstep(elapsed, 0.74, 0.90));
      jet.scale.set(width, direction.length(), width);
      jet.quaternion.setFromUnitVectors(vertical, direction.normalize());
    }
    drop.visible = visible && elapsed > 0.28 && elapsed < 0.62;
    const splash = smoothstep(elapsed, 0.28, 0.62);
    drop.position.set(x + splash * 0.12, 0.36 + Math.sin(splash * Math.PI) * (clear ? 0.14 : 0.052), 0.1);
  };
}

export function createIngredients(scene, kit) {
  const prop = (name) => {
    const model = kit.getObjectByName(name);
    model.scale.setScalar(4.2);
    model.traverse((part) => {
      if (part.isMesh) part.castShadow = !part.material.transmission;
    });
    scene.add(model);
    return model;
  };
  const packet = prop('FlourPacket');
  packet.position.set(-1.10, 0, 0.43);
  const jug = prop('MeasuringJug');
  jug.position.set(0.9, 0, -0.55);
  const cup = prop('DryCup');
  const flourFill = cup.getObjectByName('FlourVolume');
  const positionCup = mountPour(cup, 'CupLip', new THREE.Vector3(-0.24, 0.98, 0), 2.12);
  const cream = pour(scene, prop('CreamCarton'), 'CreamMouth', 0xffe4b0, false, 0.21);
  const lemonade = pour(scene, prop('LemonadeBottle'), 'LemonadeMouth', 0xeec65f, true, -0.24);
  const bubbles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 6),
    new THREE.MeshPhysicalMaterial({ color: 0xffedbe, metalness: 0.25, roughness: 0.2, clearcoat: 1 }),
    32,
  );
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const transform = new THREE.Object3D();

  function draw(step, elapsed) {
    packet.visible = step <= 1;
    jug.visible = step === 2 || step === 3;
    const flourTime = step === 1 ? elapsed : 1;
    const flourSource = positionCup(flourTime, step === 1);
    flourFill.scale.y = Math.max(0.04, 1 - smoothstep(flourTime, 0.21, 0.83));
    const mixing = step === 4 ? 1 - smoothstep(elapsed, 0.10, 0.75) : 1;
    cream(step === 2 ? elapsed : 1, step >= 2 && step <= 4 && mixing > 0, mixing);
    lemonade(step === 3 ? elapsed : 1, step >= 3 && step <= 4 && mixing > 0, mixing);
    bubbles.visible = step === 3 && elapsed > 0.30;
    if (!bubbles.visible) return flourSource;
    const spread = smoothstep(elapsed, 0.3, 0.9);
    for (let i = 0; i < bubbles.count; i++) {
      const angle = i * 2.4;
      const radius = 0.21 * Math.sqrt((i + 1) / bubbles.count) * spread;
      const rise = (elapsed * 3 + i * 0.41) % 1;
      transform.position.set(-0.24 + radius * Math.cos(angle), lerp(0.34, 0.40, rise), 0.1 + radius * Math.sin(angle));
      transform.scale.setScalar(0.006 + (i % 4) * 0.002);
      transform.updateMatrix();
      bubbles.setMatrixAt(i, transform.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    return flourSource;
  }
  return draw;
}
