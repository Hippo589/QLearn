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

function pour(scene, colour, clear, x) {
  const surface = { color: colour, roughness: clear ? 0.19 : 0.29, clearcoat: 0.7,
    transmission: clear ? 0.70 : 0, thickness: 0.075, ior: 1.33 };
  const pool = foodMesh(scene, liquidGeometry(), surface);
  const jet = foodMesh(scene, new THREE.CylinderGeometry(0.042, 0.051, 1, 18), surface);
  const drop = foodMesh(scene, new THREE.SphereGeometry(0.025, 12, 8), surface);
  const jug = new THREE.Group();
  scene.add(jug);
  const bodyProfile = [[0, 0], [0.106, 0], [0.113, 0.016], [0.138, 0.232],
    [0.148, 0.248], [0.135, 0.255], [0.124, 0.235], [0.097, 0.027], [0, 0.027]];
  const body = foodMesh(jug, new THREE.LatheGeometry(bodyProfile.map(([r, y]) => new THREE.Vector2(r, y)), 36),
    { color: 0xf1f5fa, transmission: 0.78, roughness: 0.13, thickness: 0.05, ior: 1.45 });
  body.castShadow = false;
  const handle = foodMesh(jug, new THREE.TorusGeometry(0.075, 0.015, 10, 28),
    { color: 0xe0eaf0, roughness: 0.23, transmission: 0.36 });
  handle.position.set(-0.135, 0.13, 0);
  const fill = foodMesh(jug, new THREE.CylinderGeometry(0.114, 0.10, 0.16, 36), surface);
  fill.position.y = 0.103;
  const lip = new THREE.Vector3(x - 0.17, 1.02, 0.10);
  const impact = new THREE.Vector3(x, 0.34, 0.10);
  const vertical = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const end = new THREE.Vector3();
  const jugLip = new THREE.Vector3(0.137, 0.245, 0);
  const offset = new THREE.Vector3();

  return (elapsed, visible, mixing) => {
    const delivery = smoothstep(elapsed, 0.14, 0.93);
    const growing = Math.max(0.001, delivery);
    const radius = clear ? 0.27 : 0.32;
    pool.visible = visible && delivery > 0;
    pool.position.set(x, 0.30 + (clear ? 0 : 0.035), 0.10);
    pool.scale.set(radius * Math.sqrt(growing) * mixing, 0.075 * growing, 0.24 * Math.sqrt(growing) * mixing);
    jet.visible = visible && elapsed > 0.05 && elapsed < 0.89;
    jug.visible = visible && elapsed < 0.98;
    if (jug.visible) {
      const tilt = smoothstep(elapsed, 0, 0.22) - smoothstep(elapsed, 0.70, 0.98);
      const departure = smoothstep(elapsed, 0.84, 0.98);
      jug.rotation.z = -tilt * 1.42;
      offset.copy(jugLip).applyEuler(jug.rotation);
      jug.position.copy(lip).sub(offset);
      jug.position.x -= departure * 0.74;
      jug.position.y += departure * 0.50;
      fill.scale.y = Math.max(0.04, 1 - delivery);
      fill.position.y = 0.023 + fill.scale.y * 0.08;
    }
    if (jet.visible) {
      end.copy(lip).lerp(impact, smoothstep(elapsed, 0.05, 0.30));
      direction.subVectors(lip, end);
      jet.position.copy(lip).lerp(end, 0.5);
      jet.quaternion.setFromUnitVectors(vertical, direction.clone().normalize());
      const width = (clear ? 0.77 : 1) * (1 - smoothstep(elapsed, 0.74, 0.90));
      jet.scale.set(width, direction.length(), width);
    }
    drop.visible = visible && elapsed > 0.28 && elapsed < 0.62;
    const splash = smoothstep(elapsed, 0.28, 0.62);
    drop.position.set(x + splash * 0.12, 0.36 + Math.sin(splash * Math.PI) * (clear ? 0.14 : 0.052), 0.1);
  };
}

export function createIngredients(scene) {
  const cream = pour(scene, 0xffe4b0, false, 0.21);
  const lemonade = pour(scene, 0xeec65f, true, -0.24);
  const bubbles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 6),
    new THREE.MeshPhysicalMaterial({ color: 0xffedbe, metalness: 0.25, roughness: 0.2, clearcoat: 1 }),
    32,
  );
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const transform = new THREE.Object3D();

  return (step, elapsed) => {
    const mixing = step === 4 ? 1 - smoothstep(elapsed, 0.10, 0.75) : 1;
    cream(step === 2 ? elapsed : 1, step >= 2 && step <= 4 && mixing > 0, mixing);
    lemonade(step === 3 ? elapsed : 1, step >= 3 && step <= 4 && mixing > 0, mixing);
    bubbles.visible = step === 3 && elapsed > 0.30;
    if (!bubbles.visible) return;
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
  };
}
